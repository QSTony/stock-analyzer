export interface FundamentalData {
  // 财务指标
  revenue: number           // 营收(亿元)
  netProfit: number         // 净利润(亿元)
  roe: number               // ROE (%)
  pe: number                // 市盈率
  pb: number                // 市净率
  grossMargin: number       // 毛利率(%)
  netMargin: number         // 净利率(%)
  debtRatio: number         // 资产负债率(%)
  revenueGrowth: number     // 营收增长率(%)
  profitGrowth: number      // 净利润增长率(%)

  // 估值数据
  marketCap: number         // 总市值(亿元)
  totalShares: number       // 总股本(亿股)
}

export interface FundamentalAnalysis {
  // 综合评分 (0-100)
  score: number

  // 盈利能力评分
  profitabilityScore: number  // 0-100
  roeRating: string          // '优秀' | '良好' | '一般' | '较差'
  marginTrend: string        // '改善' | '稳定' | '恶化'

  // 偿债能力评分
  solvencyScore: number      // 0-100
  debtLevel: string          // '低' | '适中' | '高' | '危险'

  // 成长能力评分
  growthScore: number        // 0-100
  growthRating: string       | null

  // 估值水平评估
  valuationScore: number     // 0-100
  peLevel: string            // '低估' | '合理' | '高估'
  pbLevel: string            // '低估' | '合理' | '高估'

  // 财务健康度总评
  healthRating: string       // '优秀' | '良好' | '一般' | '较差'
  healthColor: string        // Tailwind 颜色类名

  // 详细分析文本
  summary: string
  strengths: string[]
  weaknesses: string[]
  risks: string[]

  // 行业对比（模拟）
  industryAverage: {
    roe: number
    pe: number
    pb: number
    revenueGrowth: number
    profitGrowth: number
  }

  details: {
    pe: number
    pb: number
    roe: number
    grossMargin: number
    netMargin: number
    debtRatio: number
    revenueGrowth: number
    profitGrowth: number
  }
}

/**
 * 评估 ROE 水平
 */
function evaluateROE(roe: number): { score: number; rating: string } {
  if (roe >= 20) return { score: 100, rating: '优秀' }
  if (roe >= 15) return { score: 85, rating: '良好' }
  if (roe >= 10) return { score: 70, rating: '一般' }
  if (roe >= 5) return { score: 50, rating: '较差' }
  return { score: 25, rating: '很差' }
}

/**
 * 评估负债率
 */
function evaluateDebtRatio(debtRatio: number): { score: number; level: string } {
  if (debtRatio <= 30) return { score: 100, level: '很低' }
  if (debtRatio <= 45) return { score: 85, level: '较低' }
  if (debtRatio <= 60) return { score: 70, level: '适中' }
  if (debtRatio <= 75) return { score: 50, level: '较高' }
  return { score: 20, level: '很高' }
}

/**
 * 评估成长性
 */
function evaluateGrowth(
  revenueGrowth: number,
  profitGrowth: number
): { score: number; rating: string } {
  const avgGrowth = (revenueGrowth + profitGrowth) / 2

  if (avgGrowth >= 30) return { score: 100, rating: '高速增长' }
  if (avgGrowth >= 20) return { score: 85, rating: '快速增长' }
  if (avgGrowth >= 10) return { score: 70, rating: '稳定增长' }
  if (avgGrowth >= 0) return { score: 50, rating: '低速增长' }
  if (avgGrowth >= -10) return { score: 30, rating: '轻微下滑' }
  return { score: 10, rating: '明显下滑' }
}

/**
 * 评估 PE 估值水平
 */
function evaluatePE(pe: number, industryAvgPE = 18): { score: number; level: string } {
  if (!pe || pe <= 0) return { score: 50, level: '未知' }

  const peRatio = pe / industryAvgPE

  if (peRatio <= 0.7) return { score: 95, level: '严重低估' }
  if (peRatio <= 0.9) return { score: 85, level: '低估' }
  if (peRatio <= 1.2) return { score: 70, level: '合理' }
  if (peRatio <= 1.5) return { score: 50, level: '偏高' }
  return { score: 25, level: '高估' }
}

/**
 * 评估 PB 估值水平
 */
function evaluatePB(pb: number, industryAvgPB = 2.5): { score: number; level: string } {
  if (!pb || pb <= 0) return { score: 50, level: '未知' }

  const pbRatio = pb / industryAvgPB

  if (pbRatio <= 0.7) return { score: 95, level: '严重低估' }
  if (pbRatio <= 0.9) return { score: 85, level: '低估' }
  if (pbRatio <= 1.2) return { score: 70, level: '合理' }
  if (pbRatio <= 1.5) return { score: 50, level: '偏高' }
  return { score: 25, level: '高估' }
}

/**
 * 主函数：执行基本面分析
 */
