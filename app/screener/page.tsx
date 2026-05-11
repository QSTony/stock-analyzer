'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Search,
  Star,
  TrendingUp,
  Activity,
  BarChart3,
  Sliders,
  Play,
  Loader2,
  ArrowUpDown,
  Download,
  Plus,
  ExternalLink,
  Wallet,
  Coins,
  Sparkles,
  Send,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import useSWR from 'swr'
import axios from 'axios'
import type { ScreenerResult } from '@/services/screener-engine'
import { buyStock, addPrediction } from '@/services/portfolio-service'

const fetcher = (url: string) => axios.post(url).then((res) => res.data)

const strategies = [
  {
    id: 'value',
    name: '价值投资策略',
    description: '低PE、低PB、高ROE的优质标的',
    icon: Star,
    color: 'from-blue-500 to-blue-600',
    conditions: ['PE < 15', 'PB < 2.5', 'ROE ≥ 10%', '负债率 ≤ 60%'],
    suitableFor: '稳健型投资者，追求长期稳定收益',
  },
  {
    id: 'growth',
    name: '成长投资策略',
    description: '高营收增长、高净利润增长的潜力股',
    icon: TrendingUp,
    color: 'from-emerald-500 to-emerald-600',
    conditions: ['营收增长 > 20%', '利润增长 > 25%', '毛利率 > 25%'],
    suitableFor: '积极型投资者，愿意承担较高风险',
  },
  {
    id: 'trend',
    name: '趋势投资策略',
    description: '均线多头、MACD金叉的趋势股',
    icon: Activity,
    color: 'from-orange-500 to-orange-600',
    conditions: ['均线多头排列', 'MACD金叉', '当日上涨', '成交活跃'],
    suitableFor: '技术分析派投资者，善于把握时机',
  },
  {
    id: 'quality',
    name: '质量投资策略',
    description: '高ROE、高毛利率、低负债率',
    icon: BarChart3,
    color: 'from-purple-500 to-purple-600',
    conditions: ['ROE ≥ 15%', '毛利率 > 30%', '负债率 < 50%'],
    suitableFor: '价值成长兼顾的均衡投资者',
  },
  {
    id: 'dividend',
    name: '高股息策略',
    description: '高股息率、稳定分红的蓝筹股',
    icon: Coins,
    color: 'from-amber-500 to-amber-600',
    conditions: ['PE < 20', 'PB < 3', 'ROE ≥ 8%', '负债率 ≤ 65%'],
    suitableFor: '追求稳定现金流和分红收益的投资者',
  },
]

const mxQuickKeywords = [
  '今日涨幅大于3%的A股',
  '市盈率小于20并且市净率小于2',
  '净利润增长率大于30%的股票',
  'ROE大于15% 净利润连续三年增长',
  '新能源板块市盈率小于30的股票',
  '股息率大于3%的银行股',
  '价格小于20元 市盈率小于20 涨幅大于1%',
  '沪深300成分股中分红率最高的10只股票',
]

