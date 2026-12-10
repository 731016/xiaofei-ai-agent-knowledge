import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Col, Input, Row, Space, Statistic, Typography } from 'antd'
import { ArrowLeftOutlined, SendOutlined } from '@ant-design/icons'

const { Title, Paragraph } = Typography

export default function ChatCompare() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('写一篇 500 字的短文')
  const [text, setText] = useState('')
  const [stream, setStream] = useState('')
  const [textMs, setTextMs] = useState<number | null>(null)
  const [firstMs, setFirstMs] = useState<number | null>(null)
  const [totalMs, setTotalMs] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const esRef = useRef<EventSource | null>(null)

  const run = () => {
    esRef.current?.close()
    setText('')
    setStream('')
    setTextMs(null)
    setFirstMs(null)
    setTotalMs(null)
    setRunning(true)
    const q = encodeURIComponent(message)

    // 同步接口：等完整结果
    const t0 = performance.now()
    fetch(`/chat_text?message=${q}`)
      .then((r) => r.text())
      .then((t) => {
        setText(t)
        setTextMs(Math.round(performance.now() - t0))
      })
      .catch((e) => setText('请求失败：' + e))

    // 流式接口：逐段追加
    const s0 = performance.now()
    let first = true
    const es = new EventSource(`/chat_stream?message=${q}`)
    esRef.current = es
    es.onmessage = (e) => {
      if (first) {
        setFirstMs(Math.round(performance.now() - s0))
        first = false
      }
      setStream((prev) => prev + e.data)
    }
    // 流结束时也会触发 onerror，关闭即可，避免浏览器自动重连
    es.onerror = () => {
      setTotalMs(Math.round(performance.now() - s0))
      setRunning(false)
      es.close()
    }
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
          返回列表
        </Button>
        <Title level={3} style={{ margin: 0 }}>
          call() vs stream() 对比
        </Title>
      </Space>

      <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onPressEnter={run}
          placeholder="输入问题，建议选需要长回答的"
        />
        <Button type="primary" icon={<SendOutlined />} loading={running} onClick={run}>
          同时发送
        </Button>
      </Space.Compact>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="/chat_text（call：等完整结果）">
            <Statistic
              title="完整返回耗时"
              value={textMs ?? '-'}
              suffix={textMs !== null ? 'ms' : ''}
            />
            <Paragraph style={{ whiteSpace: 'pre-wrap', marginTop: 16, minHeight: 200 }}>
              {text}
            </Paragraph>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="/chat_stream（stream：逐段推送）">
            <Space size="large">
              <Statistic
                title="首字耗时"
                value={firstMs ?? '-'}
                suffix={firstMs !== null ? 'ms' : ''}
              />
              <Statistic
                title="全部完成"
                value={totalMs ?? '-'}
                suffix={totalMs !== null ? 'ms' : ''}
              />
            </Space>
            <Paragraph style={{ whiteSpace: 'pre-wrap', marginTop: 16, minHeight: 200 }}>
              {stream}
            </Paragraph>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
