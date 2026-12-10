package com.xiaofei.aiknowledge.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

/**
 * ChatClient 的 call() 和 stream() 的区别
 *
 * 同一个问题，为什么 call() 要等十几秒，而 stream() 首字很快？
 *
 */
@Tag(name = "ChatClient 同步与流式", description = "对比 call() 一次性返回与 stream() 逐段推送的差别")
@RestController
public class ChatClientCallStreamController {

    private final ChatClient chatClient;

    public ChatClientCallStreamController(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    @Operation(
            summary = "同步对话（call）",
            description = "调用 ChatClient 的 call()，等模型生成完整回答后，一次性返回纯文本。耗时等于完整生成时间。")
    @GetMapping("/chat/text")
    public String chat(
            @Parameter(description = "用户提问内容", example = "写一篇 500 字的短文")
            @RequestParam(defaultValue = "写一篇 500 字的短文") String message) {
        return chatClient.prompt().user(message).call().content();
    }

    @Operation(
            summary = "流式对话（stream）",
            description = "调用 ChatClient 的 stream()，以 SSE（text/event-stream）逐段推送回答，首字响应快。"
                    + "Swagger 页面会等流结束才显示结果，要看逐字效果请用前端演示页。")
    //    produces指定这个接口返回的内容类型（Content-Type）
    @GetMapping(value = "/chat/stream", produces = "text/event-stream;charset=UTF-8")
    public Flux<String> chatStream(
            @Parameter(description = "用户提问内容", example = "写一篇 500 字的短文")
            @RequestParam(defaultValue = "写一篇 500 字的短文") String message) {
        return chatClient.prompt().user(message).stream().content();
    }
}
