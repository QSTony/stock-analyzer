'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Star,
  BarChart3,
  Activity,
  Clock,
  RefreshCw,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStockDetail, useKlineData } from '@/hooks/use-market-data'
import { KlineChart } from '@/components/market/kline-chart'
import { cn, formatNumber, formatPercent, getChangeColor } from '@/lib/utils'

export default function StockDetailPage() {
  const params = useParams()
  const code = params.code as string
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [activeTab, setActiveTab] = useState('kline')

  const { stockDetail, isLoading: stockLoading, mutate: refreshStock } = useStockDetail(code)
  const { klineData, isLoading: klineLoading } = useKlineData(code, period)

  useEffect(() => {
    if (stockDetail) {
      const history = JSON.parse(localStorage.getItem('browseHistory') || '[]')
      const newHistory = [
        { code: stockDetail.code, name: stockDetail.name, viewedAt: new Date().toISOString() },
        ...history.filter((h: any) => h.code !== code),
      ].slice(0, 100)
      localStorage.setItem('browseHistory', JSON.stringify(newHistory))
    }
  }, [stockDetail, code])

  const addToWatchlist = () => {
    if (!stockDetail) return
    const watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]')
    if (!watchlist.find((w: any) => w.code === code)) {
      watchlist.push({
        code: stockDetail.code,
        name: stockDetail.name,
        addedAt: new Date().toISOString(),
      })
      localStorage.setItem('watchlist', JSON.stringify(watchlist))
      alert(`已将 ${stockDetail.name} 添加到自选股`)
    } else {
      alert(`${stockDetail.name} 已在自选股中`)
    }
  }

  if (stockLoading && !stockDetail) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Link href="/market" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          返回行情中心
        </Link>

        {stockDetail && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <h1 className="text-2xl font-bold">{stockDetail.name}</h1>
                    <span className="text-muted-foreground font-mono">{code}</span>
                    {stockDetail.sector && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                        {stockDetail.sector}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" onClick={addToWatchlist}>
                    <Star className="w-4 h-4 mr-1" />
                    加自选
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => refreshStock()}>
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="flex items-baseline space-x-6">
                <span className={cn('text-4xl font-bold font-mono', getChangeColor(stockDetail.changePercent))}>
                  {stockDetail.price.toFixed(2)}
                </span>
                <span className={cn('flex items-center text-lg font-mono', getChangeColor(stockDetail.changePercent))}>
                  {stockDetail.changePercent > 0 ? (
                    <TrendingUp className="w-5 h-5 mr-1" />
                  ) : (
                    <TrendingDown className="w-5 h-5 mr-1" />
                  )}
                  {formatPercent(stockDetail.changePercent)}
                </span>
                <span className={cn('text-sm font-mono', getChangeColor(stockDetail.changePercent))}>
                  ({stockDetail.change >= 0 ? '+' : ''}{stockDetail.change.toFixed(2)})
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mt-6 pt-6 border-t">
                <div>
                  <p className="text-xs text-muted-foreground">今开</p>
                  <p className="font-mono font-semibold">{stockDetail.open?.toFixed(2) || '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">最高</p>
                  <p className="font-mono font-semibold text-red-500">{stockDetail.high?.toFixed(2) || '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">最低</p>
                  <p className="font-mono font-semibold text-emerald-500">{stockDetail.low?.toFixed(2) || '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">昨收</p>
                  <p className="font-mono font-semibold">{stockDetail.preClose?.toFixed(2) || '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">成交量</p>
                  <p className="font-mono font-semibold">{formatNumber(stockDetail.volume)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">成交额</p>
                  <p className="font-mono font-semibold">{formatNumber(stockDetail.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">换手率</p>
                  <p className="font-mono font-semibold">{stockDetail.turnover ? `${stockDetail.turnover.toFixed(2)}%` : '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">市盈率</p>
                  <p className="font-mono font-semibold">{stockDetail.pe ? stockDetail.pe.toFixed(2) : '--'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4 mt-4">
                <div>
                  <p className="text-xs text-muted-foreground">市净率</p>
                  <p className="font-mono font-semibold">{stockDetail.pb ? stockDetail.pb.toFixed(2) : '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">总市值</p>
                  <p className="font-mono font-semibold">{stockDetail.totalMarketCap ? `${(stockDetail.totalMarketCap / 100000000).toFixed(2)}亿` : '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">流通市值</p>
                  <p className="font-mono font-semibold">{stockDetail.floatMarketCap ? `${(stockDetail.floatMarketCap / 100000000).toFixed(2)}亿` : '--'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">振幅</p>
                  <p className="font-mono font-semibold">
                    {stockDetail.preClose > 0
                      ? `${((stockDetail.high - stockDetail.low) / stockDetail.preClose * 100).toFixed(2)}%`
                      : '--'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="kline" className="flex items-center">
              <BarChart3 className="w-4 h-4 mr-1" />
              K线图
            </TabsTrigger>
            <TabsTrigger value="analysis" className="flex items-center">
              <TrendingUp className="w-4 h-4 mr-1" />
              智能分析
            </TabsTrigger>
          </TabsList>

          <TabsContent value="kline">
            <Card>
              <CardContent className="pt-6">
                {klineLoading ? (
                  <div className="text-center py-20">
                    <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
                    <p className="text-muted-foreground">正在加载K线数据...</p>
                  </div>
                ) : klineData.length > 0 ? (
                  <KlineChart
                    data={klineData}
                    height={600}
                    period={period}
                    onPeriodChange={setPeriod}
                  />
                ) : (
                  <div className="text-center py-20 text-muted-foreground">
                    <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>暂无K线数据</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analysis">
            <Card>
              <CardContent className="py-12 text-center">
                <BarChart3 className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium mb-2">智能分析</p>
                <p className="text-sm text-muted-foreground mb-4">
                  基本面、技术面、资金面多维度综合分析
                </p>
                <Link href={`/analysis/${code}`}>
                  <Button>前往分析页面</Button>
                </Link>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
