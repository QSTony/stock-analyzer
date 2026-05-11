export interface IndexData {
  code: string
  name: string
  price: number
  change: number
  changePercent: number
  volume: number
  amount: number
  high: number
  low: number
  open: number
  preClose: number
}

export interface StockDetail {
  code: string
  name: string
  price: number
  change: number
  changePercent: number
  volume: number
  amount: number
  high: number
  low: number
  open: number
  preClose: number
  turnover: number
  pe: number
  pb: number
  totalMarketCap: number
  floatMarketCap: number
  sector: string
  listDate: string
}

export interface KlineData {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
  amount: number
  ma5?: number
  ma10?: number
  ma20?: number
  ma60?: number
}

export interface SectorData {
  code: string
  name: string
  changePercent: number
  stockCount: number
  leaderStock: string
  leaderName: string
  leaderChange: number
}

export interface NewsItem {
  id?: number
  title: string
  summary: string
  source: string
  publishTime: string
  url: string
  stockCode?: string
}
