import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Col, Input, Progress, Row, Select, Space, Statistic, Tag, Typography } from 'antd'
import type { AttractionCard } from '../types'

const { Paragraph, Text } = Typography

const modeOptions = [
  { label: '单个对象', value: 'single' },
  { label: '对象列表（泛型）', value: 'list' },
]

export default function StructuredOutputDemo() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('介绍一个适合周末去的景点')
  const [mode, setMode] = useState<'single' | 'list'>('single')
  const [data, setData] = useState<AttractionCard[] | null>(null)
  const [ms, setMs] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const run = () => {
    setData(null)
    setError('')
    setMs(null)
    setLoading(true)
    const t0 = performance.now()
    const path = mode === 'single' ? '/chat/structured' : '/chat/structured/list'
    fetch(`${path}?message=${encodeURIComponent(message)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        const json = await r.json()
        setData(Array.isArray(json) ? json : [json])
        setMs(Math.round(performance.now() - t0))
      })
      .catch((e) => setError('请求失败：' + e))
      .finally(() => setLoading(false))
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => navigate('/')}>← 返回列表</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>
          结构化输出：返回 Java 对象
        </Typography.Title>
      </Space>

      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="entity() 做了什么"
        description={
          <>
            <Text code>.call().entity(AttractionCard.class)</Text> 内部：把类转成 JSON Schema 追加到提示词末尾
            → 模型返回 JSON → 自动反序列化成 Java 对象。等价于手写 JSON 模板的自动化版本。
            列表接口用 <Text code>ParameterizedTypeReference</Text> 解决泛型擦除。
            字段上的 <Text code>@JsonPropertyDescription</Text> 会写进 Schema，帮助模型正确填值。
          </>
        }
      />

      <Paragraph type="secondary">
        目标结构（后端 <Text code>AttractionCard</Text> record）：<Text code>name / city / summary / tags / score</Text>
        ，接口 <Text code>GET /chat/structured</Text>（单对象）与 <Text code>GET /chat/structured/list</Text>（列表）。
      </Paragraph>

      <Space.Compact style={{ width: '100%', margin: '16px 0' }}>
        <Input value={message} onChange={(e) => setMessage(e.target.value)} onPressEnter={run} />
        <Select value={mode} onChange={setMode} options={modeOptions} style={{ width: 170 }} />
        <Button type="primary" loading={loading} onClick={run}>
          发送
        </Button>
      </Space.Compact>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Statistic title="完整返回耗时" value={loading ? '请求中…' : (ms ?? '-')} suffix={ms !== null ? 'ms' : ''} />

      {data && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {data.map((card, i) => (
            <Col span={data.length > 1 ? 12 : 24} key={i}>
              <Card
                title={card.name || '(未命名)'}
                extra={<Tag color="blue">{card.city || '未知城市'}</Tag>}
              >
                <Paragraph style={{ marginBottom: 12 }}>{card.summary}</Paragraph>
                <Space size={[0, 8]} wrap style={{ marginBottom: 12 }}>
                  {(card.tags ?? []).map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </Space>
                <Space align="center">
                  <Text type="secondary">推荐分数</Text>
                  <Progress
                    type="circle"
                    size={56}
                    percent={card.score}
                    format={(p) => p}
                  />
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {data && (
        <Card title="原始 JSON（即 Java 对象序列化后的结果）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(data.length === 1 && mode === 'single' ? data[0] : data, null, 2)}</pre>
        </Card>
      )}
    </div>
  )
}