export function analyzeFundamental(data: FundamentalData): FundamentalAnalysis {
  // 1. 盈利能力分析
  const { score: roeScore, rating: roeRating } = evaluateROE(data.roe)
  
  let marginTrend = '稳定'
  if (data.grossMargin > 40 && data.netMargin > 15) marginTrend = '优秀'
  else if (data.grossMargin > 30 && data.netMargin > 10) marginTrend = '良好'
  else if (data.grossMargin < 20 || data.netMargin < 5) marginTrend = '偏低'

  const profitabilityScore = Math.round(
    roeScore * 0.4 +
    Math.min(data.grossMargin / 50 * 100, 100) * 0.3 +
    Math.min(data.netMargin / 30 * 100, 100) * 0.3
  )

  // 2. 偿债能力分析
  const { score: solvencyScore, level: debtLevel } = evaluateDebtRatio(data.debtRatio)

  // 3. 成长能力分析
  const { score: growthScore, rating: growthRating } = evaluateGrowth(
    data.revenueGrowth,
    data.profitGrowth
  )

  // 4. 估值分析
  const { score: peScore, level: peLevel } = evaluatePE(data.pe)
  const { score: pbScore, level: pbLevel } = evaluatePB(data.pb)
  const valuationScore = Math.round((peScore + pbScore) / 2)

  // 5. 计算综合得分
  const overallScore = Math.round(
    profitabilityScore * 0.35 +
    solvencyScore * 0.20 +
    growthScore * 0.25 +
    valuationScore * 0.20
  )

  // 6. 确定评级
  let healthRating: string
  let healthColor: string
  
  if (overallScore >= 85) {
    healthRating = '优秀'
    healthColor = 'text-emerald-500 bg-emerald-500/10'
  } else if (overallScore >= 70) {
    healthRating = '良好'
    healthColor = 'text-blue-500 bg-blue-500/10'
  } else if (overallScore >= 55) {
    healthRating = '一般'
    healthColor = 'text-yellow-500 bg-yellow-500/10'
  } else if (overallScore >= 40) {
    healthRating = '较差'
    healthColor = 'text-orange-500 bg-orange-500/10'
  } else {
    healthRating = '很差'
    healthColor = 'text-red-500 bg-red-500/10'
  }

  // 7. 生成优势/劣势/风险列表
  const strengths: string[] = []
  const weaknesses: string[] = []
  const risks: string[] = []

  if (data.roe >= 15) strengths.push(`ROE 达到 ${data.roe}%，盈利能力强`)
  if (data.grossMargin > 30) strengths.push(`毛利率 ${data.grossMargin}%，产品竞争力强`)
  if (data.revenueGrowth > 20) strengths.push(`营收增长率 ${data.revenueGrowth}%，成长性好`)
  if (data.profitGrowth > 25) strengths.push(`净利润增长率 ${data.profitGrowth}%，盈利质量高`)
  if (data.debtRatio < 45) strengths.push(`资产负债率仅 ${data.debtRatio}%，财务稳健`)

  if (data.roe < 8) weaknesses.push(`ROE 仅 ${data.roe}%，盈利能力偏弱`)
  if (data.grossMargin < 20) weaknesses.push(`毛利率偏低 (${data.grossMargin}%)，成本控制待改善`)
  if (data.pe > 50) weaknesses.push(`PE 偏高 (${data.pe})，估值较贵`)
  if (data.pb > 5) weaknesses.push(`PB 偏高 (${data.pb})，市净率过高`)
  if (data.revenueGrowth < 5) weaknesses.push(`营收增长缓慢 (${data.revenueGrowth}%)`)

  if (data.debtRatio > 70) risks.push(`高负债风险：资产负债率达 ${data.debtRatio}%`)
  if (data.profitGrowth < -10) risks.push(`业绩下滑风险：净利润负增长 ${data.profitGrowth}%`)
  if (data.pe > 80) risks.push(`高估值风险：市盈率过高`)
  if (data.revenueGrowth < 0 && data.profitGrowth < 0) risks.push('经营恶化风险：营收和利润双双下滑')

  // 8. 生成总结摘要
  let summary = ''
  if (healthRating === '优秀') {
    summary = `${data.roe}% 的优秀 ROE 配合 ${growthRating} 的成长性，公司基本面表现优异`
  } else if (healthRating === '良好') {
    summary = `整体基本面${healthRating}，主要亮点在于${strengths[0] || '财务状况稳定'}`
  } else if (healthRating === '一般') {
    summary = `基本面表现${healthRating}，需关注${weaknesses[0] || '盈利能力'}等指标`
  } else {
    summary = `基本面存在明显问题，建议谨慎投资并深入调研`
  }

  return {
    score: overallScore,

    profitabilityScore,
    roeRating,
    marginTrend,

    solvencyScore,
    debtLevel,

    growthScore,
    growthRating,

    valuationScore,
    peLevel,
    pbLevel,

    healthRating,
    healthColor,

    summary,
    strengths,
    weaknesses,
    risks,

    industryAverage: {
      roe: 12,
      pe: 18,
      pb: 2.5,
      revenueGrowth: 12,
      profitGrowth: 15,
    },

    details: {
      pe: data.pe,
      pb: data.pb,
      roe: data.roe,
      grossMargin: data.grossMargin,
      netMargin: data.netMargin,
      debtRatio: data.debtRatio,
      revenueGrowth: data.revenueGrowth,
      profitGrowth: data.profitGrowth,
    },
  }
}
