import type { KlineData } from '@/types/market'

export interface TechnicalIndicators {
  // 均线系统
  ma5: number | null
  ma10: number | null
  ma20: number | null
  ma60: number | null

  // MACD 指标
  macd: number | null
  macdSignal: number | null
  macdHist: number | null
  macdSignalType: 'golden_cross' | 'death_cross' | 'neutral'

  // KDJ 指标
  kdjK: number | null
  kdjD: number | null
  kdjJ: number | null
  kdjPosition: 'overbought' | 'oversold' | 'neutral'

  // RSI 指标
  rsi6: number | null
  rsi12: number | null
  rsi24: number | null
  rsiPosition: 'overbought' | 'oversold' | 'neutral'

  // BOLL 布林带
  bollUpper: number | null
  bollMid: number | null
  bollLower: number | null
  bollPosition: 'above_upper' | 'below_lower' | 'in_band'
}

/**
 * 计算简单移动平均线 (SMA)
 */
function calculateSMA(data: number[], period: number): number[] {
  const sma: number[] = []
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0
    for (let j = 0; j < period; j++) {
      sum += data[i - j]
    }
    sma.push(sum / period)
  }
  return sma
}

/**
 * 计算指数移动平均线 (EMA)
 */
function calculateEMA(data: number[], period: number): number[] {
  const ema: number[] = []
  const multiplier = 2 / (period + 1)

  ema[0] = data[0]
  for (let i = 1; i < data.length; i++) {
    ema[i] = (data[i] - ema[i - 1]) * multiplier + ema[i - 1]
  }
  return ema
}

/**
 * 计算 RSI (相对强弱指标)
 */
function calculateRSI(closes: number[], period = 14): number[] {
  const rsi: number[] = []
  const gains: number[] = []
  const losses: number[] = []

  for (let i = 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1]
    gains.push(change > 0 ? change : 0)
    losses.push(change < 0 ? Math.abs(change) : 0)
  }

  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period

  rsi.push(avgLoss === 0 ? 100 : 100 - (100 / (1 + avgGain / avgLoss)))

  for (let i = period; i < gains.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period
    rsi.push(avgLoss === 0 ? 100 : 100 - (100 / (1 + avgGain / avgLoss)))
  }

  return rsi
}

/**
 * 计算 KDJ 随机指标
 */
function calculateKDJ(
  highs: number[],
  lows: number[],
  closes: number[],
  period = 9,
  kPeriod = 3,
  dPeriod = 3
): { k: number[]; d: number[]; j: number[] } {
  const kValues: number[] = []
  const dValues: number[] = []
  const jValues: number[] = []

  let prevK = 50
  let prevD = 50

  for (let i = period - 1; i < closes.length; i++) {
    let highestHigh = -Infinity
    let lowestLow = Infinity

    for (let j = 0; j < period; j++) {
      highestHigh = Math.max(highestHigh, highs[i - j])
      lowestLow = Math.min(lowestLow, lows[i - j])
    }

    const rsv = ((closes[i] - lowestLow) / (highestHigh - lowestLow)) * 100
    if (!isFinite(rsv) || isNaN(rsv)) {
      continue
    }

    const currentK = (2 / (kPeriod + 1)) * rsv + (kPeriod - 1) / (kPeriod + 1) * prevK
    const currentD = (2 / (dPeriod + 1)) * currentK + (dPeriod - 1) / (dPeriod + 1) * prevD
    const currentJ = 3 * currentK - 2 * currentD

    kValues.push(currentK)
    dValues.push(currentD)
    jValues.push(currentJ)

    prevK = currentK
    prevD = currentD
  }

  return { k: kValues, d: dValues, j: jValues }
}

/**
 * 计算 MACD 指标
 */
function calculateMACD(
  closes: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): { macd: number[]; signal: number[]; hist: number[] } {
  const emaFast = calculateEMA(closes, fastPeriod)
  const emaSlow = calculateEMA(closes, slowPeriod)

  const difLine: number[] = []
  for (let i = slowPeriod - 1; i < closes.length; i++) {
    difLine.push(emaFast[i] - emaSlow[i])
  }

  const deaLine = calculateEMA(difLine, signalPeriod)
  const macdLine: number[] = []
  const histogram: number[] = []

  for (let i = 0; i < deaLine.length; i++) {
    if (difLine[i + signalPeriod - 1] !== undefined) {
      const macdValue = (difLine[i + signalPeriod - 1] - deaLine[i]) * 2
      macdLine.push(macdValue)
      histogram.push(macdValue)
    }
  }

  return { macd: macdLine, signal: deaLine, hist: histogram }
}

/**
 * 计算布林带 (BOLL)
 */
