import type { KlineData } from '@/types/market'
import { calculateTechnicalIndicators, type TechnicalIndicators } from './technical-indicators'
import { analyzeFundamental, type FundamentalAnalysis } from './fundamental-analysis'
import type { FundamentalData } from './fundamental-analysis'

export interface AnalysisReport {
  stockCode: string
  stockName: string
  
  // 综合评分 (1-10)
  overallScore: number
  rating: string              // '强烈推荐' | '推荐' | '中性' | '谨慎' | '回避'
  ratingColor: string         // Tailwind 颜色类名
  confidence: number          // 置信度 0-100

  // 三大维度评分
  fundamental: FundamentalAnalysis & { weight: number }
  technical: TechnicalAnalysis & { weight: number }
  capital: CapitalAnalysis & { weight: number }

  risks: string[]

  // 投资建议
  suggestion: string
  targetPrice?: number
  stopLossPrice?: number

  // 关键指标摘要
  keyMetrics: {
    pe: number | null
    pb: number | null
    roe: number | null
    maTrend: string
    macdSignal: string
    rsiValue: number | null
  }

  // 时间戳
  reportTime: string
}

export interface TechnicalAnalysis {
  score: number               // 0-100
  trend: '强势' | '震荡偏强' | '震荡偏弱' | '弱势' | '超跌反弹'
  
  // 均线系统评估
  maTrend: string             // '多头排列' | '空头排列' | '纠缠'
  maScore: number

  // MACD 信号
  macdSignal: string          // '金叉' | '死叉' | '零轴上方' | '零轴下方'
  macdScore: number

  // KDJ 状态
  kdjPosition: string        // '超买' | '超卖' | '正常'
  kdjScore: number

  // RSI 状态
  rsiPosition: string         // '超买区' | '超卖区' | '正常区'
  rsiScore: number

  // BOLL 位置
  bollPosition: string        // '上轨上方' | '下轨下方' | '通道内'
  bollScore: number

  // 技术形态识别
  patterns: string[]          // 检测到的技术形态
}

export interface CapitalAnalysis {
  score: number               // 0-100
  mainForceInflow: number     // 主力净流入(万元) - 模拟数据
  northBoundChange: number    // 北向资金变动 - 模拟数据
  marginTrade: number         // 融资余额变动 - 模拟数据
  capitalTrend: '流入' | '微幅流入' | '流出' | '微幅流出' | '平衡'
}

/**
 * 分析均线趋势
 */
function analyzeMATrend(indicators: TechnicalIndicators): { trend: string; score: number } {
  const { ma5, ma10, ma20, ma60 } = indicators

  if (!ma5 || !ma10 || !ma20 || !ma60) {
    return { trend: '数据不足', score: 50 }
  }

  if (ma5 > ma10 && ma10 > ma20 && ma20 > ma60) {
    return { trend: '多头排列', score: 95 }
  }
  if (ma5 < ma10 && ma10 < ma20 && ma20 < ma60) {
    return { trend: '空头排列', score: 15 }
  }
  if (ma5 > ma10 && ma10 > ma20 && ma20 < ma60) {
    return { trend: '短期多头', score: 75 }
  }
  if (ma5 < ma10 && ma10 < ma20 && ma20 > ma60) {
    return { trend: '短期调整', score: 35 }
  }

  return { trend: '均线纠缠', score: 55 }
}

/**
 * 分析 MACD 信号
 */
function analyzeMACDSignal(indicators: TechnicalIndicators): { signal: string; score: number } {
  const { macd, macdHist, macdSignalType } = indicators

  if (!macd || !macdHist) {
    return { signal: '数据不足', score: 50 }
  }

  if (macdSignalType === 'golden_cross') {
    return { signal: '金叉', score: 90 }
  }
  if (macdSignalType === 'death_cross') {
    return { signal: '死叉', score: 15 }
  }
  if (macd > 0 && macdHist > 0) {
    return { signal: '零轴上方多头', score: 80 }
  }
  if (macd < 0 && macdHist < 0) {
    return { signal: '零轴下方空头', score: 25 }
  }
  if (macd > 0 && macdHist < 0) {
    return { signal: '零轴上方回调', score: 65 }
  }
  if (macd < 0 && macdHist > 0) {
    return { signal: '零轴下方反弹', score: 45 }
  }

  return { signal: '中性', score: 55 }
}

/**
 * 分析技术面综合得分
 */
