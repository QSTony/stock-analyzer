export interface Position {
  code: string
  name: string
  shares: number
  avgCost: number
  currentPrice: number
  marketValue: number
  profit: number
  profitPercent: number
  todayProfit: number
  todayProfitPercent: number
  weight: number
}

export interface Transaction {
  id: string
  code: string
  name: string
  type: 'buy' | 'sell'
  price: number
  shares: number
  amount: number
  fee: number
  time: string
  analysisScore?: number
  analysisRating?: string
  analysisSource?: 'screener' | 'analysis' | 'manual'
}

export interface DailySnapshot {
  date: string
  totalAssets: number
  cash: number
  marketValue: number
  dailyReturn: number
  cumulativeReturn: number
}

export interface AnalysisPrediction {
  id: string
  code: string
  name: string
  score: number
  rating: string
  priceAtPrediction: number
  predictionDate: string
  predictionDays: number
  currentPrice: number
  priceChange: number
  priceChangePercent: number
  isCorrect: boolean
  resolved: boolean
  source: 'screener' | 'analysis'
}

export interface Portfolio {
  cash: number
  initialCapital: number
  positions: Position[]
  transactions: Transaction[]
  dailySnapshots: DailySnapshot[]
  predictions: AnalysisPrediction[]
  createdAt: string
  updatedAt: string
}

export interface PortfolioStats {
  totalAssets: number
  totalProfit: number
  totalProfitPercent: number
  todayProfit: number
  todayProfitPercent: number
  marketValue: number
  cash: number
  positionCount: number
  winRate: number
  avgHoldingDays: number
  maxDrawdown: number
  annualizedReturn: number
  analysisAccuracy: number
  totalTrades: number
  profitableTrades: number
}

const STORAGE_KEY = 'stock_sim_portfolio'
const INITIAL_CAPITAL = 1000000
const FEE_RATE = 0.0003
const MIN_FEE = 5
const STAMP_TAX_RATE = 0.001

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function loadPortfolio(): Portfolio {
  if (typeof window === 'undefined') {
    return createDefaultPortfolio()
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  } catch {}
  return createDefaultPortfolio()
}

function savePortfolio(portfolio: Portfolio): void {
  if (typeof window === 'undefined') return
  try {
    portfolio.updatedAt = new Date().toISOString()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio))
  } catch {}
}

