'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Search,
  BarChart3,
  Star,
  ArrowRight,
  Clock,
  RefreshCw,
  Newspaper,
  FileText,
  BookOpen,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn, formatNumber, formatPercent, getChangeColor } from '@/lib/utils'
import { useIndexData, useHotStocks, useNews } from '@/hooks/use-market-data'
import axios from 'axios'

const strategies = [
  {
    name: '价值投资',
    description: '低PE、低PB、高股息的优质标的',
    icon: Star,
    href: '/screener?strategy=value',
    color: 'from-blue-500 to-blue-600',
  },
  {
    name: '成长投资',
    description: '高营收增长、高净利润增长的潜力股',
    icon: TrendingUp,
    href: '/screener?strategy=growth',
    color: 'from-emerald-500 to-emerald-600',
  },
  {
    name: '趋势投资',
    description: '均线多头、MACD金叉的趋势股',
    icon: Activity,
    href: '/screener?strategy=trend',
    color: 'from-orange-500 to-orange-600',
  },
  {
    name: '质量投资',
    description: '高ROE、高毛利率的优质企业',
    icon: BarChart3,
    href: '/screener?strategy=quality',
    color: 'from-purple-500 to-purple-600',
  },
]

const newsQuickQueries = [
  { label: 'A股大盘', query: '今日A股大盘走势分析' },
  { label: '热门板块', query: '今日热门板块新闻' },
  { label: '机构研报', query: '最新机构研报精选' },
  { label: '政策解读', query: '最新股市政策解读' },
]

const typeIconMap: Record<string, any> = {
  '研报': BookOpen,
  '新闻': Newspaper,
  '公告': FileText,
  '资讯': Activity,
}