function calculateTechnicalScore(
  indicators: TechnicalIndicators,
  klineData: KlineData[]
): TechnicalAnalysis {
  // 均线趋势分析
  const { trend: maTrend, score: maScore } = analyzeMATrend(indicators)

  // MACD 信号分析
  const { signal: macdSignal, score: macdScore } = analyzeMACDSignal(indicators)

  // KDJ 位置评分
  let kdjScore = 50
  let kdjPosition = '正常'
  if (indicators.kdjK !== null) {
    if (indicators.kdjK > 80) {
      kdjPosition = '超买'
      kdjScore = 30
    } else if (indicators.kdjK < 20) {
      kdjPosition = '超卖'
      kdjScore = 85
    } else if (indicators.kdjK >= 50) {
      kdjPosition = '偏强'
      kdjScore = 70
    } else {
      kdjPosition = '偏弱'
      kdjScore = 45
    }
  }

  // RSI 位置评分
  let rsiScore = 50
  let rsiPosition = '正常区'
  if (indicators.rsi6 !== null) {
    if (indicators.rsi6 > 70) {
      rsiPosition = '超买区'
      rsiScore = 30
    } else if (indicators.rsi6 < 30) {
      rsiPosition = '超卖区'
      rsiScore = 85
    } else if (indicators.rsi6 >= 50) {
      rsiPosition = '偏强区'
      rsiScore = 70
    } else {
      rsiPosition = '偏弱区'
      rsiScore = 45
    }
  }

  // BOLL 位置评分
  let bollScore = 50
  let bollPosition = '通道内'
  if (indicators.bollUpper && indicators.bollLower) {
    switch (indicators.bollPosition) {
      case 'above_upper':
        bollPosition = '上轨上方'
        bollScore = 35
        break
      case 'below_lower':
        bollPosition = '下轨下方'
        bollScore = 80
        break
      default:
        bollPosition = '通道内'
        bollScore = 60
    }
  }

  // 计算综合技术得分（加权）
  const overallScore = Math.round(
    maScore * 0.3 +
    macdScore * 0.3 +
    kdjScore * 0.2 +
    rsiScore * 0.1 +
    bollScore * 0.1
  )

  // 判断整体趋势
  let trend: '强势' | '震荡偏强' | '震荡偏弱' | '弱势' | '超跌反弹'
  if (overallScore >= 70) trend = '强势'
  else if (overallScore >= 55) trend = '震荡偏强'
  else if (overallScore >= 40) trend = '震荡偏弱'
  else if (overallScore >= 28) trend = '弱势'
  else trend = '超跌反弹'

  // 技术形态检测（简化版）
  const patterns: string[] = []
  if (maTrend === '多头排列') patterns.push('均线多头排列')
  if (macdSignal === '金叉') patterns.push('MACD金叉')
  if (kdjPosition === '超卖') patterns.push('KDJ超卖')
  if (rsiPosition === '超卖区') patterns.push('RSI超卖')
  if (bollPosition === '下轨下方') patterns.push('跌破布林带下轨')

  return {
    score: overallScore,
    trend,
    maTrend,
    maScore,
    macdSignal,
    macdScore,
    kdjPosition,
    kdjScore,
    rsiPosition,
    rsiScore,
    bollPosition,
    bollScore,
    patterns,
  }
}

/**
 * 生成模拟的资金面数据
 */
function generateCapitalAnalysis(stockCode: string): CapitalAnalysis {
  // 使用股票代码生成伪随机但一致的数据
  const hash = stockCode.split('').reduce((a, b) => a + b.charCodeAt(0), 0)
  
  const mainForceInflow = Math.round((Math.sin(hash) * 50000 + 20000) / 100) * 100
  const northBoundChange = Math.round((Math.cos(hash) * 30000 + 10000) / 100) * 100
  const marginTrade = Math.round((Math.sin(hash + 1) * 8000 + 3000) / 100) * 100

  let capitalTrend: '流入' | '微幅流入' | '流出' | '微幅流出' | '平衡' = '平衡'
  let score = 50

  if (mainForceInflow > 50000) {
    capitalTrend = '流入'
    score = 85
  } else if (mainForceInflow > 20000) {
    capitalTrend = '微幅流入'
    score = 70
  } else if (mainForceInflow < -50000) {
    capitalTrend = '流出'
    score = 20
  } else if (mainForceInflow < -20000) {
    capitalTrend = '微幅流出'
    score = 35
  }

  return {
    score,
    mainForceInflow,
    northBoundChange,
    marginTrade,
    capitalTrend,
  }
}

