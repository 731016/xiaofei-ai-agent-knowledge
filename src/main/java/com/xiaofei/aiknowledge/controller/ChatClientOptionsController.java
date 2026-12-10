package com.xiaofei.aiknowledge.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * ChatClient 的模型参数（ChatOptions）用法。
 * <p>
 * 参数分两级，优先级从低到高：
 * <ol>
 *   <li>全局配置：application.properties 的 spring.ai.openai.chat.options.*（temperature 等）</li>
 *   <li>代码覆盖：本次请求 .options(...) 显式设置的参数</li>
 * </ol>
 * 对比本接口与不传参数的 /chat/text，即可实证"代码覆盖配置"。
 */
@Tag(name = "ChatClient 模型参数", description = "ChatOptions：temperature、maxTokens 等参数。配置为全局默认，代码按请求覆盖")
@RestController
public class ChatClientOptionsController {

    private final ChatClient chatClient;

    /**
     * @param builder Spring AI 自动配置的 ChatClient.Builder（prototype 作用域），底层对接 DeepSeek
     */
    public ChatClientOptionsController(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    /**
     * 代码覆盖模型参数：temperature 控制随机性（0=稳定，2=放飞），maxTokens 限制回答长度。
     * <p>
     * 注意 .options() 接收的是 Builder 本身（不是 build() 后的对象）。
     * 不传本接口的参数时，用 /chat/text 对比，可观察到 application.properties 里的默认值。
     *
     * @param message     用户提问内容
     * @param temperature 随机性，0.0 ~ 2.0，覆盖配置文件里的值
     * @param maxTokens   回答的最大 token 数，设小可观察到回答被截断
     * @return 模型的完整回答（同步 call，一次性返回）
     */
    @Operation(
            summary = "代码覆盖模型参数",
            description = "用 OpenAiChatOptions.builder() 设置 temperature、maxTokens，通过 .options(Builder) 按请求覆盖"
                    + " application.properties 里的全局配置。与 /chat/text（只用全局配置）对比同一问题，可看到差异。")
    @GetMapping("/chat/options")
    public String options(
            @Parameter(description = "用户提问内容", example = "写一首关于春天的四行诗")
            @RequestParam(defaultValue = "写一首关于春天的四行诗") String message,
            @Parameter(description = "随机性 0.0~2.0，覆盖配置文件里的值", example = "0")
            @RequestParam(defaultValue = "0") Double temperature,
            @Parameter(description = "回答最大 token 数，设小可观察截断", example = "200")
            @RequestParam(defaultValue = "200") Integer maxTokens) {
        return chatClient.prompt()
                .user(message)
                .options(OpenAiChatOptions.builder()
                        .temperature(temperature)
                        .maxTokens(maxTokens))
                .call()
                .content();
    }
}
