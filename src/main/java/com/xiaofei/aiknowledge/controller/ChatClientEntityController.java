package com.xiaofei.aiknowledge.controller;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.ai.converter.MapOutputConverter;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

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

    private static final Logger log = LoggerFactory.getLogger(ChatClientEntityController.class);

    private final ChatClient chatClient;

    /**
     * @param builder Spring AI 自动配置的 ChatClient.Builder（prototype 作用域），底层对接 DeepSeek
     */
    public ChatClientEntityController(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    /**
     * 手写转换器对照接口的返回体：把 entity() 内部隐式做的每一步都摊开。
     */
    public record ManualResult(
            String jsonSchema,
            String format,
            String rawResponse,
            AttractionCard parsed) {
    }

    /**
     * Map 版本手写转换器的返回体：MapOutputConverter 没有 getJsonSchema()，只有通用格式说明。
     */
    public record MapManualResult(
            String format,
            String rawResponse,
            Map<String, Object> parsed) {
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

    /**
     * 手写 BeanOutputConverter 对照 entity()：
     * 手动拿 JSON Schema、手动拼进提示词、手动 convert 模型返回的 JSON。
     * 这三步正是 entity(AttractionCard.class) 内部自动完成的。
     */
    @Operation(
            summary = "手写 BeanOutputConverter（对照 entity）",
            description = "手动执行 entity() 内部的三步：BeanOutputConverter.getJsonSchema() 生成 Schema、"
                    + "把 getFormat() 拼到提示词末尾、convert(rawJson) 反序列化。返回体里同时给出 Schema、原始返回和解析结果。")
    @GetMapping("/chat/structured/manual")
    public ManualResult structuredManual(
            @Parameter(description = "用户提问内容", example = "介绍一个适合周末去的景点")
            @RequestParam(defaultValue = "介绍一个适合周末去的景点") String message) {
        BeanOutputConverter<AttractionCard> converter = new BeanOutputConverter<>(AttractionCard.class);
        String jsonSchema = converter.getJsonSchema();
        String format = converter.getFormat();
        log.info("BeanOutputConverter 生成的 JSON Schema:\n{}", jsonSchema);

        String raw = chatClient.prompt()
                .user(message + "\n\n" + format)
                .call()
                .content();

        return new ManualResult(jsonSchema, format, raw, converter.convert(raw));
    }

    /**
     * 手写 MapOutputConverter：不定义 Java 类，动态结构用 Map 承接。
     */
    @Operation(
            summary = "手写 MapOutputConverter（动态结构）",
            description = "MapOutputConverter 没有固定目标类，getFormat() 只给通用 JSON 格式要求，"
                    + "convert(rawJson) 把模型返回解析成 Map<String,Object>，适合字段不固定的场景。")
    @GetMapping("/chat/structured/manual/map")
    public MapManualResult structuredManualMap(
            @Parameter(description = "用户提问内容", example = "用 JSON 列出三个周末活动，字段自定义")
            @RequestParam(defaultValue = "用 JSON 列出三个周末活动，字段自定义") String message) {
        MapOutputConverter converter = new MapOutputConverter();
        String format = converter.getFormat();

        String raw = chatClient.prompt()
                .user(message + "\n\n" + format)
                .call()
                .content();

        return new MapManualResult(format, raw, converter.convert(raw));
    }
}