export default function HomePage() {
  const [currentTime, setCurrentTime] = useState<string>('')
  const [newsQuery, setNewsQuery] = useState('')
  const [newsSearchResults, setNewsSearchResults] = useState<any[]>([])
  const [newsSearching, setNewsSearching] = useState(false)
  const [newsSearchMode, setNewsSearchMode] = useState(false)

  const { indexData, isLoading: indexLoading, mutate: refreshIndex } = useIndexData()
  const { hotStocks, isLoading: hotLoading, mutate: refreshHot } = useHotStocks('up', 8)
  const { news, isLoading: newsLoading } = useNews(4)

  useEffect(() => {
    setCurrentTime(new Date().toLocaleString('zh-CN'))
    const timer = setInterval(() => setCurrentTime(new Date().toLocaleString('zh-CN')), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleRefreshAll = () => {
    refreshIndex()
    refreshHot()
  }

  const handleNewsSearch = useCallback(async (query: string) => {
    if (!query.trim()) return
    setNewsSearching(true)
    setNewsSearchMode(true)
    try {
      const res = await axios.get(`/api/market/news?q=${encodeURIComponent(query)}&limit=8`)
      if (res.data.success) {
        setNewsSearchResults(res.data.data || [])
      }
    } catch (err) {
      console.error('资讯搜索失败:', err)
    } finally {
      setNewsSearching(false)
    }
  }, [])

  const handleNewsSearchSubmit = () => {
    handleNewsSearch(newsQuery)
  }

  const handleQuickQuery = (query: string) => {
    setNewsQuery(query)
    handleNewsSearch(query)
  }

  const exitNewsSearch = () => {
    setNewsSearchMode(false)
    setNewsSearchResults([])
    setNewsQuery('')
  }

  const displayNews = newsSearchMode ? newsSearchResults : news

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 rounded-xl bg-gradient-to-r from-blue-600 via-blue-700 to-emerald-600 p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">股票智能分析平台</h1>
              <p className="text-blue-100 text-lg">
                实时行情 · 智能分析 · 精准选股
              </p>
              <p className="text-sm text-blue-200 mt-2 flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                {currentTime}
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-3">
              <Button
                variant="secondary"
                size="sm"
                className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                onClick={handleRefreshAll}
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                刷新数据
              </Button>
              <Link href="/market">
                <Button variant="secondary" size="lg" className="bg-white/20 hover:bg-white/30 text-white border-white/30">
                  查看行情
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center">
              <Activity className="w-5 h-5 mr-2 text-primary" />
              大盘概览
            </h2>
            {indexLoading && (
              <span className="text-sm text-muted-foreground flex items-center">
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                更新中...
              </span>
            )}
          </div>
          {indexData.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {indexData.map((index: any) => (
                <Card key={index.code} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {index.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className={cn('text-2xl font-bold font-mono', getChangeColor(index.changePercent))}>
                          {index.price.toFixed(2)}
                        </span>
                        <span className={cn('flex items-center text-sm font-mono', getChangeColor(index.changePercent))}>
                          {index.changePercent > 0 ? (
                            <TrendingUp className="w-4 h-4 mr-1" />
                          ) : (
                            <TrendingDown className="w-4 h-4 mr-1" />
                          )}
                          {formatPercent(index.changePercent)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>成交额: {formatNumber(index.amount)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="animate-pulse space-y-3">
                      <div className="h-4 bg-muted rounded w-20" />
                      <div className="h-8 bg-muted rounded w-28" />
                      <div className="h-3 bg-muted rounded w-24" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-1">
            <h2 className="text-xl font-bold mb-4 flex items-center">
              <Search className="w-5 h-5 mr-2 text-primary" />
              智能选股
            </h2>
            <div className="space-y-3">
              {strategies.map((strategy) => (
                <Link key={strategy.name} href={strategy.href}>
                  <Card className="hover:shadow-md transition-all hover:scale-[1.02] cursor-pointer group">
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-3">
                        <div className={cn('p-2 rounded-lg bg-gradient-to-br text-white', strategy.color)}>
                          <strategy.icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold group-hover:text-primary transition-colors">
                            {strategy.name}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            {strategy.description}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors mt-1" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
              <Link href="/screener">
                <Button variant="outline" className="w-full">
                  自定义选股条件
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-primary" />
                涨幅榜
              </h2>
              {hotLoading && (
                <span className="text-sm text-muted-foreground flex items-center">
                  <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                  加载中...
                </span>
              )}
            </div>
            {hotStocks.length > 0 ? (
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {hotStocks.map((stock: any, index: number) => (
                      <Link
                        key={stock.code}
                        href={`/market/stock/${stock.code}`}
                        className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <span className={cn(
                            'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white',
                            index < 3 ? 'bg-gradient-to-br from-orange-400 to-orange-600' : 'bg-muted text-muted-foreground'
                          )}>
                            {index + 1}
                          </span>
                          <div>
                            <p className="font-medium">{stock.name}</p>
                            <p className="text-sm text-muted-foreground">{stock.code}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold">{stock.price.toFixed(2)}</p>
                          <p className={cn('text-sm font-mono', getChangeColor(stock.changePercent))}>
                            {formatPercent(stock.changePercent)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  {hotLoading ? (
                    <>
                      <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
                      <p>正在加载热门股票...</p>
                    </>
                  ) : (
                    <p>暂无数据</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center">
              <Newspaper className="w-5 h-5 mr-2 text-primary" />
              最新资讯
              {newsSearchMode && (
                <span className="ml-2 text-sm font-normal text-primary bg-primary/10 px-2 py-0.5 rounded">
                  妙想搜索
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2">
              {newsSearchMode && (
                <Button variant="ghost" size="sm" onClick={exitNewsSearch}>
                  返回默认
                </Button>
              )}
              {!newsSearchMode && (
                <Link href="/market">
                  <Button variant="ghost" size="sm">
                    查看更多
                    <ArrowRight className="ml-1 w-4 h-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <Card className="mb-4">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索金融资讯，如：贵州茅台最新研报、人工智能板块新闻..."
                    value={newsQuery}
                    onChange={(e) => setNewsQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleNewsSearchSubmit()}
                    className="pl-10"
                  />
                </div>
                <Button
                  onClick={handleNewsSearchSubmit}
                  disabled={newsSearching || !newsQuery.trim()}
                  size="default"
                >
                  {newsSearching ? (
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4 mr-1" />
                  )}
                  搜索
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {newsQuickQueries.map((q) => (
                  <Button
                    key={q.label}
                    variant="outline"
                    size="sm"
                    className="text-xs h-7"
                    onClick={() => handleQuickQuery(q.query)}
                    disabled={newsSearching}
                  >
                    {q.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {newsSearching ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="animate-pulse space-y-2">
                      <div className="h-4 bg-muted rounded w-full" />
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : displayNews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayNews.map((item: any, idx: number) => {
                const TypeIcon = typeIconMap[item.type] || Newspaper
                return (
                  <Card key={item.id || item.title || idx} className="hover:shadow-md transition-shadow cursor-pointer group">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 p-1.5 rounded bg-primary/10 text-primary shrink-0">
                          <TypeIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium line-clamp-2 mb-1.5 group-hover:text-primary transition-colors">
                            {item.title}
                          </h3>
                          {item.content && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                              {item.content.slice(0, 120)}
                            </p>
                          )}
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <div className="flex items-center gap-2">
                              {item.type && (
                                <span className="px-1.5 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-medium">
                                  {item.type}
                                </span>
                              )}
                              <span>{item.source}</span>
                              {item.entityName && (
                                <span className="text-primary/70">{item.entityName}</span>
                              )}
                            </div>
                            <span>
                              {item.date
                                ? item.date.split(' ')[0] || item.date
                                : item.publishTime
                                  ? new Date(item.publishTime).toLocaleString('zh-CN', {
                                      month: 'numeric',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : ''}
                            </span>
                          </div>
                          {item.secuList && item.secuList.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {item.secuList.slice(0, 3).map((s: any, si: number) => (
                                <Link
                                  key={si}
                                  href={`/market/stock/${s.code}`}
                                  className="text-[10px] px-1.5 py-0.5 bg-muted rounded hover:bg-primary/10 hover:text-primary transition-colors"
                                >
                                  {s.name}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="animate-pulse space-y-2">
                      <div className="h-4 bg-muted rounded w-full" />
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
          ⚠️ 免责声明：本平台仅供学习和研究使用，不构成任何投资建议。股市有风险，入市需谨慎。
        </div>
      </div>
    </div>
  )
}
