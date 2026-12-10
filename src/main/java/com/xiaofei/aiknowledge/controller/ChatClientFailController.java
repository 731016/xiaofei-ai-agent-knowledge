package com.xiaofei.aiknowledge.controller;

import com.openai.client.OpenAIClientImpl;
import com.openai.core.ClientOptions;
import com.openai.errors.InternalServerException;
import com.openai.errors.OpenAIIoException;
import com.openai.errors.OpenAIRetryableException;
import com.openai.errors.RateLimitException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.http.okhttp.SpringAiOpenAiHttpClient;
import org.springframework.core.retry.RetryException;
import org.springframework.core.retry.RetryListener;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryState;
import org.springframework.core.retry.RetryTemplate;
import org.springframework.core.retry.Retryable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/**
 * 调用失败时的表现：异常分类、自动重试，以及把重试次数回报给调用方。
 * <p>
 * Spring AI 2.x 的 OpenAI 模块基于官方 OpenAI Java SDK（不是 1.x 的 OpenAiApi），
 * 异常分类换成了 SDK 的异常体系（com.openai.errors.*）：
 * <ul>
 *   <li>BadRequestException / UnauthorizedException：4xx（模型名错、鉴权错），重试也是浪费，快速失败</li>
 *   <li>OpenAIIoException / OpenAIRetryableException / RateLimitException / InternalServerException：
 *       连不上、429、5xx，可重试</li>
 * </ul>
 * SDK 自带重试（spring.ai.openai.chat.max-retries），但重试过程不暴露给业务代码，无法精确计数。
 * 本演示的 bad-url 分支把 SDK 重试关掉（maxRetries=0），改由 Spring 的 RetryTemplate 重试，
 * 通过 RetryListener 统计"实际重试了几次"。
 */
@Tag(name = "ChatClient 异常处理与重试", description = "演示 4xx 快速失败与网络错误自动重试的真实表现，返回实际重试次数")
@RestController
public class ChatClientFailController {

    /**
     * bad-url 最多尝试次数（含首次调用），对应最多重试 MAX_ATTEMPTS - 1 次
     */
    private static final int MAX_ATTEMPTS = 3;

    private static final Logger log = LoggerFactory.getLogger(ChatClientFailController.class);

    private final ChatClient chatClient;

    /**
     * @param builder Spring AI 自动配置的 ChatClient.Builder（prototype 作用域），底层对接 DeepSeek（OpenAI 协议）
     */
    public ChatClientFailController(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    /**
     * 成功与失败共用一个返回对象：record 的组件（属性）必须全部声明在 () 里，
     * 但 record 体内还可以写静态工厂方法、实例方法、静态常量（不能加实例字段）。
     * 成功时异常相关字段为 null，失败时 content 为 null。
     */
    public record ResponseVo(
            String type,
            boolean ok,
            String content,
            String exception,
            String message,
            String rootCause,
            int retries,
            Boolean retryExhausted,
            long elapsedMs
    ) {
        public static ResponseVo success(String type, String content, int retries, long elapsedMs) {
            return new ResponseVo(type, true, content, null, null, null, retries, null, elapsedMs);
        }

        public static ResponseVo failure(String type, String exception, String message, String rootCause,
                                  int retries, boolean retryExhausted, long elapsedMs) {
            return new ResponseVo(type, false, null, exception, message, rootCause, retries, retryExhausted, elapsedMs);
        }
    }

    /**
     * 本 Controller 专用的失败异常：携带重试次数等演示上下文。
     * 它是这个演示接口的专属错误，所以不放进全局异常处理器，而是就地定义、就地解析。
     */
    public static class ChatFailException extends RuntimeException {

        private final String type;
        private final int retries;
        private final boolean retryExhausted;
        private final long elapsedMs;

        public ChatFailException(String type, int retries, boolean retryExhausted, long elapsedMs, Throwable cause) {
            super(cause.getMessage(), cause);
            this.type = type;
            this.retries = retries;
            this.retryExhausted = retryExhausted;
            this.elapsedMs = elapsedMs;
        }

        public String getType() {
            return type;
        }

        public int getRetries() {
            return retries;
        }

        public boolean isRetryExhausted() {
            return retryExhausted;
        }

        public long getElapsedMs() {
            return elapsedMs;
        }
    }

    /**
     * 类内异常处理：只解析本 Controller 抛出的 ChatFailException，对其他接口零影响。
     * 日志已在 catch 里记录（带堆栈），这里只负责把异常转成结构化 JSON。
     */
    @ExceptionHandler(ChatFailException.class)
    public ResponseEntity<ResponseVo> handleChatFail(ChatFailException e) {
        Throwable original = e.getCause();
        Throwable root = original;
        while (root.getCause() != null) {
            root = root.getCause();
        }
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ResponseVo.failure(e.getType(), original.getClass().getName(),
                        String.valueOf(original.getMessage()), root.getClass().getName(),
                        e.getRetries(), e.isRetryExhausted(), e.getElapsedMs()));
    }

