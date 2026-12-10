import { Link, Route, Routes } from 'react-router-dom'
import { Layout, Typography } from 'antd'
import DemoList from './pages/DemoList'
import CallVsStream from './pages/CallVsStream'
import PromptTemplateDemo from './pages/PromptTemplateDemo'
import JsonTemplateDemo from './pages/JsonTemplateDemo'
import StructuredOutputDemo from './pages/StructuredOutputDemo'
import ChatOptionsDemo from './pages/ChatOptionsDemo'
import FailRetryDemo from './pages/FailRetryDemo'

const { Header, Content } = Layout

export default function App() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center' }}>
        <Link to="/">
          <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
            Spring AI 学习演示
          </Typography.Title>
        </Link>
      </Header>
      <Content style={{ maxWidth: 1100, width: '100%', margin: '24px auto', padding: '0 16px' }}>
        <Routes>
          <Route path="/" element={<DemoList />} />
          <Route path="/demo/call-vs-stream" element={<CallVsStream />} />
          <Route path="/demo/prompt-template" element={<PromptTemplateDemo />} />
          <Route path="/demo/json-template" element={<JsonTemplateDemo />} />
          <Route path="/demo/structured-output" element={<StructuredOutputDemo />} />
          <Route path="/demo/chat-options" element={<ChatOptionsDemo />} />
          <Route path="/demo/fail-retry" element={<FailRetryDemo />} />
        </Routes>
      </Content>
    </Layout>
  )
}
