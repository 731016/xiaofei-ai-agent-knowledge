# Spring AI 到 Spring AI Alibaba 学习计划

> 每天 4 小时 | 专案驱动 | 聊天用 DeepSeek | RAG 向量化用通义千问 text-embedding | 向量存储先用 SimpleVectorStore

## 第 0 天：环境

- 用 Spring Initializr 生成骨架：Spring Boot 4.0.x + Spring AI 2.0.x，JDK 21
- 联网构建通过，DeepSeek 最小调用 `/chat` 跑通
- 收尾项：Logback 日志配置、springdoc 接口文档
- API Key 一律用环境变量 `DEEPSEEK_API_KEY`，不写进文件；旧 Key 尽快轮换

## 第 1 周：基础调用（约 28 小时）

| 天 | 要加进项目的功能 | 要学会的点 | 参考文档 |
|---|---|---|---|
| 1（已完成） | 同步接口 `/chat/text` 和流式接口 `/chat/stream`（返回 `Flux<String>`），前端有对比页 | `ChatClient` 的 `call()` 和 `stream()` 的区别 | [Chat Client API](https://docs.spring.io/spring-ai/reference/api/chatclient.html) |
| 2 | 提示词模板和系统消息，prompt 放到 `resources/prompts/` | `PromptTemplate`、System Message、User Message（`.user(String)` 简写，`UserMessage` 对象写法，一次 prompt 多条用户消息） | [Prompts](https://docs.spring.io/spring-ai/reference/api/prompt.html)<br>· 角色区别：`Message` → `Roles`<br>· 占位符 `{变量}`：`PromptTemplate`、`Example Usage`<br>· 系统消息模板：`Example Usage` 第二个示例（`SystemPromptTemplate`）<br>· 模板放文件：`Using resources instead of raw Strings`（`.st` 文件，`@Value("classpath:/prompts/xxx.st") Resource`）<br>· 模板含 JSON 避免 `{}` 冲突：`Using a custom template renderer`<br>[Chat Client API](https://docs.spring.io/spring-ai/reference/api/chatclient.html)：项目用 `ChatClient`，`.system()`、`.user()` 写法看这页 |
| 3 | 结构化输出，接口返回 Java 对象；加一个手写 OutputConverter 的对照接口，把生成的 JSON Schema 打印出来 | `entity()`（单对象 + 泛型列表）、`BeanOutputConverter`、`MapOutputConverter`、JSON Schema（`entity()` 背后自动拼 schema 的原理） | [Structured Output](https://docs.spring.io/spring-ai/reference/api/structured-output.html)<br>[Output Converters](https://docs.spring.io/spring-ai/reference/api/structured-output/converters.html) |
| 4 | 统一的模型参数配置（温度、最大 token） | `ChatOptions`、配置与代码覆盖的优先级 | [Chat Models](https://docs.spring.io/spring-ai/reference/api/chatmodel.html)<br>[DeepSeek](https://docs.spring.io/spring-ai/reference/api/chat/deepseek-chat.html) |
| 5 | 异常处理和超时重试 | 调用失败时的表现 | 暂无，动手时再查 |
| 6-7 | 复盘，整理成小接口集合，Swagger 可见 | 查缺补漏 | — |

## 第 2 周：进阶能力（约 28 小时）

| 天 | 要加进项目的功能 | 要学会的点 | 参考文档 |
|---|---|---|---|
| 1-2 | 自定义 Advisor（请求耗时、日志） | Advisor 调用链 | [Advisors](https://docs.spring.io/spring-ai/reference/api/advisors.html) |
| 3-4 | 消息历史管理（多轮对话记忆），按会话 ID 区分 | `ChatMemory` + `MessageChatMemoryAdvisor`，先内存版再考虑持久化 | [Chat Memory](https://docs.spring.io/spring-ai/reference/api/chat-memory.html) |
| 5-6 | Tool Calling 示例（查时间或天气） | `@Tool`、工具调用流程 | [Tool Calling](https://docs.spring.io/spring-ai/reference/api/tools.html) |
| 7 | 复盘 | Advisor、记忆、工具如何组合 | — |

提示：DeepSeek 在 Tool Calling 和结构化输出上的表现可能与 OpenAI 有差异，遇到不一致时先看日志，再判断是模型问题还是配置问题。

## 第 3 周：RAG 和衔接（约 28 小时）

| 天 | 内容 |
|---|---|
| 1 | 注册阿里云百炼，拿到 API Key，配置环境变量 `DASHSCOPE_API_KEY` |
| 2 | 文档读取与切片，用 `SimpleVectorStore` 先跑通 |
| 3 | 通义千问 text-embedding 向量化与检索 |
| 4 | 检索问答：把检索结果交给 DeepSeek 作答 |
| 5 | 视情况换成持久化向量库（如 PGvector） |
| 6-7 | 预览 Spring AI Alibaba，认识 ReactAgent，迁移一个功能试试 |

多模态不在这次范围内。

## 待查证事项

- Spring AI Alibaba 的依赖坐标和 Embedding 默认版本，第 3 周开始前先查官方文档
- springdoc 的 3.0.x 具体版本号，到 Maven Central 确认
- 官方文档最新是 2.1.0，项目用的是 Spring AI 2.0.3，示例遇到编译不过时以本地依赖里的类为准
