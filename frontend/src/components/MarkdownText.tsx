import { XMarkdown } from '@ant-design/x-markdown'

interface Props {
  content: string
  streaming?: boolean
}

export default function MarkdownText({ content, streaming = false }: Props) {
  return (
    <div style={{ minHeight: 200 }}>
      <XMarkdown content={content} streaming={streaming} />
    </div>
  )
}
