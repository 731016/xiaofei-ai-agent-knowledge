import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Col, Input, Row, Space, Statistic } from 'antd'
import MarkdownText from '../components/MarkdownText'

export default function CallVsStream() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('写一篇 300 字的短文')
  const [text, setText] = useState('')
  const [stream, setStream] = useState('')
  const [textMs, setTextMs] = useState<number | null>(null)
  const [firstMs, setFirstMs] = useState<number | null>(null)
  const [totalMs, setTotalMs] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const esRef = useRef<EventSource | null>(null)

  const run = () => {
    esRef.current?.close()
    setText('')
    setStream('')
    setTextMs(null)
    setFirstMs(null)
    setTotalMs(null)
    setLoading(true)
    const q = encodeURIComponent(message)

    // 同步接口：等完整结果
    const t0 = performance.now()
    fetch(`/chat/text?message=${q}`)
      .then((r) => r.text())
      .then((t) => {
        setText(t)
        setTextMs(Math.round(performance.now() - t0))
      })
      .catch((e) => setText('请求失败：' + e))

    // 流式接口：逐段追加
    const s0 = performance.now()
    let first = true
    const es = new EventSource(`/chat/stream?message=${q}`)
    esRef.current = es
    es.onmessage = (e) => {
      if (first) {
        setFirstMs(Math.round(performance.now() - s0))
        first = false
      }
      setStream((prev) => prev + e.data)
    }
    // 流结束时也会触发 onerror，关闭即可，避免自动重连
    es.onerror = () => {
      setTotalMs(Math.round(performance.now() - s0))
      es.close()
      setLoading(false)
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Button onClick={() => navigate('/')}>← 返回列表</Button>
      <Space.Compact style={{ width: '100%' }}>
        <Input value={message} onChange={(e) => setMessage(e.target.value)} onPressEnter={run} />
        <Button type="primary" loading={loading} onClick={run}>
          同时发送
        </Button>
      </Space.Compact>
      <Row gutter={16}>
        <Col span={12}>
          <Card title="/chat/text（call）">
            <Statistic title="完整返回耗时" value={textMs ?? '等待中…'} suffix={textMs !== null ? 'ms' : ''} />
            <div style={{ marginTop: 16 }}>
              <MarkdownText content={text} />
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="/chat/stream（stream）">
            <Space size="large">
              <Statistic title="首字耗时" value={firstMs ?? '等待中…'} suffix={firstMs !== null ? 'ms' : ''} />
              <Statistic title="全部完成" value={totalMs ?? '-'} suffix={totalMs !== null ? 'ms' : ''} />
            </Space>
            <div style={{ marginTop: 16 }}>
              <MarkdownText content={stream} streaming={loading} />
            </div>
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