/**
 * 将 0-100 分转换为 1-10 分评级
 */
function convertToRating(score: number): { rating: string; color: string; stars: number } {
  const scaledScore = Math.max(1, Math.min(10, Math.ceil(score / 10)))

  let rating: string
  let color: string

  if (scaledScore >= 9) {
    rating = '强烈推荐'
    color = 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
  } else if (scaledScore >= 7) {
    rating = '推荐'
    color = 'text-blue-500 bg-blue-500/10 border-blue-500/20'
  } else if (scaledScore >= 5) {
    rating = '中性'
    color = 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20'
  } else if (scaledScore >= 3) {
    rating = '谨慎'
    color = 'text-orange-500 bg-orange-500/10 border-orange-500/20'
  } else {
    rating = '回避'
    color = 'text-red-500 bg-red-500/10 border-red-500/20'
  }

  return { rating, color, stars: scaledScore }
}

/**
 * 主函数：生成完整的分析报告
 */
export function generateAnalysisReport(
  stockCode: string,
  stockName: string,
  klineData: KlineData[],
  fundamentalData?: Partial<FundamentalData>
): AnalysisReport {
  const technicalIndicators = calculateTechnicalIndicators(klineData)
  const technical = calculateTechnicalScore(technicalIndicators, klineData)
  ;(technical as any).weight = 0.35

  const defaultFundamental: FundamentalData = {
    revenue: fundamentalData?.revenue ?? 150,
    netProfit: fundamentalData?.netProfit ?? 25,
    roe: fundamentalData?.roe ?? 16,
    pe: fundamentalData?.pe ?? 22,
    pb: fundamentalData?.pb ?? 3.5,
    grossMargin: fundamentalData?.grossMargin ?? 42,
    netMargin: fundamentalData?.netMargin ?? 18,
    debtRatio: fundamentalData?.debtRatio ?? 45,
    revenueGrowth: fundamentalData?.revenueGrowth ?? 18,
    profitGrowth: fundamentalData?.profitGrowth ?? 22,
    marketCap: fundamentalData?.marketCap ?? 2500,
    totalShares: fundamentalData?.totalShares ?? 15,
  }

  const fundamental = analyzeFundamental(defaultFundamental)
  ;(fundamental as any).weight = 0.40

  const capital = generateCapitalAnalysis(stockCode)
  ;(capital as any).weight = 0.25

  const overallScoreRaw =
    fundamental.score * 0.40 +
    technical.score * 0.35 +
    capital.score * 0.25

  const { rating, color: ratingColor, stars } = convertToRating(overallScoreRaw)

  const dataCompleteness = Math.min(klineData.length / 120, 1) * 40 + 60
  const confidence = Math.round(dataCompleteness)

  let suggestion = ''
  if (rating === '强烈推荐') {
    suggestion = `${stockName}基本面${fundamental.healthRating}，技术面呈现${technical.trend}格局。建议积极关注，逢低布局。`
  } else if (rating === '推荐') {
    suggestion = `${stockName}整体表现良好，${fundamental.summary}。可考虑分批建仓。`
  } else if (rating === '中性') {
    suggestion = `${stockName}当前处于观望区间，建议等待更明确的信号后再做决策。`
  } else if (rating === '谨慎') {
    suggestion = `${stockName}存在一定风险因素，建议谨慎操作或等待更好的入场时机。`
  } else {
    suggestion = `⚠️ ${stockName}多项指标显示风险较高，建议暂时回避或大幅减仓。`
  }

  const keyMetrics = {
    pe: defaultFundamental.pe,
    pb: defaultFundamental.pb,
    roe: defaultFundamental.roe,
    maTrend: technical.maTrend,
    macdSignal: technical.macdSignal,
    rsiValue: technicalIndicators.rsi6,
  }

  const risks = [...fundamental.risks]
  if (technical.score < 30) risks.push('技术面弱势，短期趋势不佳')
  if (capital.capitalTrend === '流出') risks.push('主力资金持续流出')

  return {
    stockCode,
    stockName,
    overallScore: stars,
    rating,
    ratingColor: ratingColor.replace('bg-', '').split('-')[0] + '-500',
    confidence,

    fundamental: fundamental as any,
    technical: technical as any,
    capital: capital as any,

    risks,

    suggestion,
    
    keyMetrics,

    reportTime: new Date().toLocaleString('zh-CN'),
  }
}
