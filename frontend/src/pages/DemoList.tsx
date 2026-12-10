import { Card, Col, Row, Tag, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'
import { demoCategories, demos } from '../demos'

export default function DemoList() {
  const navigate = useNavigate()

  return (
    <>
      <Typography.Title level={4}>演示列表</Typography.Title>
      {demoCategories.map((category) => (
        <div key={category} style={{ marginBottom: 32 }}>
          <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 12 }}>
            {category}
          </Typography.Title>
          <Row gutter={[16, 16]}>
            {demos
              .filter((d) => d.category === category)
              .map((d) => (
                <Col key={d.path} xs={24} md={12} lg={8}>
                  <Card
                    hoverable
                    title={d.title}
                    extra={<Tag color="blue">{d.tag}</Tag>}
                    onClick={() => navigate(`/demo/${d.path}`)}
                    style={{ height: '100%' }}
                  >
                    <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
                      {d.description}
                    </Typography.Paragraph>
                  </Card>
                </Col>
              ))}
          </Row>
        </div>
      ))}
    </>
  )
}
