import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Col, Input, Row, Slider, Space, Statistic, Tag, Typography } from 'antd'
import MarkdownText from '../components/MarkdownText'

const { Paragraph, Text } = Typography

interface Result {
  text: string
  ms: number | null
  loading: boolean
}

const empty: Result = { text: '', ms: null, loading: false }

export default function ChatOptionsDemo() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('写一首关于春天的四行诗')
  const [temperature, setTemperature] = useState(0)
  const [maxTokens, setMaxTokens] = useState(200)
  const [resA, setResA] = useState<Result>(empty)
  const [resB, setResB] = useState<Result>(empty)

  const request = (url: string, set: (r: Result) => void) => {
    set({ text: '', ms: null, loading: true })
    const t0 = performance.now()
    fetch(url)
      .then((r) => r.text())
      .then((text) => set({ text, ms: Math.round(performance.now() - t0), loading: false }))
      .catch((e) => set({ text: '请求失败：' + e, ms: null, loading: false }))
  }

  const runBoth = () => {
    request(`/chat/text?message=${encodeURIComponent(message)}`, setResA)
    request(
      `/chat/options?message=${encodeURIComponent(message)}&temperature=${temperature}&maxTokens=${maxTokens}`,
      setResB,
    )
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => navigate('/')}>← 返回列表</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>
          ChatOptions：模型参数与优先级
        </Typography.Title>
      </Space>

      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="参数优先级：代码覆盖配置"
        description={
          <>
            ① 全局默认：<Text code>application.properties</Text> 里的{' '}
            <Text code>spring.ai.openai.chat.options.temperature</Text>，对所有请求生效。
            ② 代码覆盖：本次请求用 <Text code>.options(OpenAiChatOptions.builder()...)</Text> 显式设置，
            只对本次请求生效并覆盖 ①。左右两侧同一问题，对比两者的回答差异。
          </>
        }
      />

      <Paragraph type="secondary">
        左侧调用 <Text code>GET /chat/text</Text>（不传参数，走全局配置）；
        右侧调用 <Text code>GET /chat/options</Text>（代码传参）。
        把 temperature 分别设 0 和 2 多发几次，把 maxTokens 设成 50 看回答被截断。
      </Paragraph>

      <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
        <Input value={message} onChange={(e) => setMessage(e.target.value)} onPressEnter={runBoth} />
        <Button type="primary" loading={resA.loading || resB.loading} onClick={runBoth}>
          同时发送
        </Button>
      </Space.Compact>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="① 全局配置" extra={<Tag>走配置文件</Tag>}>
            <Statistic
              title="完整返回耗时"
              value={resA.loading ? '请求中…' : (resA.ms ?? '-')}
              suffix={resA.ms !== null ? 'ms' : ''}
            />
            <div style={{ marginTop: 16 }}>
              <MarkdownText content={resA.text} />
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="② 代码覆盖（ChatOptions）" extra={<Tag color="blue">{`temperature=${temperature} · maxTokens=${maxTokens}`}</Tag>}>
            <Space direction="vertical" style={{ width: '100%', marginBottom: 16 }}>
              <Text type="secondary">temperature（0=稳定，2=放飞）</Text>
              <Slider min={0} max={2} step={0.1} value={temperature} onChange={setTemperature} />
              <Text type="secondary">maxTokens（回答长度上限，设 50 看截断）</Text>
              <Slider min={50} max={1000} step={50} value={maxTokens} onChange={setMaxTokens} />
            </Space>
            <Statistic
              title="完整返回耗时"
              value={resB.loading ? '请求中…' : (resB.ms ?? '-')}
              suffix={resB.ms !== null ? 'ms' : ''}
            />
            <div style={{ marginTop: 16 }}>
              <MarkdownText content={resB.text} />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