    /**
     * 制造三种调用结果，返回异常类型、耗时与实际重试次数：
     * <ul>
     *   <li>ok：正常调用，作对照</li>
     *   <li>bad-model：用不存在的模型名，API 返回 400 → BadRequestException，瞬间失败、重试 0 次</li>
     *   <li>bad-url：指向连不上的 localhost:9999 → OpenAIIoException，由 RetryTemplate 按退避策略重试，
     *       响应里的 retries 是真实重试次数，retryExhausted 表示重试用尽仍失败</li>
     * </ul>
     *
     * @param type 失败类型：ok / bad-model / bad-url
     * @return 成功返回内容；失败记日志并抛出 ChatFailException，由类内 @ExceptionHandler 返回异常类名、根因、耗时与重试次数
     */
    @Operation(
            summary = "演示调用失败：4xx 不重试、网络错误自动重试",
            description = "type=bad-model 用不存在的模型名触发 400（BadRequestException，瞬间失败）；"
                    + "type=bad-url 指向连不上的地址触发 OpenAIIoException（SDK 重试已关闭，由 RetryTemplate 重试）；"
                    + "type=ok 正常调用作对照。返回值含异常类名、根因、耗时、实际重试次数 retries 与是否重试耗尽 retryExhausted。")
    @GetMapping("/chat/fail")
    public ResponseVo fail(
            @Parameter(description = "失败类型：ok / bad-model / bad-url", example = "bad-model")
            @RequestParam(defaultValue = "ok") String type) {
        long t0 = System.currentTimeMillis();
        RetryCounter counter = new RetryCounter();
        try {
            String content = switch (type) {
                case "bad-model" -> chatClient.prompt()
                        .user("说一句话")
                        // 用不存在的模型名，DeepSeek API 会返回 400 Model Not Exist
                        .options(OpenAiChatOptions.builder().model("no-such-model"))
                        .call()
                        .content();
                case "bad-url" -> callBrokenUrl(counter);
                default -> chatClient.prompt().user("用一句话介绍你自己").call().content();
            };
            return ResponseVo.success(type, content, counter.retries, System.currentTimeMillis() - t0);
        } catch (Exception e) {
            long elapsedMs = System.currentTimeMillis() - t0;
            // 不吞异常：记日志后抛出，由 GlobalExceptionHandler 统一转换成结构化错误响应
            log.error("调用失败 type={}, retries={}, retryExhausted={}, elapsedMs={}",
                    type, counter.retries, counter.exhausted, elapsedMs, e);
            throw new ChatFailException(type, counter.retries, counter.exhausted, elapsedMs, e);
        }
    }

    /**
     * 连不上的地址 + 可控重试。
     * 用 RetryPolicy 指明"哪些异常才重试"，退避 1s→2s（上限 5s），共 3 次尝试。
     * 重试次数由 RetryListener 统计（beforeRetry 每触发一次计一次）。
     */
    private String callBrokenUrl(RetryCounter counter) throws RetryException {
        ChatClient client = brokenUrlClient();
        RetryPolicy policy = RetryPolicy.builder()
                .includes(OpenAIIoException.class, OpenAIRetryableException.class,
                        RateLimitException.class, InternalServerException.class)
                .maxRetries(MAX_ATTEMPTS - 1)
                .delay(Duration.ofSeconds(1))
                .multiplier(2)
                .maxDelay(Duration.ofSeconds(5))
                .build();
        RetryTemplate template = new RetryTemplate(policy);
        template.setRetryListener(counter);
        return template.execute(() -> client.prompt().user("说一句话").call().content());
    }

    /**
     * 指向不存在的地址，制造连接失败。
     * maxRetries(0) 关闭 SDK 自带重试，避免与外层 RetryTemplate 叠加导致次数不可数。
     */
    private ChatClient brokenUrlClient() {
        ClientOptions clientOptions = ClientOptions.builder()
                .httpClient(SpringAiOpenAiHttpClient.builder().build())
                .baseUrl("http://localhost:9999")
                .apiKey("sk-invalid")
                .maxRetries(0)
                .build();
        OpenAIClientImpl client = new OpenAIClientImpl(clientOptions);
        OpenAiChatModel model = OpenAiChatModel.builder()
                .openAiClient(client)
                .openAiClientAsync(client.async())
                .options(OpenAiChatOptions.builder().model("deepseek-chat").build())
                .build();
        return ChatClient.builder(model).build();
    }

    /**
     * 数重试次数的监听器。RetryTemplate 内部调用的是三参 beforeRetry，
     * 只重写两参版本会数不到。
     */
    private static final class RetryCounter implements RetryListener {

        int retries;
        boolean exhausted;

        @Override
        public void beforeRetry(RetryPolicy policy, Retryable<?> retryable, RetryState state) {
            retries++;
        }

        @Override
        public void onRetryPolicyExhaustion(RetryPolicy policy, Retryable<?> retryable, RetryException ex) {
            exhausted = true;
        }
    }
}
