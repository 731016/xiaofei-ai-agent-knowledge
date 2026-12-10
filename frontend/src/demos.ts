export const demoCategories = ['Chat Model', 'Prompt 管理', '结构化输出'] as const

export type DemoCategory = (typeof demoCategories)[number]

export interface Demo {
  path: string
  title: string
  description: string
  category: DemoCategory
  tag: string
}

// 新增演示：在这里加一项（选好 category），再到 App.tsx 里加一条路由即可
export const demos: Demo[] = [
  {
    path: 'call-vs-stream',
    title: 'call() vs stream() 对比',
    description: '同时调用同步接口 /chat/text 和流式接口 /chat/stream，对比完整返回耗时与首字耗时。',
    category: 'Chat Model',
    tag: 'call / stream',
  },
  {
    path: 'chat-options',
    title: 'ChatOptions：模型参数与优先级',
    description: '对比 /chat/text（走全局配置）与 /chat/options（代码覆盖），用滑块调 temperature、maxTokens，实证代码覆盖配置。',
    category: 'Chat Model',
    tag: 'ChatOptions',
  },
  {
    path: 'fail-retry',
    title: '异常处理与超时重试',
    description: '调用 /chat/fail 制造三种失败：4xx（BadRequestException，瞬间失败不重试）与网络错误（OpenAIIoException，由 RetryTemplate 退避重试），观察异常类型、耗时与实际重试次数。',
    category: 'Chat Model',
    tag: '异常与重试',
  },
  {
    path: 'prompt-template',
    title: '提示词模板：切换回答口吻',
    description: '调用 /chat/prompt/textPrompt，用 voice 参数替换系统消息模板里的 {voice} 占位符，并排对比不同口吻。',
    category: 'Prompt 管理',
    tag: '提示词模板',
  },
  {
    path: 'json-template',
    title: '含 JSON 的提示词模板',
    description: '调用 /chat/prompt/jsonPrompt，模板里含 JSON 示例，本次请求把占位符分隔符改为 < >，避免与花括号冲突。',
    category: 'Prompt 管理',
    tag: 'JSON 模板',
  },
  {
    path: 'structured-output',
    title: '结构化输出：返回 Java 对象',
    description: '调用 /chat/structured，用 .call().entity(Class) 自动拼 JSON Schema 并反序列化成 AttractionCard；列表接口演示 ParameterizedTypeReference 解决泛型擦除。',
    category: '结构化输出',
    tag: 'entity()',
  },
]
