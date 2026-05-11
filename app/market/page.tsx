'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import {
  Search,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ArrowRight,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn, formatNumber, formatPercent, getChangeColor } from '@/lib/utils'
import {
  useIndexData,
  useSectorData,
  useHotStocks,
  useStockSearch,
} from '@/hooks/use-market-data'

export default function MarketPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [hotType, setHotType] = useState<'up' | 'down' | 'volume' | 'turnover'>('up')

  const { indexData, isLoading: indexLoading, mutate: refreshIndex } = useIndexData()
  const { sectorData, isLoading: sectorLoading, mutate: refreshSector } = useSectorData()
  const { hotStocks, isLoading: hotLoading, mutate: refreshHot } = useHotStocks(hotType, 30)
  const { results: searchResults, isLoading: searchLoading } = useStockSearch(searchQuery)

  const handleRefresh = useCallback(() => {
    refreshIndex()
    refreshSector()
    refreshHot()
  }, [refreshIndex, refreshSector, refreshHot])

  const hotTypeLabels: Record<string, string> = {
    up: '涨幅榜',
    down: '跌幅榜',
    volume: '成交额榜',
    turnover: '换手率榜',
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">行情中心</h1>
            <p className="text-muted-foreground">实时行情、指数、行业板块与个股搜索</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="w-4 h-4 mr-1" />
            刷新数据
          </Button>
        </div>

        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center space-x-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索股票代码、名称或拼音首字母..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            {searchQuery && searchResults.length > 0 && (
              <div className="mt-3 border rounded-lg divide-y max-h-80 overflow-y-auto">
                {searchResults.map((stock: any) => (
                  <Link
                    key={stock.code}
                    href={`/market/stock/${stock.code}`}
                    className="flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div>
                      <span className="font-medium">{stock.name}</span>
                      <span className="ml-3 text-sm text-muted-foreground font-mono">{stock.code}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            )}
            {searchQuery && searchLoading && (
              <div className="mt-3 text-center py-4 text-sm text-muted-foreground">
                <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />
                搜索中...
              </div>
            )}
            {searchQuery && !searchLoading && searchResults.length === 0 && (
              <div className="mt-3 text-center py-4 text-sm text-muted-foreground">
                未找到匹配的股票
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center">
              <TrendingUp className="w-5 h-5 mr-2 text-primary" />
              主要指数
            </h2>
            {indexLoading && (
              <span className="text-sm text-muted-foreground flex items-center">
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                更新中...
              </span>
            )}
          </div>
          {indexData.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {indexData.slice(0, 8).map((index: any) => (
                <Card key={index.code} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground mb-1">{index.name}</p>
                    <p className={cn('text-xl font-bold font-mono', getChangeColor(index.changePercent))}>
                      {index.price.toFixed(2)}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className={cn('text-sm font-mono', getChangeColor(index.changePercent))}>
                        {index.change >= 0 ? '+' : ''}{index.change.toFixed(2)}
                      </span>
                      <span className={cn('text-sm font-mono font-semibold px-2 py-0.5 rounded', getChangeColor(index.changePercent))}>
                        {formatPercent(index.changePercent)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground mt-2 pt-2 border-t">
                      <span>量: {formatNumber(index.volume)}</span>
                      <span>额: {formatNumber(index.amount)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="animate-pulse space-y-2">
                      <div className="h-4 bg-muted rounded w-16" />
                      <div className="h-6 bg-muted rounded w-24" />
                      <div className="h-4 bg-muted rounded w-20" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div>
            <h2 className="text-xl font-bold mb-4">行业板块</h2>
            {sectorData.length > 0 ? (
              <Card>
                <CardContent className="p-0">
                  <div className="max-h-[500px] overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-background">
                        <tr className="border-b">
                          <th className="text-left p-3 font-medium text-muted-foreground">板块名称</th>
                          <th className="text-right p-3 font-medium text-muted-foreground">涨跌幅</th>
                          <th className="text-right p-3 font-medium text-muted-foreground">领涨股</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sectorData.map((sector: any) => (
                          <tr key={sector.code} className="border-b hover:bg-muted/50 transition-colors">
                            <td className="p-3 font-medium">{sector.name}</td>
                            <td className={cn('p-3 text-right font-mono font-semibold', getChangeColor(sector.changePercent))}>
                              {formatPercent(sector.changePercent)}
                            </td>
                            <td className="p-3 text-right text-muted-foreground">
                              {sector.leaderName || '--'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  {sectorLoading ? (
                    <>
                      <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
                      <p>正在加载板块数据...</p>
                    </>
                  ) : (
                    <p>暂无板块数据</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">个股排行</h2>
              <div className="flex gap-1">
                {(['up', 'down', 'volume', 'turnover'] as const).map((type) => (
                  <Button
                    key={type}
                    variant={hotType === type ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setHotType(type)}
                  >
                    {hotTypeLabels[type]}
                  </Button>
                ))}
              </div>
            </div>
            {hotStocks.length > 0 ? (
              <Card>
                <CardContent className="p-0">
                  <div className="max-h-[500px] overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-background">
                        <tr className="border-b">
                          <th className="text-left p-3 font-medium text-muted-foreground w-8">#</th>
                          <th className="text-left p-3 font-medium text-muted-foreground">股票</th>
                          <th className="text-right p-3 font-medium text-muted-foreground">最新价</th>
                          <th className="text-right p-3 font-medium text-muted-foreground">涨跌幅</th>
                          <th className="text-right p-3 font-medium text-muted-foreground hidden md:table-cell">成交额</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hotStocks.map((stock: any, index: number) => (
                          <tr
                            key={stock.code}
                            className="border-b hover:bg-muted/50 transition-colors cursor-pointer"
                            onClick={() => window.location.href = `/market/stock/${stock.code}`}
                          >
                            <td className="p-3 text-muted-foreground">{index + 1}</td>
                            <td className="p-3">
                              <div>
                                <p className="font-medium">{stock.name}</p>
                                <p className="text-xs text-muted-foreground font-mono">{stock.code}</p>
                              </div>
                            </td>
                            <td className="p-3 text-right font-mono font-semibold">
                              {stock.price.toFixed(2)}
                            </td>
                            <td className={cn('p-3 text-right font-mono font-semibold', getChangeColor(stock.changePercent))}>
                              {formatPercent(stock.changePercent)}
                            </td>
                            <td className="p-3 text-right font-mono text-muted-foreground hidden md:table-cell">
                              {formatNumber(stock.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  {hotLoading ? (
                    <>
                      <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
                      <p>正在加载个股数据...</p>
                    </>
                  ) : (
                    <p>暂无个股数据</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