function createDefaultPortfolio(): Portfolio {
  return {
    cash: INITIAL_CAPITAL,
    initialCapital: INITIAL_CAPITAL,
    positions: [],
    transactions: [],
    dailySnapshots: [],
    predictions: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

function calculateFee(amount: number, isSell: boolean): number {
  const commission = Math.max(amount * FEE_RATE, MIN_FEE)
  const stampTax = isSell ? amount * STAMP_TAX_RATE : 0
  return Math.round((commission + stampTax) * 100) / 100
}

export function getPortfolio(): Portfolio {
  return loadPortfolio()
}

export function resetPortfolio(): Portfolio {
  const portfolio = createDefaultPortfolio()
  savePortfolio(portfolio)
  return portfolio
}

export function buyStock(
  code: string,
  name: string,
  price: number,
  shares: number,
  options?: {
    analysisScore?: number
    analysisRating?: string
    source?: 'screener' | 'analysis' | 'manual'
  }
): { success: boolean; message: string; portfolio?: Portfolio } {
  const portfolio = loadPortfolio()

  if (shares <= 0 || shares % 100 !== 0) {
    return { success: false, message: '买入数量必须为100的整数倍' }
  }

  const amount = price * shares
  const fee = calculateFee(amount, false)
  const totalCost = amount + fee

  if (totalCost > portfolio.cash) {
    const maxShares = Math.floor((portfolio.cash - fee) / price / 100) * 100
    return {
      success: false,
      message: `资金不足，最多可买入 ${maxShares} 股`,
    }
  }

  const existing = portfolio.positions.find((p) => p.code === code)

  if (existing) {
    const totalShares = existing.shares + shares
    const totalCostBasis = existing.avgCost * existing.shares + amount
    existing.avgCost = Math.round((totalCostBasis / totalShares) * 1000) / 1000
    existing.shares = totalShares
  } else {
    portfolio.positions.push({
      code,
      name,
      shares,
      avgCost: price,
      currentPrice: price,
      marketValue: amount,
      profit: 0,
      profitPercent: 0,
      todayProfit: 0,
      todayProfitPercent: 0,
      weight: 0,
    })
  }

  portfolio.cash = Math.round((portfolio.cash - totalCost) * 100) / 100

  portfolio.transactions.unshift({
    id: generateId(),
    code,
    name,
    type: 'buy',
    price,
    shares,
    amount,
    fee,
    time: new Date().toISOString(),
    analysisScore: options?.analysisScore,
    analysisRating: options?.analysisRating,
    analysisSource: options?.source,
  })

  savePortfolio(portfolio)
  return { success: true, message: `成功买入 ${name} ${shares} 股`, portfolio }
}

export function sellStock(
  code: string,
  price: number,
  shares: number,
  options?: {
    analysisScore?: number
    analysisRating?: string
    source?: 'screener' | 'analysis' | 'manual'
  }
): { success: boolean; message: string; portfolio?: Portfolio } {
  const portfolio = loadPortfolio()
  const position = portfolio.positions.find((p) => p.code === code)

  if (!position) {
    return { success: false, message: '未持有该股票' }
  }

  if (shares <= 0 || shares % 100 !== 0) {
    return { success: false, message: '卖出数量必须为100的整数倍' }
  }

  if (shares > position.shares) {
    return { success: false, message: `最多可卖出 ${position.shares} 股` }
  }

  const amount = price * shares
  const fee = calculateFee(amount, true)
  const netAmount = amount - fee

  portfolio.cash = Math.round((portfolio.cash + netAmount) * 100) / 100

  position.shares -= shares
  if (position.shares === 0) {
    portfolio.positions = portfolio.positions.filter((p) => p.code !== code)
  }

  portfolio.transactions.unshift({
    id: generateId(),
    code,
    name: position.name,
    type: 'sell',
    price,
    shares,
    amount,
    fee,
    time: new Date().toISOString(),
    analysisScore: options?.analysisScore,
    analysisRating: options?.analysisRating,
    analysisSource: options?.source,
  })

  savePortfolio(portfolio)
  return { success: true, message: `成功卖出 ${position.name} ${shares} 股`, portfolio }
}

export function updatePrices(priceMap: Map<string, number>): Portfolio {
  const portfolio = loadPortfolio()

  for (const position of portfolio.positions) {
    const newPrice = priceMap.get(position.code)
    if (newPrice && newPrice > 0) {
      position.currentPrice = newPrice
      position.marketValue = Math.round(newPrice * position.shares * 100) / 100
      position.profit = Math.round((newPrice - position.avgCost) * position.shares * 100) / 100
      position.profitPercent =
        position.avgCost > 0
          ? Math.round(((newPrice - position.avgCost) / position.avgCost) * 10000) / 100
          : 0
    }
  }

  const totalMarketValue = portfolio.positions.reduce((sum, p) => sum + p.marketValue, 0)
  for (const position of portfolio.positions) {
    position.weight =
      totalMarketValue > 0
        ? Math.round((position.marketValue / totalMarketValue) * 10000) / 100
        : 0
  }

  savePortfolio(portfolio)
  return portfolio
}

export function saveDailySnapshot(): void {
  const portfolio = loadPortfolio()
  const today = new Date().toISOString().slice(0, 10)

  const existing = portfolio.dailySnapshots.findIndex((s) => s.date === today)
  const totalAssets = portfolio.cash + portfolio.positions.reduce((s, p) => s + p.marketValue, 0)
  const marketValue = portfolio.positions.reduce((s, p) => s + p.marketValue, 0)

  const prevSnapshot =
    portfolio.dailySnapshots.length > 0
      ? portfolio.dailySnapshots[portfolio.dailySnapshots.length - 1]
      : null

  const dailyReturn = prevSnapshot
    ? Math.round(((totalAssets - prevSnapshot.totalAssets) / prevSnapshot.totalAssets) * 10000) / 100
    : 0

  const cumulativeReturn =
    portfolio.initialCapital > 0
      ? Math.round(
          ((totalAssets - portfolio.initialCapital) / portfolio.initialCapital) * 10000
        ) / 100
      : 0

  const snapshot: DailySnapshot = {
    date: today,
    totalAssets: Math.round(totalAssets * 100) / 100,
    cash: portfolio.cash,
    marketValue: Math.round(marketValue * 100) / 100,
    dailyReturn,
    cumulativeReturn,
  }

  if (existing >= 0) {
    portfolio.dailySnapshots[existing] = snapshot
  } else {
    portfolio.dailySnapshots.push(snapshot)
  }

  if (portfolio.dailySnapshots.length > 365) {
    portfolio.dailySnapshots = portfolio.dailySnapshots.slice(-365)
  }

  savePortfolio(portfolio)
}

export function addPrediction(
  code: string,
  name: string,
  score: number,
  rating: string,
  currentPrice: number,
  source: 'screener' | 'analysis'
): Portfolio {
  const portfolio = loadPortfolio()

  portfolio.predictions.unshift({
    id: generateId(),
    code,
    name,
    score,
    rating,
    priceAtPrediction: currentPrice,
    predictionDate: new Date().toISOString(),
    predictionDays: rating === '强烈推荐' ? 30 : rating === '推荐' ? 20 : 10,
    currentPrice,
    priceChange: 0,
    priceChangePercent: 0,
    isCorrect: false,
    resolved: false,
    source,
  })

  if (portfolio.predictions.length > 200) {
    portfolio.predictions = portfolio.predictions.slice(0, 200)
  }

  savePortfolio(portfolio)
  return portfolio
}

export function updatePredictions(priceMap: Map<string, number>): Portfolio {
  const portfolio = loadPortfolio()

  for (const pred of portfolio.predictions) {
    if (pred.resolved) continue

    const currentPrice = priceMap.get(pred.code)
    if (!currentPrice || currentPrice <= 0) continue

    pred.currentPrice = currentPrice
    pred.priceChange = Math.round((currentPrice - pred.priceAtPrediction) * 100) / 100
    pred.priceChangePercent =
      pred.priceAtPrediction > 0
        ? Math.round(((currentPrice - pred.priceAtPrediction) / pred.priceAtPrediction) * 10000) / 100
        : 0

    const daysSincePrediction =
      (Date.now() - new Date(pred.predictionDate).getTime()) / (1000 * 60 * 60 * 24)

    if (daysSincePrediction >= pred.predictionDays) {
      pred.resolved = true
      if (pred.rating === '强烈推荐' || pred.rating === '推荐') {
        pred.isCorrect = pred.priceChangePercent > 0
      } else if (pred.rating === '中性') {
        pred.isCorrect = Math.abs(pred.priceChangePercent) < 5
      } else {
        pred.isCorrect = pred.priceChangePercent < 0
      }
    }
  }

  savePortfolio(portfolio)
  return portfolio
}

export function calculateStats(portfolio: Portfolio): PortfolioStats {
  const totalMarketValue = portfolio.positions.reduce((s, p) => s + p.marketValue, 0)
  const totalAssets = portfolio.cash + totalMarketValue
  const totalProfit = totalAssets - portfolio.initialCapital
  const totalProfitPercent =
    portfolio.initialCapital > 0
      ? Math.round((totalProfit / portfolio.initialCapital) * 10000) / 100
      : 0

  const sellTrades = portfolio.transactions.filter((t) => t.type === 'sell')
  const profitableTrades = sellTrades.filter((t) => {
    const buyTrades = portfolio.transactions.filter(
      (tr) => tr.code === t.code && tr.type === 'buy' && new Date(tr.time) <= new Date(t.time)
    )
    if (buyTrades.length === 0) return false
    const avgBuyPrice =
      buyTrades.reduce((s, b) => s + b.price * b.shares, 0) /
      buyTrades.reduce((s, b) => s + b.shares, 0)
    return t.price > avgBuyPrice
  }).length

  const winRate = sellTrades.length > 0 ? Math.round((profitableTrades / sellTrades.length) * 100) : 0

  let maxDrawdown = 0
  if (portfolio.dailySnapshots.length > 1) {
    let peak = portfolio.dailySnapshots[0].totalAssets
    for (const snap of portfolio.dailySnapshots) {
      if (snap.totalAssets > peak) peak = snap.totalAssets
      const drawdown = ((peak - snap.totalAssets) / peak) * 100
      if (drawdown > maxDrawdown) maxDrawdown = drawdown
    }
  }

  const daysSinceCreation = Math.max(
    1,
    (Date.now() - new Date(portfolio.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  )
  const annualizedReturn =
    totalProfitPercent !== 0
      ? Math.round((Math.pow(totalAssets / portfolio.initialCapital, 365 / daysSinceCreation) - 1) * 10000) / 100
      : 0

  const resolvedPredictions = portfolio.predictions.filter((p) => p.resolved)
  const correctPredictions = resolvedPredictions.filter((p) => p.isCorrect).length
  const analysisAccuracy =
    resolvedPredictions.length > 0
      ? Math.round((correctPredictions / resolvedPredictions.length) * 100)
      : 0

  const todayProfit = portfolio.dailySnapshots.length > 0
    ? portfolio.dailySnapshots[portfolio.dailySnapshots.length - 1].dailyReturn * totalAssets / 100
    : 0
  const todayProfitPercent = portfolio.dailySnapshots.length > 0
    ? portfolio.dailySnapshots[portfolio.dailySnapshots.length - 1].dailyReturn
    : 0

  return {
    totalAssets: Math.round(totalAssets * 100) / 100,
    totalProfit: Math.round(totalProfit * 100) / 100,
    totalProfitPercent,
    todayProfit: Math.round(todayProfit * 100) / 100,
    todayProfitPercent,
    marketValue: Math.round(totalMarketValue * 100) / 100,
    cash: Math.round(portfolio.cash * 100) / 100,
    positionCount: portfolio.positions.length,
    winRate,
    avgHoldingDays: 0,
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    annualizedReturn,
    analysisAccuracy,
    totalTrades: sellTrades.length,
    profitableTrades,
  }
}
