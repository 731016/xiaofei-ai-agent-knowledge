import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Col, Input, Row, Select, Space, Statistic, Typography } from 'antd'
import MarkdownText from '../components/MarkdownText'

const { Paragraph, Text } = Typography

const voiceOptions = ['产品经理', '海盗', '小学老师', '脱口秀演员'].map((v) => ({ label: v, value: v }))

interface Result {
  text: string
  ms: number | null
  loading: boolean
}

const empty: Result = { text: '', ms: null, loading: false }

export default function PromptTemplateDemo() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('介绍一下 Spring AI')
  const [voiceA, setVoiceA] = useState('产品经理')
  const [voiceB, setVoiceB] = useState('海盗')
  const [sysA, setSysA] = useState<Result>(empty)
  const [sysB, setSysB] = useState<Result>(empty)
  const [userA, setUserA] = useState<Result>(empty)
  const [userB, setUserB] = useState<Result>(empty)
  const [tplA, setTplA] = useState<Result>(empty)
  const [tplB, setTplB] = useState<Result>(empty)

  const request = (url: string, set: (r: Result) => void) => {
    set({ text: '', ms: null, loading: true })
    const t0 = performance.now()
    fetch(url)
      .then((r) => r.text())
      .then((text) => set({ text, ms: Math.round(performance.now() - t0), loading: false }))
      .catch((e) => set({ text: '请求失败：' + e, ms: null, loading: false }))
  }

  const runAll = () => {
    const q = encodeURIComponent(message)
    const a = encodeURIComponent(voiceA)
    const b = encodeURIComponent(voiceB)
    request(`/chat/prompt/textPrompt?message=${q}&voice=${a}`, setSysA)
    request(`/chat/prompt/textPrompt?message=${q}&voice=${b}`, setSysB)
    request(`/chat/prompt/userTemplate?message=${q}&style=${a}`, setUserA)
    request(`/chat/prompt/userTemplate?message=${q}&style=${b}`, setUserB)
    request(`/chat/prompt/promptTemplate?message=${q}&style=${a}`, setTplA)
    request(`/chat/prompt/promptTemplate?message=${q}&style=${b}`, setTplB)
  }

  const loading = [sysA, sysB, userA, userB, tplA, tplB].some((r) => r.loading)

  const renderCard = (
    label: string,
    voice: string,
    setVoice: (v: string) => void,
    res: Result,
  ) => (
    <Card
      title={label}
      extra={
        <Select
          value={voice}
          onChange={setVoice}
          options={voiceOptions}
          showSearch
          style={{ width: 140 }}
          // 允许输入自定义口吻
          onSearch={(v) => v && setVoice(v)}
        />
      }
    >
      <Statistic title="完整返回耗时" value={res.loading ? '请求中…' : (res.ms ?? '-')} suffix={res.ms !== null ? 'ms' : ''} />
      <div style={{ marginTop: 16 }}>
        <MarkdownText content={res.text} />
      </div>
    </Card>
  )

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => navigate('/')}>← 返回列表</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>
          提示词模板：系统消息 / 用户消息 / PromptTemplate
        </Typography.Title>
      </Space>

      <Paragraph type="secondary">
        三种写法，同一个问题、同两个口吻，一次全部对比：
        ① <Text code>GET /chat/prompt/textPrompt</Text> — 系统消息用 <Text code>prompts/system-message.st</Text> 模板；
        ② <Text code>GET /chat/prompt/userTemplate</Text> — 用户消息用 <Text code>prompts/user-message.st</Text> 模板；
        ③ <Text code>GET /chat/prompt/promptTemplate</Text> — 不用 .system()/.user()，直接{' '}
        <Text code>new PromptTemplate("...").create(Map)</Text> 得到 Prompt 再调用。
      </Paragraph>

      <Space.Compact style={{ width: '100%', marginBottom: 24 }}>
        <Input value={message} onChange={(e) => setMessage(e.target.value)} onPressEnter={runAll} />
        <Button type="primary" loading={loading} onClick={runAll}>
          同时发送（3 组 × 2 口吻）
        </Button>
      </Space.Compact>

      <Typography.Title level={5}>① 系统消息模板 .system()</Typography.Title>
      <Paragraph type="secondary" style={{ marginTop: 0 }}>
        <Text code>.system(s -&gt; s.text(resource).param("voice", ...))</Text>，占位符 {'{voice}'} 在系统消息里。
      </Paragraph>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>{renderCard('口吻 A', voiceA, setVoiceA, sysA)}</Col>
        <Col span={12}>{renderCard('口吻 B', voiceB, setVoiceB, sysB)}</Col>
      </Row>

      <Typography.Title level={5}>② 用户消息模板 .user()</Typography.Title>
      <Paragraph type="secondary" style={{ marginTop: 0 }}>
        <Text code>.user(u -&gt; u.text(resource).param("style", ...).param("question", ...))</Text>
        ，系统消息固定，口吻由用户消息模板里的 {'{style}'} 决定。
      </Paragraph>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>{renderCard('口吻 A', voiceA, setVoiceA, userA)}</Col>
        <Col span={12}>{renderCard('口吻 B', voiceB, setVoiceB, userB)}</Col>
      </Row>

      <Typography.Title level={5}>③ PromptTemplate 直调</Typography.Title>
      <Paragraph type="secondary" style={{ marginTop: 0 }}>
        <Text code>new PromptTemplate("...{'{style}'}...{'{question}'}...").create(Map.of(...))</Text> →{' '}
        <Text code>chatClient.prompt(prompt)</Text>，这就是 ①② 内部做的事，只是没收汁。
      </Paragraph>
      <Row gutter={16}>
        <Col span={12}>{renderCard('口吻 A', voiceA, setVoiceA, tplA)}</Col>
        <Col span={12}>{renderCard('口吻 B', voiceB, setVoiceB, tplB)}</Col>
      </Row>
    </div>
  )
}
