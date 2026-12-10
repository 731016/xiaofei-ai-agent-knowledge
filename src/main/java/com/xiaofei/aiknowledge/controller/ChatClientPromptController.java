package com.xiaofei.aiknowledge.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.chat.prompt.SystemPromptTemplate;
import org.springframework.ai.template.st.StTemplateRenderer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * ChatClient 的提示词模板与系统消息用法。
 * <p>
 * 系统消息模板放在 resources/prompts/system-message.st，用 {voice} 作占位符，
 * 调用时通过 param("voice", ...) 在运行时替换，从而切换回答的口吻。
 * <p>
 * 第 2 天补的三种写法：
 * <ul>
 *   <li>/chat/prompt/promptTemplate：PromptTemplate 类直接创建 Prompt，对照 .system()/.user() 的高阶封装</li>
 *   <li>/chat/prompt/userTemplate：用户消息也用 .st 模板文件（.user(u -&gt; ...)），与系统消息模板对称</li>
 *   <li>/chat/prompt/messages：用 SystemMessage/UserMessage 对象和 .messages(...) 显式控制角色与多条消息</li>
 * </ul>
 */
@Tag(name = "ChatClient 提示词模板", description = "系统消息/用户消息模板（.st 文件）+ 占位符参数 + Message 对象与角色")
@RestController
public class ChatClientPromptController {

    /**
     * 系统消息模板文件，占位符 {voice} 表示回答口吻。
     */
    private final Resource systemResource;

    /**
     * 含 JSON 示例的系统消息模板，占位符用 &lt;voice&gt;，避免与 JSON 的 {} 冲突。
     */
    private final Resource jsonSystemResource;

    /**
     * 用户消息模板文件，占位符 {style} 和 {question}。
     */
    private final Resource userMessageResource;

    private final ChatClient chatClient;

    /**
     * 资源必须通过构造方法参数注入：用 @Value 注入字段时，构造方法执行时字段还是 null。
     * <p>
     * 这里不设置 defaultSystem：模板含 {voice} 占位符，每次调用都必须传参，
     * 在调用处用 .system(...) 设置即可，避免系统消息被设置两次。
     * <p>
     * 也不设置 defaultTemplateRenderer：占位符分隔符只在需要的请求上单独指定（见 jsonPrompt），
     * 其他接口保持默认的 {}。
     *
     * @param builder        Spring AI 自动配置的 ChatClient.Builder（prototype 作用域），底层对接 DeepSeek
     * @param systemResource 系统消息模板文件
     * @param jsonSystemResource 含 JSON 示例的系统消息模板文件
     * @param userMessageResource 用户消息模板文件
     */
    public ChatClientPromptController(ChatClient.Builder builder,
                                      @Value("classpath:/prompts/system-message.st") Resource systemResource,
                                      @Value("classpath:/prompts/json-system-message.st") Resource jsonSystemResource,
                                      @Value("classpath:/prompts/user-message.st") Resource userMessageResource) {
        this.systemResource = systemResource;
        this.jsonSystemResource = jsonSystemResource;
        this.userMessageResource = userMessageResource;
        this.chatClient = builder
                /*暂时只设置在下方的方法上
                .defaultTemplateRenderer(StTemplateRenderer.builder()
                        .startDelimiterToken('<')
                        .endDelimiterToken('>')
                        .build())*/
                .build();
    }

    /**
     * 使用系统消息模板对话：先用模板文件设定角色，再把用户提问作为用户消息发给模型。
     *
     * @param message 用户提问内容
     * @param voice   回答口吻，替换模板里的 {voice} 占位符
     * @return 模型的完整回答（同步 call，一次性返回）
     */
    @Operation(
            summary = "系统消息模板对话",
            description = "从 prompts/system-message.st 加载系统消息，用 voice 参数替换占位符 {voice}，"
                    + "再以 message 作为用户消息调用模型，返回完整回答。")
    @GetMapping("/chat/prompt/textPrompt")
    public String prompt(
            @Parameter(description = "用户提问内容", example = "介绍一下 Spring AI")
            @RequestParam String message,
            @Parameter(description = "回答口吻，替换模板中的 {voice}", example = "产品经理")
            @RequestParam(defaultValue = "产品经理") String voice) {

        /*要同时设置模板文本和占位符参数，只有 Consumer 这个重载能做到
        .system(new Consumer<ChatClient.PromptSystemSpec>() {
            @Override
            public void accept(ChatClient.PromptSystemSpec s) {
                s.text(systemResource).param("voice", voice);
            }
        })*/
        return chatClient.prompt()
                .system(s -> s.text(systemResource).param("voice", voice))
                .user(message)
                .call()
                .content();
    }

