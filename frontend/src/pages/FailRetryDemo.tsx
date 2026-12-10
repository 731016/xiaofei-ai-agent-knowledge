import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Col, Descriptions, Row, Space, Statistic, Tag, Typography } from 'antd'
import MarkdownText from '../components/MarkdownText'

const { Paragraph, Text } = Typography

interface FailResult {
  type: string
  ok: boolean
  content?: string
  exception?: string
  message?: string
  rootCause?: string
  retries: number
  retryExhausted?: boolean
  elapsedMs: number
}

export default function FailRetryDemo() {
  const navigate = useNavigate()
  const [res, setRes] = useState<FailResult | null>(null)
  const [loadingType, setLoadingType] = useState('')
  const [error, setError] = useState('')

  const run = (type: string) => {
    setRes(null)
    setError('')
    setLoadingType(type)
    fetch(`/chat/fail?type=${type}`)
      .then(async (r) => {
        // 失败时后端返回 500 + 结构化 JSON（全局异常处理器），照样解析展示异常详情
        setRes(await r.json())
      })
      .catch((e) => setError('请求失败：' + e))
      .finally(() => setLoadingType(''))
  }

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={() => navigate('/')}>← 返回列表</Button>
        <Typography.Title level={3} style={{ margin: 0 }}>
          异常处理与超时重试
        </Typography.Title>
      </Space>

      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="两类异常，重试只对可重试的生效"
        description={
          <>
            <Text code>BadRequestException</Text>（4xx：模型名错、鉴权错）——重试也是浪费，瞬间失败；
            <Text code>OpenAIIoException</Text> / <Text code>OpenAIRetryableException</Text>（5xx、429、连不上）
            ——由后端 <Text code>RetryTemplate</Text> 自动重试，退避递增（当前配置：最多 3 次，1s→2s→...）。
          </>
        }
      />

      <Paragraph type="secondary">
        接口 <Text code>GET /chat/fail</Text> 制造三种调用。观察点：
        <Text strong>模型不存在</Text>瞬间返回 4xx 错误信息、重试 0 次；
        <Text strong>地址连不上</Text>要等完退避时间才失败，耗时明显变长——重试是"看得见"的。
        重试次数由后端 <Text code>RetryListener</Text> 统计（SDK 自带重试已关闭，避免次数叠加）。
      </Paragraph>

      <Space style={{ marginBottom: 16 }} wrap>
        <Button type="primary" loading={loadingType === 'ok'} onClick={() => run('ok')}>
          正常调用（对照）
        </Button>
        <Button danger loading={loadingType === 'bad-model'} onClick={() => run('bad-model')}>
          模型不存在（4xx 不重试）
        </Button>
        <Button danger loading={loadingType === 'bad-url'} onClick={() => run('bad-url')}>
          地址连不上（触发重试）
        </Button>
      </Space>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      {res && (
        <Card
          title="调用结果"
          extra={res.ok ? <Tag color="green">成功</Tag> : <Tag color="red">失败</Tag>}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Statistic title="耗时（含重试与退避等待）" value={res.elapsedMs} suffix="ms" />
            </Col>
            <Col span={12}>
              <Statistic
                title="实际重试次数"
                value={res.retries}
                suffix={
                  res.retryExhausted ? (
                    <Tag color="red" style={{ marginLeft: 8 }}>
                      重试耗尽
                    </Tag>
                  ) : undefined
                }
              />
            </Col>
          </Row>
          {res.ok ? (
            <div style={{ marginTop: 16 }}>
              <MarkdownText content={res.content ?? ''} />
            </div>
          ) : (
            <Descriptions column={1} style={{ marginTop: 16 }}>
              <Descriptions.Item label="异常类型">{res.exception}</Descriptions.Item>
              <Descriptions.Item label="异常信息">{res.message}</Descriptions.Item>
              <Descriptions.Item label="根因类型">{res.rootCause}</Descriptions.Item>
            </Descriptions>
          )}
        </Card>
      )}
    </div>
  )
}