function calculateBOLL(closes: number[], period = 20, stdDevMultiplier = 2): {
  upper: number[]
  mid: number[]
  lower: number[]
} {
  const upper: number[] = []
  const mid: number[] = []
  const lower: number[] = []

  for (let i = period - 1; i < closes.length; i++) {
    let sum = 0
    for (let j = 0; j < period; j++) {
      sum += closes[i - j]
    }
    const sma = sum / period
    mid.push(sma)

    let varianceSum = 0
    for (let j = 0; j < period; j++) {
      varianceSum += Math.pow(closes[i - j] - sma, 2)
    }
    const stdDev = Math.sqrt(varianceSum / period)

    upper.push(sma + stdDevMultiplier * stdDev)
    lower.push(sma - stdDevMultiplier * stdDev)
  }

  return { upper, mid, lower }
}

/**
 * 主函数：计算所有技术指标
 */
export function calculateTechnicalIndicators(klineData: KlineData[]): TechnicalIndicators {
  if (!klineData || klineData.length < 60) {
    return {
      ma5: null, ma10: null, ma20: null, ma60: null,
      macd: null, macdSignal: null, macdHist: null, macdSignalType: 'neutral',
      kdjK: null, kdjD: null, kdjJ: null, kdjPosition: 'neutral',
      rsi6: null, rsi12: null, rsi24: null, rsiPosition: 'neutral',
      bollUpper: null, bollMid: null, bollLower: null, bollPosition: 'in_band',
    }
  }

  const closes = klineData.map(d => d.close)
  const highs = klineData.map(d => d.high)
  const lows = klineData.map(d => d.low)

  // 计算均线
  const ma5Arr = calculateSMA(closes, 5)
  const ma10Arr = calculateSMA(closes, 10)
  const ma20Arr = calculateSMA(closes, 20)
  const ma60Arr = calculateSMA(closes, 60)

  // 计算 MACD
  const { macd: macdArr, signal: signalArr, hist: histArr } = calculateMACD(closes)

  // 计算 KDJ
  const { k: kArr, d: dArr, j: jArr } = calculateKDJ(highs, lows, closes)

  // 计算 RSI
  const rsi6Arr = calculateRSI(closes, 6)
  const rsi12Arr = calculateRSI(closes, 12)
  const rsi24Arr = calculateRSI(closes, 24)

  // 计算布林带
  const { upper: bollUpperArr, mid: bollMidArr, lower: bollLowerArr } = calculateBOLL(closes)

  // 获取最新值
  const latest: TechnicalIndicators = {
    ma5: ma5Arr[ma5Arr.length - 1] ?? null,
    ma10: ma10Arr[ma10Arr.length - 1] ?? null,
    ma20: ma20Arr[ma20Arr.length - 1] ?? null,
    ma60: ma60Arr[ma60Arr.length - 1] ?? null,

    macd: macdArr[macdArr.length - 1] ?? null,
    macdSignal: signalArr[signalArr.length - 1] ?? null,
    macdHist: histArr[histArr.length - 1] ?? null,
    macdSignalType: 'neutral',

    kdjK: kArr[kArr.length - 1] ?? null,
    kdjD: dArr[dArr.length - 1] ?? null,
    kdjJ: jArr[jArr.length - 1] ?? null,
    kdjPosition: 'neutral',

    rsi6: rsi6Arr[rsi6Arr.length - 1] ?? null,
    rsi12: rsi12Arr[rsi12Arr.length - 1] ?? null,
    rsi24: rsi24Arr[rsi24Arr.length - 1] ?? null,
    rsiPosition: 'neutral',

    bollUpper: bollUpperArr[bollUpperArr.length - 1] ?? null,
    bollMid: bollMidArr[bollMidArr.length - 1] ?? null,
    bollLower: bollLowerArr[bollLowerArr.length - 1] ?? null,
    bollPosition: 'in_band',
  }

  // 判断信号类型
  if (latest.macd && latest.macdSignal && latest.macdHist) {
    if (latest.macdHist > 0 && histArr.length >= 2 && histArr[histArr.length - 2] <= 0) {
      latest.macdSignalType = 'golden_cross'
    } else if (latest.macdHist < 0 && histArr.length >= 2 && histArr[histArr.length - 2] >= 0) {
      latest.macdSignalType = 'death_cross'
    } else {
      latest.macdSignalType = 'neutral'
    }
  }

  // KDJ 位置判断
  if (latest.kdjK) {
    if (latest.kdjK > 80) latest.kdjPosition = 'overbought'
    else if (latest.kdjK < 20) latest.kdjPosition = 'oversold'
    else latest.kdjPosition = 'neutral'
  }

  // RSI 位置判断
  if (latest.rsi6) {
    if (latest.rsi6 > 70) latest.rsiPosition = 'overbought'
    else if (latest.rsi6 < 30) latest.rsiPosition = 'oversold'
    else latest.rsiPosition = 'neutral'
  }

  // BOLL 位置判断
  if (latest.bollUpper && latest.bollMid && latest.bollLower && klineData[klineData.length - 1]) {
    const currentPrice = klineData[klineData.length - 1].close
    if (currentPrice > latest.bollUpper) latest.bollPosition = 'above_upper'
    else if (currentPrice < latest.bollLower) latest.bollPosition = 'below_lower'
    else latest.bollPosition = 'in_band'
  }

  return latest
}
