'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Loader2,
  Wallet,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import useSWR from 'swr'
import axios from 'axios'
import type { AnalysisReport } from '@/services/stock-analysis'
import { buyStock, addPrediction } from '@/services/portfolio-service'
import {
  AnalysisOverview,
  FundamentalAnalysisCard,
  TechnicalAnalysisCard,
  InvestmentSuggestionCard,
} from '@/components/analysis/report-cards'

const fetcher = (url: string) => axios.get(url).then((res) => res.data)

export default function AnalysisDetailPage() {
  const params = useParams()
  const router = useRouter()
  const code = params.code as string
  const [inputCode, setInputCode] = useState(code)

  const { data, error, isLoading, mutate } = useSWR(
    code ? `/api/analysis/${code}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 300000,
    }
  )

  const report: AnalysisReport | null = data?.data || null

  // 添加到浏览历史
  useEffect(() => {
    if (report) {
      const history = JSON.parse(localStorage.getItem('browseHistory') || '[]')
      const newHistory = [
        { code: report.stockCode, name: report.stockName, viewedAt: new Date().toISOString() },
        ...history.filter((h: any) => h.code !== code),
      ].slice(0, 100)
      localStorage.setItem('browseHistory', JSON.stringify(newHistory))
    }
  }, [report, code])

  const handleSearch = () => {
    if (inputCode && inputCode !== code) {
      router.push(`/analysis/${inputCode}`)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* 返回按钮 */}
        <Link href="/analysis" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4 mr-1" />
          返回分析中心
        </Link>

        {/* 搜索栏 */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 max-w-2xl">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="输入股票代码（如 600519）进行分析..."
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10 font-mono"
              />
            </div>
            <Button onClick={handleSearch}>
              分析股票
            </Button>
          </div>
        </div>

        {/* 加载状态 */}
        {isLoading && (
          <div className="text-center py-20">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium">正在生成分析报告...</p>
            <p className="text-sm text-muted-foreground mt-2">
              正在计算技术指标、评估基本面、综合评分中
            </p>
          </div>
        )}

        {/* 错误状态 */}
        {error && (
          <Card>
            <CardContent className="py-20 text-center">
              <p className="text-lg font-medium text-red-500 mb-2">分析失败</p>
              <p className="text-sm text-muted-foreground mb-4">
                无法获取股票 {code} 的数据，请检查股票代码是否正确
              </p>
              <Button variant="outline" onClick={() => mutate()}>
                <RefreshCw className="w-4 h-4 mr-1" />
                重试
              </Button>
            </CardContent>
          </Card>
        )}

        {/* 分析报告 */}
        {report && !isLoading && (
          <>
            {/* 股票标题 */}
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold flex items-center">
                  {report.stockName}
                  <span className="ml-3 text-xl font-mono font-normal text-muted-foreground">
                    ({report.stockCode})
                  </span>
                </h1>
                <p className="text-sm text-muted-foreground mt-2">
                  报告时间: {report.reportTime} | 置信度: {report.confidence}%
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => mutate()}
                  disabled={isLoading}
                >
                  <RefreshCw className={`w-4 h-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
                  刷新报告
                </Button>
                <Link href={`/market/stock/${code}`}>
                  <Button variant="outline" size="sm">
                    查看行情
                  </Button>
                </Link>
              </div>
            </div>

            {/* 综合评分概览 */}
            <AnalysisOverview report={report} />

            {/* 基本面分析 */}
            <FundamentalAnalysisCard report={report} />

            {/* 技术面分析 */}
            <TechnicalAnalysisCard report={report} />

            {/* 投资建议 */}
            <InvestmentSuggestionCard report={report} />

            {/* 快速操作 */}
            <div className="mt-8 flex flex-wrap gap-4 justify-center">
              <Link href={`/market/stock/${code}`}>
                <Button size="lg" className="min-w-[200px]">
                  查看K线图详情
                </Button>
              </Link>
              <Button
                variant="outline"
                size="lg"
                className="min-w-[200px]"
                onClick={() => {
                  const watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]')
                  if (!watchlist.find((w: any) => w.code === code)) {
                    watchlist.push({
                      code: report.stockCode,
                      name: report.stockName,
                      addedAt: new Date().toISOString(),
                    })
                    localStorage.setItem('watchlist', JSON.stringify(watchlist))
                    alert(`已将 ${report.stockName} 添加到自选股`)
                  } else {
                    alert(`${report.stockName} 已在自选股中`)
                  }
                }}
              >
                ⭐ 加入自选股
              </Button>
              <Button
                size="lg"
                className="min-w-[200px] bg-red-500 hover:bg-red-600 text-white"
                onClick={() => {
                  const price = report.keyMetrics.pe && report.keyMetrics.pb ? 0 : 0
                  const detailRes = fetch(`/api/market/stock/${code}`).then(r => r.json()).then(d => {
                    if (d.success && d.data?.price > 0) {
                      addPrediction(code, report.stockName, report.overallScore, report.rating, d.data.price, 'analysis')
                      const result = buyStock(code, report.stockName, d.data.price, 100, {
                        analysisScore: report.overallScore,
                        analysisRating: report.rating,
                        source: 'analysis',
                      })
                      alert(result.message + (result.success ? `\n已记录分析预测（${report.rating}），可在模拟炒股页面追踪` : ''))
                    } else {
                      alert('无法获取当前价格，请稍后重试')
                    }
                  })
                }}
              >
                <Wallet className="w-5 h-5 mr-1" />
                模拟买入 1手
              </Button>
              <Link href="/trading">
                <Button variant="outline" size="lg" className="min-w-[200px]">
                  <Wallet className="w-5 h-5 mr-1" />
                  模拟炒股
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
