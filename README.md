# xiaofei-ai-agent-knowledge

基于 Spring AI 2.0 的学习项目：用 DeepSeek（OpenAI 兼容协议）演示 ChatClient 的核心用法，并配一套 React 演示页面逐项验证。

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | JDK 21 · Spring Boot 4.0.10 · Spring AI 2.0.3 |
| 接口文档 | springdoc-openapi（Swagger UI） |
| 前端 | Vite · React · TypeScript · Ant Design |
| 模型 | DeepSeek（经 OpenAI 协议接入） |

## 项目内容

- **ChatClient 基础**：同步调用与流式调用、模型参数（温度、最大 token）、调用失败的异常分类与自动重试
- **Prompt 管理**：系统消息与用户消息、`.st` 模板文件与占位符、消息对象与多消息结构
- **结构化输出**：把回答直接转换成 Java 对象（单对象与泛型列表）
- **前端演示页**：为上述能力提供可视化对比页面，直观看到参数与实际回答的差异

详细的学习路线与进度见 [docs/SpringAI学习计划.md](docs/SpringAI学习计划.md)。

## 快速开始

1. 环境：JDK 21、Maven（或仓库自带 `mvnw`）、Node.js 20+
2. 设置环境变量 `DEEPSEEK_API_KEY`（IDEA 运行配置或系统环境变量），项目不保存明文密钥
3. 启动后端：`./mvnw spring-boot:run`（Windows：`mvnw.cmd spring-boot:run`）
4. 打开接口文档：<http://localhost:8080/swagger-ui/index.html>
5. 启动前端：`cd frontend && npm install && npm run dev`（开发服务器会把 `/chat` 代理到 `localhost:8080`）

## 已知说明

- Spring AI 2.x 的 OpenAI 模块基于官方 OpenAI Java SDK，1.x 的 `OpenAiApi` 已不存在
- `openai-java-core` 会带入旧版非 jakarta `swagger-annotations`，与 springdoc 冲突，已在 `pom.xml` 中排除并统一到 jakarta 2.2.47
- 多模态暂未实现（DeepSeek 不支持视觉输入，需改用支持视觉的模型）
