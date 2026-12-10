import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Col, Input, Progress, Row, Select, Space, Statistic, Tag, Typography } from 'antd'
import type { AttractionCard } from '../types'

const { Paragraph, Text } = Typography

type Mode = 'single' | 'list' | 'manual' | 'manualMap'

interface ManualResult {
  jsonSchema: string
  format: string
  rawResponse: string
  parsed: AttractionCard
}

interface MapManualResult {
  format: string
  rawResponse: string
  parsed: Record<string, unknown>
}

const modeOptions = [
  { label: '单个对象（entity）', value: 'single' },
  { label: '对象列表（entity，泛型）', value: 'list' },
  { label: '手写 BeanOutputConverter', value: 'manual' },
  { label: '手写 MapOutputConverter', value: 'manualMap' },
]

export default function StructuredOutputDemo() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('介绍一个适合周末去的景点')
  const [mode, setMode] = useState<Mode>('single')
  const [data, setData] = useState<AttractionCard[] | null>(null)
  const [manual, setManual] = useState<ManualResult | null>(null)
  const [mapManual, setMapManual] = useState<MapManualResult | null>(null)
  const [ms, setMs] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const run = () => {
    setData(null)
    setManual(null)
    setMapManual(null)
    setError('')
    setMs(null)
    setLoading(true)
    const t0 = performance.now()
    const paths: Record<Mode, string> = {
      single: '/chat/structured',
      list: '/chat/structured/list',
      manual: '/chat/structured/manual',
      manualMap: '/chat/structured/manual/map',
    }
    fetch(`${paths[mode]}?message=${encodeURIComponent(message)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        const json = await r.json()
        if (mode === 'single' || mode === 'list') {
          setData(Array.isArray(json) ? json : [json])
        } else if (mode === 'manual') {
          setManual(json)
        } else {
          setMapManual(json)
        }
        setMs(Math.round(performance.now() - t0))
      })
      .catch((e) => setError('请求失败：' + e))
      .finally(() => setLoading(false))
  }

  const cards = data ?? (manual ? [manual.parsed] : null)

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
            → 模型返回 JSON → 自动反序列化成 Java 对象。选「手写 BeanOutputConverter」可以把这三步摊开看：
            <Text code>getJsonSchema()</Text> 生成 Schema、<Text code>getFormat()</Text> 拼进提示词、
            <Text code>convert(raw)</Text> 手动反序列化。字段上的 <Text code>@JsonPropertyDescription</Text>
            会写进 Schema，帮助模型正确填值。
          </>
        }
      />

      <Paragraph type="secondary">
        目标结构（后端 <Text code>AttractionCard</Text> record）：<Text code>name / city / summary / tags / score</Text>。
        对照关系：<Text code>entity()</Text> 自动版 vs <Text code>BeanOutputConverter</Text> 手写版；
        <Text code>MapOutputConverter</Text> 则不需要 Java 类，动态结构直接落到 <Text code>Map</Text>。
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

      {manual && (
        <Card title="① 生成的 JSON Schema（converter.getJsonSchema()，也打印在后端日志里）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{manual.jsonSchema}</pre>
        </Card>
      )}

      {manual && (
        <Card title="② 拼进提示词末尾的格式说明（converter.getFormat()）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{manual.format}</pre>
        </Card>
      )}

      {cards && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {cards.map((card, i) => (
            <Col span={cards.length > 1 ? 12 : 24} key={i}>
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

      {manual && (
        <Card title="③ 模型原始返回（convert 之前的纯文本）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{manual.rawResponse}</pre>
        </Card>
      )}

      {manual && (
        <Card title="④ convert(raw) 之后的 Java 对象（序列化回 JSON）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(manual.parsed, null, 2)}</pre>
        </Card>
      )}

      {data && !manual && (
        <Card title="原始 JSON（即 Java 对象序列化后的结果）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(data.length === 1 && mode === 'single' ? data[0] : data, null, 2)}</pre>
        </Card>
      )}

      {mapManual && (
        <Card title="MapOutputConverter 的格式说明（getFormat()，没有 schema）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{mapManual.format}</pre>
        </Card>
      )}

      {mapManual && (
        <Card title="模型原始返回（convert 之前）" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{mapManual.rawResponse}</pre>
        </Card>
      )}

      {mapManual && (
        <Card title="convert(raw) 之后的 Map<String,Object>" style={{ marginTop: 16 }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(mapManual.parsed, null, 2)}</pre>
        </Card>
      )}
    </div>
  )
}
