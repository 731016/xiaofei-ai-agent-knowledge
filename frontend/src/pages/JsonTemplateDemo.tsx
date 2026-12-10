import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Input, Select, Space, Statistic, Tag, Typography } from 'antd'
import MarkdownText from '../components/MarkdownText'

const { Paragraph, Text } = Typography

const voiceOptions = ['产品经理', '海盗', '小学老师', '脱口秀演员'].map((v) => ({ label: v, value: v }))

const template = `你是一个信息提取助手，请用<voice>的口吻回答用户的问题，并严格按下面的 JSON 格式输出，不要输出其他内容：
{"summary": "一句话摘要", "keywords": ["关键词1", "关键词2"]}`

// 模型可能把 JSON 包在 ```json 代码块里，先去掉再解析
const formatJson = (text: string): string | null => {
  const cleaned = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '')
  try {
    return JSON.stringify(JSON.parse(cleaned), null, 2)
  } catch {
    return null
  }
}

export default function JsonTemplateDemo() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('介绍一下 Spring AI')
  const [voice, setVoice] = useState('产品经理')
  const [text, setText] = useState('')
  const [ms, setMs] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  const run = () => {
    setText('')
    setMs(null)
    setLoading(true)
    const t0 = performance.now()
    const url = `/chat/prompt/jsonPrompt?message=${encodeURIComponent(message)}&voice=${encodeURIComponent(voice)}`
    fetch(url)
      .then((r) => r.text())
      .then((t) => {
        setText(t)
        setMs(Math.round(performance.now() - t0))
      })
      .catch((e) => setText('请求失败：' + e))
      .finally(() => setLoading(false))
  }

  const pretty = text ? formatJson(text) : null

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => navigate('/')}>← 返回列表</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>
          含 JSON 的提示词模板
        </Typography.Title>
      </Space>

      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="为什么占位符要改用 < >"
        description={
          <>
            默认的模板占位符是 <Text code>{'{voice}'}</Text>，会与 JSON 示例里的花括号冲突。
            后端在这个请求上用 <Text code>templateRenderer</Text> 把分隔符改成{' '}
            <Text code>{'< >'}</Text>，模板里写 <Text code>{'<voice>'}</Text>，
            JSON 的 <Text code>{'{}'}</Text> 就能原样保留。其他接口不受影响，仍使用默认的 <Text code>{'{}'}</Text>。
          </>
        }
      />

      <Paragraph type="secondary">
        调用接口 <Text code>GET /chat/prompt/jsonPrompt</Text>，后端从{' '}
        <Text code>prompts/json-system-message.st</Text> 加载模板：
      </Paragraph>
      <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, whiteSpace: 'pre-wrap' }}>{template}</pre>

      <Space.Compact style={{ width: '100%', margin: '16px 0' }}>
        <Input value={message} onChange={(e) => setMessage(e.target.value)} onPressEnter={run} />
        <Select
          value={voice}
          onChange={setVoice}
          options={voiceOptions}
          showSearch
          style={{ width: 140 }}
          onSearch={(v) => v && setVoice(v)}
        />
        <Button type="primary" loading={loading} onClick={run}>
          发送
        </Button>
      </Space.Compact>

      <Card
        title="模型返回"
        extra={text ? pretty ? <Tag color="green">合法 JSON</Tag> : <Tag color="orange">不是合法 JSON</Tag> : null}
      >
        <Statistic title="完整返回耗时" value={loading ? '请求中…' : (ms ?? '-')} suffix={ms !== null ? 'ms' : ''} />
        <div style={{ marginTop: 16 }}>
          {pretty ? (
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{pretty}</pre>
          ) : (
            <MarkdownText content={text} />
          )}
        </div>
      </Card>
    </div>
  )
}
