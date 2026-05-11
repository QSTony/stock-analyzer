'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  BarChart3,
  Target,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Star,
  Shield,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn, formatNumber, formatPercent, getChangeColor } from '@/lib/utils'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import {
  getPortfolio,
  resetPortfolio,
  buyStock,
  sellStock,
  updatePrices,
  saveDailySnapshot,
  updatePredictions,
  calculateStats,
  type Portfolio,
  type PortfolioStats,
  type Position,
  type Transaction,
  type DailySnapshot,
  type AnalysisPrediction,
} from '@/services/portfolio-service'
import { useStockDetail } from '@/hooks/use-market-data'

function BuySellPanel({ code, name, onTrade }: { code: string; name: string; onTrade: () => void }) {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy')
  const [shares, setShares] = useState(100)
  const { stockDetail, isLoading } = useStockDetail(code)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  const price = stockDetail?.price || 0
  const amount = price * shares
  const fee = Math.max(amount * 0.0003, 5) + (mode === 'sell' ? amount * 0.001 : 0)

  const handleTrade = () => {
    if (!price || price <= 0) return
    const res = mode === 'buy'
      ? buyStock(code, name, price, shares)
      : sellStock(code, price, shares)
    setResult(res)
    if (res.success) {
      onTrade()
      setTimeout(() => setResult(null), 3000)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center">
          <ShoppingCart className="w-4 h-4 mr-2" />
          交易 {name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant={mode === 'buy' ? 'default' : 'outline'}
            className={cn('flex-1', mode === 'buy' && 'bg-red-500 hover:bg-red-600 text-white')}
            onClick={() => setMode('buy')}
          >
            买入
          </Button>
          <Button
            variant={mode === 'sell' ? 'default' : 'outline'}
            className={cn('flex-1', mode === 'sell' && 'bg-emerald-500 hover:bg-emerald-600 text-white')}
            onClick={() => setMode('sell')}
          >
            卖出
          </Button>
        </div>

        <div>
          <p className="text-sm text-muted-foreground mb-1">当前价格</p>
          <p className={cn('text-2xl font-bold font-mono', isLoading ? 'animate-pulse' : '', getChangeColor(stockDetail?.changePercent || 0))}>
            {price > 0 ? price.toFixed(2) : '--'}
          </p>
        </div>

        <div>
          <p className="text-sm text-muted-foreground mb-1">数量（手）</p>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={shares / 100}
              min={1}
              onChange={(e) => setShares(Math.max(100, parseInt(e.target.value) * 100 || 100))}
              className="font-mono"
            />
            <span className="text-sm text-muted-foreground whitespace-nowrap">= {shares}股</span>
          </div>
          <div className="flex gap-1 mt-2">
            {[1, 2, 5, 10].map((lot) => (
              <Button key={lot} variant="outline" size="sm" onClick={() => setShares(lot * 100)}>
                {lot}手
              </Button>
            ))}
          </div>
        </div>

        <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">金额</span>
            <span className="font-mono">{formatNumber(amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">手续费</span>
            <span className="font-mono">{fee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-semibold border-t pt-1">
            <span>合计</span>
            <span className="font-mono">{formatNumber(mode === 'buy' ? amount + fee : amount - fee)}</span>
          </div>
        </div>

        {result && (
          <div className={cn(
            'p-3 rounded-lg text-sm',
            result.success ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600'
          )}>
            {result.success ? <CheckCircle className="w-4 h-4 inline mr-1" /> : <AlertTriangle className="w-4 h-4 inline mr-1" />}
            {result.message}
          </div>
        )}

        <Button
          className={cn('w-full font-semibold', mode === 'buy' ? 'bg-red-500 hover:bg-red-600' : 'bg-emerald-500 hover:bg-emerald-600')}
          onClick={handleTrade}
          disabled={!price || price <= 0}
        >
          {mode === 'buy' ? `买入 ${name}` : `卖出 ${name}`}
        </Button>
      </CardContent>
    </Card>
  )
}

function StatsCards({ stats }: { stats: PortfolioStats }) {
  const items = [
    { label: '总资产', value: formatNumber(stats.totalAssets), sub: `初始 ${formatNumber(1000000)}`, icon: Wallet },
    { label: '总收益', value: `${stats.totalProfit >= 0 ? '+' : ''}${formatNumber(stats.totalProfit)}`, valueColor: getChangeColor(stats.totalProfitPercent), sub: formatPercent(stats.totalProfitPercent), icon: stats.totalProfit >= 0 ? TrendingUp : TrendingDown },
    { label: '持仓市值', value: formatNumber(stats.marketValue), sub: `现金 ${formatNumber(stats.cash)}`, icon: BarChart3 },
    { label: '胜率', value: `${stats.winRate}%`, sub: `${stats.profitableTrades}/${stats.totalTrades}笔`, icon: Target },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">{item.label}</span>
              <item.icon className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className={cn('text-xl font-bold font-mono', item.valueColor || '')}>{item.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{item.sub}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function PositionsTable({ positions, onSell }: { positions: Position[]; onSell: (code: string, name: string) => void }) {
  if (positions.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <Wallet className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="text-lg font-medium mb-2">暂无持仓</p>
          <p className="text-sm text-muted-foreground mb-4">在分析或选股页面找到心仪的股票，一键买入开始模拟炒股</p>
          <Link href="/screener">
            <Button>去选股</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Wallet className="w-5 h-5 mr-2" />
          当前持仓
          <span className="ml-2 text-sm font-normal text-muted-foreground">({positions.length}只)</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background border-b">
              <tr>
                <th className="text-left p-3 font-medium text-muted-foreground">股票</th>
                <th className="text-right p-3 font-medium text-muted-foreground">持仓</th>
                <th className="text-right p-3 font-medium text-muted-foreground">成本</th>
                <th className="text-right p-3 font-medium text-muted-foreground">现价</th>
                <th className="text-right p-3 font-medium text-muted-foreground">盈亏</th>
                <th className="text-right p-3 font-medium text-muted-foreground">盈亏比</th>
                <th className="text-right p-3 font-medium text-muted-foreground">市值</th>
                <th className="text-right p-3 font-medium text-muted-foreground">占比</th>
                <th className="text-right p-3 font-medium text-muted-foreground">操作</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((pos) => (
                <tr key={pos.code} className="border-b hover:bg-muted/50 transition-colors">
                  <td className="p-3">
                    <Link href={`/market/stock/${pos.code}`} className="hover:text-primary">
                      <p className="font-medium">{pos.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{pos.code}</p>
                    </Link>
                  </td>
                  <td className="p-3 text-right font-mono">{pos.shares}</td>
                  <td className="p-3 text-right font-mono">{pos.avgCost.toFixed(2)}</td>
                  <td className="p-3 text-right font-mono font-semibold">{pos.currentPrice.toFixed(2)}</td>
                  <td className={cn('p-3 text-right font-mono font-semibold', getChangeColor(pos.profitPercent))}>
                    {pos.profit >= 0 ? '+' : ''}{formatNumber(pos.profit)}
                  </td>
                  <td className={cn('p-3 text-right font-mono font-semibold', getChangeColor(pos.profitPercent))}>
                    {formatPercent(pos.profitPercent)}
                  </td>
                  <td className="p-3 text-right font-mono">{formatNumber(pos.marketValue)}</td>
                  <td className="p-3 text-right font-mono">{pos.weight.toFixed(1)}%</td>
                  <td className="p-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => onSell(pos.code, pos.name)}>
                      卖出
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

function TransactionHistory({ transactions }: { transactions: Transaction[] }) {
  const [showAll, setShowAll] = useState(false)
  const display = showAll ? transactions : transactions.slice(0, 10)

  if (transactions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>暂无交易记录</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Clock className="w-5 h-5 mr-2" />
          交易记录
          <span className="ml-2 text-sm font-normal text-muted-foreground">({transactions.length}笔)</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background border-b">
              <tr>
                <th className="text-left p-3 font-medium text-muted-foreground">时间</th>
                <th className="text-center p-3 font-medium text-muted-foreground">类型</th>
                <th className="text-left p-3 font-medium text-muted-foreground">股票</th>
                <th className="text-right p-3 font-medium text-muted-foreground">价格</th>
                <th className="text-right p-3 font-medium text-muted-foreground">数量</th>
                <th className="text-right p-3 font-medium text-muted-foreground">金额</th>
                <th className="text-right p-3 font-medium text-muted-foreground">手续费</th>
                <th className="text-left p-3 font-medium text-muted-foreground">来源</th>
              </tr>
            </thead>
            <tbody>
              {display.map((tx) => (
                <tr key={tx.id} className="border-b hover:bg-muted/50 transition-colors">
                  <td className="p-3 text-muted-foreground whitespace-nowrap">
                    {new Date(tx.time).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="p-3 text-center">
                    <span className={cn(
                      'px-2 py-0.5 rounded text-xs font-semibold',
                      tx.type === 'buy' ? 'bg-red-500/10 text-red-600' : 'bg-emerald-500/10 text-emerald-600'
                    )}>
                      {tx.type === 'buy' ? '买入' : '卖出'}
                    </span>
                  </td>
                  <td className="p-3">
                    <Link href={`/market/stock/${tx.code}`} className="hover:text-primary">
                      <p className="font-medium">{tx.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{tx.code}</p>
                    </Link>
                  </td>
                  <td className="p-3 text-right font-mono">{tx.price.toFixed(2)}</td>
                  <td className="p-3 text-right font-mono">{tx.shares}</td>
                  <td className="p-3 text-right font-mono">{formatNumber(tx.amount)}</td>
                  <td className="p-3 text-right font-mono text-muted-foreground">{tx.fee.toFixed(2)}</td>
                  <td className="p-3">
                    {tx.analysisSource ? (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                        {tx.analysisSource === 'screener' ? '选股' : tx.analysisSource === 'analysis' ? '分析' : '手动'}
                        {tx.analysisRating && ` · ${tx.analysisRating}`}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">手动</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {transactions.length > 10 && (
          <div className="text-center py-3 border-t">
            <Button variant="ghost" size="sm" onClick={() => setShowAll(!showAll)}>
              {showAll ? '收起' : `查看全部 ${transactions.length} 条记录`}
              {showAll ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function PredictionTracker({ predictions }: { predictions: AnalysisPrediction[] }) {
  const resolved = predictions.filter((p) => p.resolved)
  const pending = predictions.filter((p) => !p.resolved)
  const correctCount = resolved.filter((p) => p.isCorrect).length
  const accuracy = resolved.length > 0 ? Math.round((correctCount / resolved.length) * 100) : 0

  const byRating: Record<string, { total: number; correct: number }> = {}
  for (const p of resolved) {
    if (!byRating[p.rating]) byRating[p.rating] = { total: 0, correct: 0 }
    byRating[p.rating].total++
    if (p.isCorrect) byRating[p.rating].correct++
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          分析可信度追踪
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="text-2xl font-bold">{accuracy}%</p>
            <p className="text-xs text-muted-foreground mt-1">总准确率</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="text-2xl font-bold">{resolved.length}</p>
            <p className="text-xs text-muted-foreground mt-1">已验证预测</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="text-2xl font-bold text-emerald-600">{correctCount}</p>
            <p className="text-xs text-muted-foreground mt-1">预测正确</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="text-2xl font-bold text-orange-600">{pending.length}</p>
            <p className="text-xs text-muted-foreground mt-1">待验证</p>
          </div>
        </div>

        {Object.keys(byRating).length > 0 && (
          <div className="mb-6">
            <h4 className="font-semibold mb-3 text-sm">各评级准确率</h4>
            <div className="space-y-2">
              {['强烈推荐', '推荐', '中性', '谨慎', '回避'].map((rating) => {
                const data = byRating[rating]
                if (!data) return null
                const rate = Math.round((data.correct / data.total) * 100)
                return (
                  <div key={rating} className="flex items-center gap-3">
                    <span className="text-sm w-20 shrink-0">{rating}</span>
                    <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          rate >= 60 ? 'bg-emerald-500' : rate >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                        )}
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                    <span className="text-sm font-mono w-16 text-right">{rate}% ({data.correct}/{data.total})</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {pending.length > 0 && (
          <div>
            <h4 className="font-semibold mb-3 text-sm">待验证预测</h4>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {pending.slice(0, 20).map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2 bg-muted/30 rounded text-sm">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      'px-1.5 py-0.5 rounded text-xs font-medium',
                      p.rating === '强烈推荐' && 'bg-emerald-500/10 text-emerald-600',
                      p.rating === '推荐' && 'bg-blue-500/10 text-blue-600',
                      p.rating === '中性' && 'bg-yellow-500/10 text-yellow-600',
                      p.rating === '谨慎' && 'bg-orange-500/10 text-orange-600',
                      p.rating === '回避' && 'bg-red-500/10 text-red-600',
                    )}>
                      {p.rating}
                    </span>
                    <Link href={`/market/stock/${p.code}`} className="hover:text-primary font-medium">{p.name}</Link>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground">
                      预测价 {p.priceAtPrediction.toFixed(2)}
                    </span>
                    <span className={cn('font-mono', getChangeColor(p.priceChangePercent))}>
                      当前 {p.priceChangePercent >= 0 ? '+' : ''}{p.priceChangePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {predictions.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="mb-2">暂无预测记录</p>
            <p className="text-sm">在分析或选股页面操作时，系统会自动记录分析预测</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function EquityChart({ snapshots }: { snapshots: DailySnapshot[] }) {
  if (snapshots.length < 2) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>资产曲线需要至少2天的数据</p>
          <p className="text-sm mt-1">每日首次访问时自动记录快照</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <BarChart3 className="w-5 h-5 mr-2" />
          资产曲线
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={snapshots}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => `${(v / 10000).toFixed(0)}万`}
              width={60}
            />
            <Tooltip
              formatter={(value: number) => [`${formatNumber(value)}`, '总资产']}
              labelFormatter={(label) => `${label}`}
            />
            <ReferenceLine y={1000000} stroke="#888" strokeDasharray="5 5" label={{ value: '初始资金', position: 'insideTopRight', fontSize: 11 }} />
            <Line
              type="monotone"
              dataKey="totalAssets"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export default function TradingPage() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [stats, setStats] = useState<PortfolioStats | null>(null)
  const [sellTarget, setSellTarget] = useState<{ code: string; name: string } | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showReset, setShowReset] = useState(false)
  const [activeTab, setActiveTab] = useState<'positions' | 'history' | 'predictions'>('positions')

  const refreshPortfolio = useCallback(() => {
    const p = getPortfolio()
    setPortfolio(p)
    setStats(calculateStats(p))
  }, [])

  useEffect(() => {
    refreshPortfolio()
  }, [refreshPortfolio])

  useEffect(() => {
    if (!portfolio || portfolio.positions.length === 0) return
    handleRefreshPrices()
    const timer = setInterval(() => {
      handleRefreshPrices()
    }, 30000)
    return () => clearInterval(timer)
  }, [portfolio?.positions?.length])

  const handleRefreshPrices = async () => {
    if (!portfolio || portfolio.positions.length === 0) return
    setIsRefreshing(true)
    try {
      const codes = portfolio.positions.map((p) => p.code)
      const res = await fetch('/api/trading/prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codes }),
      })
      const data = await res.json()
      if (data.success) {
        const priceMap = new Map(Object.entries(data.data).map(([k, v]) => [k, v as number]))
        const updated = updatePrices(priceMap)
        updatePredictions(priceMap)
        setPortfolio(updated)
        setStats(calculateStats(updated))
      }
    } catch (error) {
      console.error('刷新价格失败:', error)
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleReset = () => {
    const p = resetPortfolio()
    setPortfolio(p)
    setStats(calculateStats(p))
    setShowReset(false)
  }

  const handleTrade = () => {
    refreshPortfolio()
  }

  useEffect(() => {
    if (portfolio && portfolio.positions.length > 0) {
      saveDailySnapshot()
    }
  }, [])

  if (!portfolio || !stats) return null

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center">
              <Wallet className="w-8 h-8 mr-3 text-primary" />
              模拟炒股
            </h1>
            <p className="text-muted-foreground">
              初始资金 100 万 · 零风险实战演练 · 验证分析可信度
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefreshPrices} disabled={isRefreshing}>
              <RefreshCw className={cn('w-4 h-4 mr-1', isRefreshing && 'animate-spin')} />
              刷新行情
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowReset(true)}>
              <RotateCcw className="w-4 h-4 mr-1" />
              重置账户
            </Button>
          </div>
        </div>

        <StatsCards stats={stats} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2">
            <EquityChart snapshots={portfolio.dailySnapshots} />
          </div>
          <div>
            {sellTarget ? (
              <BuySellPanel code={sellTarget.code} name={sellTarget.name} onTrade={handleTrade} />
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="font-medium mb-2">快速交易</p>
                  <p className="text-sm text-muted-foreground mb-4">点击持仓中的「卖出」或从分析/选股页面一键买入</p>
                  <Link href="/screener">
                    <Button variant="outline">去选股买入</Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="flex space-x-1 mb-6 mt-8 bg-muted p-1 rounded-lg w-fit">
          {[
            { id: 'positions' as const, label: '当前持仓', icon: Wallet },
            { id: 'history' as const, label: '交易记录', icon: Clock },
            { id: 'predictions' as const, label: '分析追踪', icon: Shield },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors',
                activeTab === tab.id ? 'bg-background shadow-sm' : 'hover:bg-background/50'
              )}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'positions' && (
          <PositionsTable positions={portfolio.positions} onSell={(code, name) => setSellTarget({ code, name })} />
        )}
        {activeTab === 'history' && (
          <TransactionHistory transactions={portfolio.transactions} />
        )}
        {activeTab === 'predictions' && (
          <PredictionTracker predictions={portfolio.predictions} />
        )}

        <div className="mt-8 rounded-lg border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
          ⚠️ 模拟炒股仅供学习研究，不构成投资建议。模拟交易结果不代表真实投资收益。
        </div>
      </div>

      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-96">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-2 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-orange-500" />
                确认重置账户？
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                将清空所有持仓、交易记录和预测数据，恢复为 100 万初始资金。此操作不可撤销。
              </p>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setShowReset(false)}>
                  取消
                </Button>
                <Button variant="destructive" className="flex-1" onClick={handleReset}>
                  确认重置
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
