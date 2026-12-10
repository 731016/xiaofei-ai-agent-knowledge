package com.xiaofei.aiknowledge.controller;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * ChatClient 的结构化输出（Structured Output）用法。
 * <p>
 * {@code .call().entity(Class)} 内部做了三件事：
 * 把目标类转成 JSON Schema 追加到提示词末尾、拿到模型返回的 JSON、反序列化成 Java 对象。
 * 相当于前面手写 JSON 模板的自动化版本：schema 自动生成、解析自动完成。
 */
@Tag(name = "ChatClient 结构化输出", description = "用 .entity(...) 让模型按 Java 对象结构返回：自动拼 JSON Schema、自动反序列化，支持单对象与泛型集合")
@RestController
public class ChatClientEntityController {

    /**
     * 结构化输出的目标结构。
     * <p>
     * 字段上的 {@code @JsonPropertyDescription} 会写进 JSON Schema 的字段说明，
     * 能显著提高模型填值的准确率（尤其是 score 这种有取值范围的字段）。
     */
    public record AttractionCard(
            @JsonPropertyDescription("景点名称") String name,
            @JsonPropertyDescription("所在城市") String city,
            @JsonPropertyDescription("一句话简介，不超过 30 字") String summary,
            @JsonPropertyDescription("特色标签，2~4 个词") List<String> tags,
            @JsonPropertyDescription("推荐分数，0 到 100 的整数") int score) {
    }

    private final ChatClient chatClient;

    /**
     * @param builder Spring AI 自动配置的 ChatClient.Builder（prototype 作用域），底层对接 DeepSeek
     */
    public ChatClientEntityController(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    /**
     * 结构化输出：返回单个 Java 对象。
     * <p>
     * entity() 在 call() 之后调用，Spring MVC 会把返回的 record 再序列化成 JSON 给前端。
     *
     * @param message 用户提问内容，例如"介绍一个适合周末去的景点"
     * @return 模型按 AttractionCard 结构返回的对象
     */
    @Operation(
            summary = "结构化输出：返回单个 Java 对象",
            description = "调用 .call().entity(AttractionCard.class)：Spring AI 把类转成 JSON Schema 追加到提示词，"
                    + "模型返回 JSON 后自动反序列化为 AttractionCard，接口直接返回该 Java 对象。")
    @GetMapping("/chat/structured")
    public AttractionCard structured(
            @Parameter(description = "用户提问内容", example = "介绍一个适合周末去的景点")
            @RequestParam(defaultValue = "介绍一个适合周末去的景点") String message) {
        return chatClient.prompt()
                .user(message)
                .call()
                .entity(AttractionCard.class);
    }

    /**
     * 结构化输出：返回对象列表（泛型擦除场景）。
     * <p>
     * {@code List<AttractionCard>} 这种泛型类型在运行时会被擦除，
     * 必须用 ParameterizedTypeReference 匿名子类把类型信息"钉"住，Spring AI 才知道要转成列表。
     *
     * @param message 用户提问内容，例如"介绍三个适合周末去的景点"
     * @return 模型按 AttractionCard 列表结构返回的对象集合
     */
    @Operation(
            summary = "结构化输出：返回对象列表（泛型）",
            description = "泛型 List<AttractionCard> 因类型擦除无法直接传 Class，"
                    + "用 .call().entity(new ParameterizedTypeReference<List<AttractionCard>>(){}) 携带完整类型信息。")
    @GetMapping("/chat/structured/list")
    public List<AttractionCard> structuredList(
            @Parameter(description = "用户提问内容", example = "介绍三个适合周末去的景点")
            @RequestParam(defaultValue = "介绍三个适合周末去的景点") String message) {
        return chatClient.prompt()
                .user(message)
                .call()
                .entity(new ParameterizedTypeReference<List<AttractionCard>>() {
                });
    }
}