    /**
     * 模板含 JSON 时的写法：默认分隔符 {} 会与 JSON 的花括号冲突，
     * 所以在本次请求上用 templateRenderer 把分隔符改成 &lt; &gt;，模板里写 &lt;voice&gt;，JSON 的 {} 原样保留。
     *
     * @param message 用户提问内容
     * @param voice   回答口吻，替换模板里的 &lt;voice&gt; 占位符
     * @return 模型按模板要求输出的 JSON 文本（同步 call，一次性返回）
     */
    @Operation(
            summary = "含 JSON 的系统消息模板对话",
            description = "从 prompts/json-system-message.st 加载系统消息，模板里含 JSON 示例，"
                    + "本次请求用 templateRenderer 把占位符分隔符改为 < >（StTemplateRenderer），用 voice 参数替换 <voice>，返回完整回答。")
    @GetMapping("/chat/prompt/jsonPrompt")
    public String jsonPrompt(
            @Parameter(description = "用户提问内容", example = "解释一下 List<String> 是什么")
            @RequestParam String message,
            @Parameter(description = "回答口吻，替换模板中的 <voice>", example = "产品经理")
            @RequestParam(defaultValue = "产品经理") String voice) {
        return chatClient.prompt()
                .system(s -> s.text(jsonSystemResource).param("voice", voice))
                .user(message)
                //这个可以直接设置在创建chatClient的时候，就不用每个接口都需要加了
                .templateRenderer(StTemplateRenderer.builder()
                        .startDelimiterToken('<')
                        .endDelimiterToken('>')
                        .build())
                .call()
                .content();
    }

    /**
     * PromptTemplate 类的直接用法：模板 → 渲染 → 生成 Prompt，再交给 ChatClient。
     * <p>
     * .system()/.user() 是高阶封装，内部同样是 PromptTemplate；手动 new 一次能看清
     * "模板 + 参数 → Prompt（内含一条 UserMessage）" 这个过程。
     *
     * @param message 用户提问内容，替换占位符 {question}
     * @param style   回答口吻，替换占位符 {style}
     * @return 模型的完整回答
     */
    @Operation(
            summary = "PromptTemplate 直接创建 Prompt",
            description = "new PromptTemplate(\"...{style}...{question}...\").create(Map.of(...)) 得到 Prompt，"
                    + "再 chatClient.prompt(prompt) 调用。对照 .user(String) 的高阶写法，理解模板渲染这一步。")
    @GetMapping("/chat/prompt/promptTemplate")
    public String promptTemplate(
            @Parameter(description = "提问内容，替换 {question}", example = "介绍一下 Spring AI")
            @RequestParam(defaultValue = "介绍一下 Spring AI") String message,
            @Parameter(description = "回答口吻，替换 {style}", example = "产品经理")
            @RequestParam(defaultValue = "产品经理") String style) {
        Prompt prompt = new PromptTemplate("请用{style}的口吻，用三句话介绍下面这个主题：{question}")
                .create(Map.of("style", style, "question", message));
        return chatClient.prompt(prompt).call().content();
    }

    /**
     * 用户消息也用模板文件：和系统消息模板(.system)对称，区别只是挂在 .user(...) 上。
     * 占位符 {style}、{question} 通过 lambda 里的 param 传入。
     *
     * @param message 用户提问内容，替换 {question}
     * @param style   回答口吻，替换 {style}
     * @return 模型的完整回答
     */
    @Operation(
            summary = "用户消息模板（.user + Resource）",
            description = "从 prompts/user-message.st 加载用户消息模板，用 .user(u -> u.text(resource).param(...)) "
                    + "替换 {style}、{question}。此前用户消息都是直接传字符串，这是模板化写法。")
    @GetMapping("/chat/prompt/userTemplate")
    public String userTemplate(
            @Parameter(description = "提问内容，替换 {question}", example = "什么是提示词模板？")
            @RequestParam(defaultValue = "什么是提示词模板？") String message,
            @Parameter(description = "回答口吻，替换 {style}", example = "小学老师")
            @RequestParam(defaultValue = "小学老师") String style) {
        return chatClient.prompt()
                .system("你是一个乐于助人的助手。")
                .user(u -> u.text(userMessageResource)
                        .param("style", style)
                        .param("question", message))
                .call()
                .content();
    }

    /**
     * 显式构造 Message 对象并发送多条消息，看清"角色"这一层：
     * SystemPromptTemplate 生成 SystemMessage，两条 UserMessage 依次排在后面。
     * <p>
     * 这正是一次请求里的消息结构：system 定规则，多条 user 定输入。
     * 真正的"跨请求历史"（第 2 周的 ChatMemory）就是把历次消息攒成这样的列表再发出去。
     *
     * @param question 第一个用户问题
     * @param followUp 第二个用户问题（追问）
     * @param role     系统消息里的角色名，替换 {role}
     * @return 模型的完整回答
     */
    @Operation(
            summary = "Message 对象与多条用户消息",
            description = "用 SystemPromptTemplate.createMessage(...) 生成 SystemMessage，"
                    + "再配两条 UserMessage，通过 .messages(...) 一次发送。展示 Message 类型与角色分层。")
    @GetMapping("/chat/prompt/messages")
    public String messages(
            @Parameter(description = "第一个问题", example = "什么是向量数据库？")
            @RequestParam(defaultValue = "什么是向量数据库？") String question,
            @Parameter(description = "追问", example = "请再举一个实际使用场景。")
            @RequestParam(defaultValue = "请再举一个实际使用场景。") String followUp,
            @Parameter(description = "系统消息中的角色", example = "数据库工程师")
            @RequestParam(defaultValue = "数据库工程师") String role) {
        Message system = new SystemPromptTemplate("你是一名{role}，回答要专业但通俗。")
                .createMessage(Map.of("role", role));
        return chatClient.prompt()
                .messages(system, new UserMessage(question), new UserMessage(followUp))
                .call()
                .content();
    }
}