export default function ScreenerPage() {
  const [selectedStrategy, setSelectedStrategy] = useState<string | null>(null)
  const [isExecuting, setIsExecuting] = useState(false)
  const [results, setResults] = useState<ScreenerResult[] | null>(null)
  const [totalFound, setTotalFound] = useState(0)
  const [queryTime, setQueryTime] = useState(0)
  const [sortBy, setSortBy] = useState<'score' | 'changePercent' | 'price'>('score')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [mxKeyword, setMxKeyword] = useState('')
  const [mxConditions, setMxConditions] = useState<string[]>([])
  const [resultSource, setResultSource] = useState<string>('')

  const executeScreener = async (strategyId: string) => {
    setIsExecuting(true)
    setResults(null)
    setMxConditions([])
    setResultSource('')

    try {
      const response = await axios.post('/api/screener', {
        strategy: strategyId,
        sortBy,
        sortOrder,
        limit: 50,
      })

      if (response.data.success) {
        setResults(response.data.results)
        setTotalFound(response.data.total)
        setQueryTime(response.data.queryTime)
        setSelectedStrategy(strategyId)
        setResultSource(response.data.source || '')
      }
    } catch (error) {
      console.error('执行选股失败:', error)
      alert('执行选股失败，请重试')
    } finally {
      setIsExecuting(false)
    }
  }

  const executeMXScreener = async () => {
    if (!mxKeyword.trim()) return
    setIsExecuting(true)
    setResults(null)
    setSelectedStrategy('mx-smart')
    setResultSource('')

    try {
      const response = await axios.post('/api/screener', {
        mxKeyword: mxKeyword.trim(),
        limit: 50,
      })

      if (response.data.success) {
        setResults(response.data.results)
        setTotalFound(response.data.total)
        setQueryTime(response.data.queryTime)
        setMxConditions(response.data.conditions || [])
        setResultSource(response.data.source || '')
      }
    } catch (error) {
      console.error('妙想选股失败:', error)
      alert('妙想选股失败，请重试')
    } finally {
      setIsExecuting(false)
    }
  }

  const sortedResults = results
    ? [...results].sort((a, b) => {
        const aVal = a[sortBy]
        const bVal = b[sortBy]
        return sortOrder === 'desc' ? Number(bVal) - Number(aVal) : Number(aVal) - Number(bVal)
      })
    : []

  const addToWatchlist = (stock: ScreenerResult) => {
    const watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]')
    if (!watchlist.find((w: any) => w.code === stock.code)) {
      watchlist.push({
        code: stock.code,
        name: stock.name,
        addedAt: new Date().toISOString(),
      })
      localStorage.setItem('watchlist', JSON.stringify(watchlist))
      alert(`已将 ${stock.name} 添加到自选股`)
    } else {
      alert(`${stock.name} 已在自选股中`)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">智能选股</h1>
          <p className="text-muted-foreground">
            基于多因子模型的智能选股系统，支持内置策略和妙想AI自然语言选股
          </p>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center">
            <Sparkles className="w-5 h-5 mr-2 text-amber-500" />
            妙想AI智能选股
          </h2>
          <Card className="border-amber-500/20 bg-gradient-to-r from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground mb-3">
                使用自然语言描述选股条件，妙想AI将智能解析并筛选符合条件的股票。支持行情指标、财务指标、行业板块、指数成分股等条件组合。
              </p>
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500" />
                  <Input
                    placeholder="输入自然语言选股条件，如：市盈率小于20并且市净率小于2的A股..."
                    value={mxKeyword}
                    onChange={(e) => setMxKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && executeMXScreener()}
                    className="pl-10"
                  />
                </div>
                <Button
                  onClick={executeMXScreener}
                  disabled={isExecuting || !mxKeyword.trim()}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                >
                  {isExecuting && selectedStrategy === 'mx-smart' ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      选股中...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-1" />
                      智能选股
                    </>
                  )}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {mxQuickKeywords.map((kw) => (
                  <Button
                    key={kw}
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 border-amber-500/30 hover:bg-amber-500/10 hover:text-amber-600"
                    onClick={() => {
                      setMxKeyword(kw)
                    }}
                    disabled={isExecuting}
                  >
                    {kw.length > 16 ? kw.slice(0, 16) + '...' : kw}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center">
            <Sliders className="w-5 h-5 mr-2 text-primary" />
            内置选股策略
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {strategies.map((strategy) => (
              <Card
                key={strategy.id}
                className={`cursor-pointer transition-all hover:shadow-lg ${
                  selectedStrategy === strategy.id ? 'ring-2 ring-primary' : ''
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${strategy.color} text-white`}>
                      <strategy.icon className="w-6 h-6" />
                    </div>
                    <Button
                      variant={selectedStrategy === strategy.id ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => !isExecuting && executeScreener(strategy.id)}
                      disabled={isExecuting}
                    >
                      {isExecuting && selectedStrategy === strategy.id ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          执行中...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-1" />
                          执行选股
                        </>
                      )}
                    </Button>
                  </div>
                  <CardTitle className="mt-4">{strategy.name}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">{strategy.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium mb-2">选股条件：</p>
                      <div className="flex flex-wrap gap-2">
                        {strategy.conditions.map((condition) => (
                          <span
                            key={condition}
                            className="px-2 py-1 bg-primary/10 text-primary rounded text-xs font-mono"
                          >
                            {condition}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground">
                        <strong>适合人群：</strong>{strategy.suitableFor}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {(results || isExecuting) && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Search className="w-5 h-5 mr-2" />
                  选股结果
                  {totalFound > 0 && (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      (共找到 {totalFound} 只符合条件的股票
                      {resultSource === 'mx-screen' && ' · 妙想AI'}
                      {resultSource === 'mx' && ' · 妙想数据'}
                      )
                    </span>
                  )}
                </CardTitle>

                {!isExecuting && results && results.length > 0 && (
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-muted-foreground">排序：</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="px-3 py-1 border rounded-md text-sm"
                    >
                      <option value="score">综合评分</option>
                      <option value="changePercent">涨跌幅</option>
                      <option value="price">价格</option>
                    </select>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                    >
                      <ArrowUpDown className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
              {mxConditions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {mxConditions.map((c, i) => (
                    <span key={i} className="px-2 py-0.5 bg-amber-500/10 text-amber-600 rounded text-xs">
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </CardHeader>
            <CardContent>
              {isExecuting && (
                <div className="text-center py-16">
                  <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
                  <p className="text-lg font-medium">正在执行选股分析...</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {selectedStrategy === 'mx-smart'
                      ? '妙想AI正在解析选股条件并筛选股票'
                      : '正在扫描全市场股票，计算各项指标并筛选'}
                  </p>
                </div>
              )}

              {!isExecuting && results && results.length > 0 && (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">#</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">股票代码</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">股票名称</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">最新价</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">涨跌幅</th>
                          <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">评分</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">入选理由</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedResults.map((stock, index) => (
                          <tr
                            key={stock.code}
                            className="border-b hover:bg-muted/50 transition-colors"
                          >
                            <td className="px-4 py-3 text-sm font-mono">{index + 1}</td>
                            <td className="px-4 py-3">
                              <Link
                                href={`/analysis/${stock.code}`}
                                className="font-mono text-primary hover:underline"
                              >
                                {stock.code}
                              </Link>
                            </td>
                            <td className="px-4 py-3">
                              <Link
                                href={`/market/stock/${stock.code}`}
                                className="font-medium hover:text-primary"
                              >
                                {stock.name}
                              </Link>
                            </td>
                            <td className="px-4 py-3 text-right font-mono">
                              {stock.price.toFixed(2)}
                            </td>
                            <td className={`px-4 py-3 text-right font-mono ${
                              stock.changePercent >= 0 ? 'text-emerald-500' : 'text-red-500'
                            }`}>
                              {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                                stock.score >= 9 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                                stock.score >= 7 ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                                stock.score >= 5 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                              }`}>
                                {stock.score}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {stock.reasons.slice(0, 3).map((reason, i) => (
                                  <span
                                    key={i}
                                    className="px-2 py-0.5 bg-primary/5 text-primary rounded text-xs"
                                  >
                                    {reason.length > 12 ? reason.slice(0, 12) + '...' : reason}
                                  </span>
                                ))}
                                {stock.reasons.length > 3 && (
                                  <span className="text-xs text-muted-foreground">
                                    +{stock.reasons.length - 3}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end space-x-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    fetch(`/api/market/stock/${stock.code}`).then(r => r.json()).then(d => {
                                      if (d.success && d.data?.price > 0) {
                                        addPrediction(stock.code, stock.name, stock.score, '推荐', d.data.price, 'screener')
                                        const result = buyStock(stock.code, stock.name, d.data.price, 100, {
                                          analysisScore: stock.score,
                                          analysisRating: '推荐',
                                          source: 'screener',
                                        })
                                        alert(result.message)
                                      } else {
                                        alert('无法获取价格')
                                      }
                                    })
                                  }}
                                  title="模拟买入1手"
                                >
                                  <Wallet className="w-4 h-4 text-red-500" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => addToWatchlist(stock)}
                                  title="加入自选"
                                >
                                  <Plus className="w-4 h-4" />
                                </Button>
                                <Link href={`/analysis/${stock.code}`}>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    title="查看分析报告"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </Button>
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 pt-6 border-t flex items-center justify-between text-sm text-muted-foreground">
                    <p>
                      显示 {results.length} / {totalFound} 只股票
                      {queryTime > 0 && ` · 查询耗时 ${(queryTime / 1000).toFixed(1)}秒`}
                    </p>
                    <div className="flex items-center space-x-3">
                      <Button variant="outline" size="sm">
                        <Download className="w-4 h-4 mr-1" />
                        导出结果
                      </Button>
                    </div>
                  </div>
                </>
              )}

              {!isExecuting && results && results.length === 0 && (
                <div className="text-center py-16">
                  <Search className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-lg font-medium mb-2">未找到符合条件的结果</p>
                  <p className="text-sm text-muted-foreground">
                    当前市场条件下没有股票完全满足该策略的所有条件，
                    可以尝试放宽条件或选择其他策略
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { code: '600519', name: '贵州茅台' },
            { code: '000858', name: '五粮液' },
            { code: '300750', name: '宁德时代' },
            { code: '601318', name: '中国平安' },
          ].map((stock) => (
            <Link key={stock.code} href={`/analysis/${stock.code}`}>
              <Card className="hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                <CardContent className="p-4 text-center">
                  <p className="font-medium">{stock.name}</p>
                  <p className="text-sm text-muted-foreground font-mono">{stock.code}</p>
                  <p className="text-xs text-primary mt-1">查看完整分析 →</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
