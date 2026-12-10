# xiaofei-ai-agent-knowledge

基于 Spring AI 2.0 的学习项目：用 DeepSeek（OpenAI 兼容协议）演示 ChatClient 的核心用法，并配一套 React 演示页面逐项验证。

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | JDK 21 · Spring Boot 4.0.10 · Spring AI 2.0.3 |
| 接口文档 | springdoc-openapi 3.0.3（Swagger UI） |
| 前端 | Vite · React 19 · TypeScript · Ant Design 6 |
| 模型 | DeepSeek（经 OpenAI 协议接入） |

## 演示功能

**Chat Model**

- `GET /chat/text`：同步调用，等完整回答一次性返回
- `GET /chat/stream`：流式调用（SSE），首字响应快
- `GET /chat/options`：用 `ChatOptions` 按请求覆盖 temperature / maxTokens
- `GET /chat/fail?type=ok|bad-model|bad-url`：4xx 快速失败 vs 网络错误自动重试，返回实际重试次数

**Prompt 管理**

- `GET /chat/prompt/textPrompt`：系统消息模板（`prompts/system-message.st`）
- `GET /chat/prompt/jsonPrompt`：模板含 JSON，换分隔符避免 `{}` 冲突
- `GET /chat/prompt/promptTemplate`：`PromptTemplate` 直接创建 Prompt
- `GET /chat/prompt/userTemplate`：用户消息模板（`prompts/user-message.st`）
- `GET /chat/prompt/messages`：`Message` 对象与多条消息

**结构化输出**

- `GET /chat/structured`：`.call().entity(Class)` 返回单个 Java 对象
- `GET /chat/structured/list`：返回泛型列表（`ParameterizedTypeReference`）

## 快速开始

### 1. 环境

- JDK 21、Maven（或使用仓库自带 `mvnw`）、Node.js 20+

### 2. 配置密钥

项目不保存任何明文密钥，启动前设置环境变量（IDEA 运行配置或系统环境变量）：

```bash
DEEPSEEK_API_KEY=你的密钥
```

### 3. 启动后端

```bash
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

接口文档：<http://localhost:8080/swagger-ui/index.html>

### 4. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端开发服务器会把 `/chat` 代理到 `localhost:8080`。

## 配置说明

`src/main/resources/application.properties` 关键项：

| 配置 | 说明 |
|---|---|
| `spring.ai.openai.api-key=${DEEPSEEK_API_KEY}` | 密钥走环境变量 |
| `spring.ai.openai.base-url=https://api.deepseek.com` | 用 OpenAI 协议接 DeepSeek |
| `spring.ai.openai.chat.options.model` | 模型名，以 DeepSeek 控制台/报错提示为准 |
| `spring.ai.openai.chat.options.temperature` | 全局默认随机性 |
| `spring.ai.openai.chat.max-retries` | OpenAI SDK 自带重试次数 |

## 项目结构

```
├── src/main/java/com/xiaofei/aiknowledge/controller   # 各演示接口
├── src/main/resources
│   ├── application.properties
│   └── prompts/                                       # .st 提示词模板
├── frontend/                                          # React 演示页
└── docs/SpringAI学习计划.md                            # 学习路线
```

## 已知说明

- Spring AI 2.x 的 OpenAI 模块基于官方 OpenAI Java SDK，1.x 的 `OpenAiApi` 已不存在
- `openai-java-core` 会带入旧版非 jakarta `swagger-annotations`，与 springdoc 冲突，已在 `pom.xml` 中排除并统一到 jakarta 2.2.47
- 多模态暂未实现（DeepSeek 不支持视觉输入，需改用支持视觉的模型）
