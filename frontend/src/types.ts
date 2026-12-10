// 与后端 ChatClientEntityController.AttractionCard 字段保持一致
export interface AttractionCard {
  name: string
  city: string
  summary: string
  tags: string[]
  score: number
}
