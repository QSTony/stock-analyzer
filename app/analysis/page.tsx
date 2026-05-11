'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  LineChart as ChartIcon,
  Target,
  Brain,
  AlertTriangle,
  Search,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function AnalysisPage() {
  const [stockCode, setStockCode] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleAnalysis = () => {
    if (!stockCode) return
    setIsAnalyzing(true)
    setTimeout(() => {
      window.location.href = `/analysis/${stockCode}`
    }, 1000)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">深度分析</h1>
          <p className="text-muted-foreground">
            多维度智能分析，提供基本面、技术面、资金面综合评估和投资建议
          </p>
        </div>

        {/* Stock Code Input */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4 max-w-2xl mx-auto">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="输入股票代码（如 600519）"
                  value={stockCode}
                  onChange={(e) => setStockCode(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAnalysis()}
                  className="pl-10 text-lg font-mono"
                />
              </div>
              <Button
                size="lg"
                onClick={handleAnalysis}
                disabled={!stockCode || isAnalyzing}
              >
                {isAnalyzing ? '分析中...' : '开始分析'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle>基本面分析</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• 财务健康度评分</li>
                <li>• 盈利能力分析</li>
                <li>• 估值水平评估</li>
                <li>• 成长性判断</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center mb-4">
                <ChartIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <CardTitle>技术面分析</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• MACD/KDJ/RSI 指标</li>
                <li>• 均线趋势识别</li>
                <li>• 技术形态检测</li>
                <li>• 量价关系分析</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center mb-4">
                <Brain className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <CardTitle>综合评分</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• 多因子模型评分</li>
                <li>• 投资评级建议</li>
                <li>• 风险提示</li>
                <li>• 目标价位预测</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Quick Examples */}
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">热门股票快速分析</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Disclaimer */}
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="p-4 text-center">
            <AlertTriangle className="w-5 h-5 inline mr-2 text-yellow-500" />
            <span className="text-sm text-muted-foreground">
              免责声明：本平台提供的分析结果仅供参考，不构成任何投资建议。股市有风险，入市需谨慎。
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
