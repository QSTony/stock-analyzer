'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from 'recharts'
import type { AnalysisReport } from '@/services/stock-analysis'
import { cn } from '@/lib/utils'
import {
  Star,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Activity,
  BarChart3,
  Target,
  Shield,
} from 'lucide-react'

interface AnalysisReportCardProps {
  report: AnalysisReport
}

export function AnalysisOverview({ report }: AnalysisReportCardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* 综合评分卡片 */}
      <Card className="lg:col-span-1">
        <CardContent className="p-8 text-center">
          <p className="text-sm text-muted-foreground mb-4">综合投资评分</p>
          <div className={cn(
            'inline-flex items-center justify-center w-32 h-32 rounded-full border-4 mb-4',
            report.ratingColor.includes('emerald') && 'border-emerald-500',
            report.ratingColor.includes('blue') && 'border-blue-500',
            report.ratingColor.includes('yellow') && 'border-yellow-500',
            report.ratingColor.includes('orange') && 'border-orange-500',
            report.ratingColor.includes('red') && 'border-red-500'
          )}>
            <span className={cn(
              'text-5xl font-bold font-mono',
              report.ratingColor.includes('emerald') && 'text-emerald-500',
              report.ratingColor.includes('blue') && 'text-blue-500',
              report.ratingColor.includes('yellow') && 'text-yellow-500',
              report.ratingColor.includes('orange') && 'text-orange-500',
              report.ratingColor.includes('red') && 'text-red-500'
            )}>
              {report.overallScore}
            </span>
          </div>
          <div className={cn(
            'inline-flex items-center px-4 py-2 rounded-full text-lg font-bold',
            report.ratingColor.includes('bg-emerald') && 'bg-emerald-500/10 text-emerald-600',
            report.ratingColor.includes('bg-blue') && 'bg-blue-500/10 text-blue-600',
            report.ratingColor.includes('bg-yellow') && 'bg-yellow-500/10 text-yellow-600',
            report.ratingColor.includes('bg-orange') && 'bg-orange-500/10 text-orange-600',
            report.ratingColor.includes('bg-red') && 'bg-red-500/10 text-red-600'
          )}>
            {report.rating === '强烈推荐' && <Star className="w-5 h-5 mr-1 fill-current" />}
            {report.rating}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            置信度: {report.confidence}% | 基于 {report.technical.patterns.length || 0} 个技术信号
          </p>
        </CardContent>
      </Card>

      {/* 三维评分雷达图 */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            多维度评分分析
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={[
              {
                subject: '基本面',
                score: Math.round(report.fundamental.score / 10),
                fullMark: 10,
              },
              {
                subject: '技术面',
                score: Math.round(report.technical.score / 10),
                fullMark: 10,
              },
              {
                subject: '资金面',
                score: Math.round(report.capital.score / 10),
                fullMark: 10,
              },
            ]}>
              <PolarGrid />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fontSize: 13 }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 10]}
                tick={{ fontSize: 11 }}
              />
              <Radar
                name="评分"
                dataKey="score"
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.3}
              />
            </RadarChart>
          </ResponsiveContainer>

          {/* 权重说明 */}
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{Math.round(report.fundamental.score)}</p>
              <p className="text-xs text-muted-foreground mt-1">基本面 (40%)</p>
              <p className="text-xs font-medium mt-1">{report.fundamental.healthRating}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-emerald-600">{Math.round(report.technical.score)}</p>
              <p className="text-xs text-muted-foreground mt-1">技术面 (35%)</p>
              <p className="text-xs font-medium mt-1">{report.technical.trend}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">{Math.round(report.capital.score)}</p>
              <p className="text-xs text-muted-foreground mt-1">资金面 (25%)</p>
              <p className="text-xs font-medium mt-1">{report.capital.capitalTrend}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function FundamentalAnalysisCard({ report }: AnalysisReportCardProps) {
  const f = report.fundamental

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center">
            <Shield className="w-5 h-5 mr-2 text-blue-500" />
            基本面分析
          </span>
          <span className={cn(
            'px-3 py-1 rounded-full text-sm font-medium',
            f.healthColor
          )}>
            {f.healthRating} ({f.score}/100)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-6">{f.summary}</p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {/* 盈利能力 */}
          <div>
            <h4 className="font-semibold mb-3 flex items-center">
              <Target className="w-4 h-4 mr-1 text-green-500" />
              盈利能力
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ROE:</span>
                <span className="font-mono font-semibold">{f.industryAverage.roe}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">评级:</span>
                <span>{f.roeRating}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">毛利率:</span>
                <span className="font-mono">{f.details?.grossMargin || '--'}%</span>
              </div>
              <div className="mt-2 bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-400 to-green-600"
                  style={{ width: `${f.profitabilityScore}%` }}
                />
              </div>
              <p className="text-xs text-right mt-1">{f.profitabilityScore}/100</p>
            </div>
          </div>

          {/* 偿债能力 */}
          <div>
            <h4 className="font-semibold mb-3 flex items-center">
              <Activity className="w-4 h-4 mr-1 text-orange-500" />
              偿债能力
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">资产负债率:</span>
                <span className="font-mono font-semibold">{f.details?.debtRatio || '--'}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">水平:</span>
                <span>{f.debtLevel}</span>
              </div>
              <div className="mt-2 bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-400 to-orange-600"
                  style={{ width: `${100 - f.solvencyScore}%` }}
                />
              </div>
              <p className="text-xs text-right mt-1">{f.solvencyScore}/100 (越低越好)</p>
            </div>
          </div>

          {/* 成长性 */}
          <div>
            <h4 className="font-semibold mb-3 flex items-center">
              <TrendingUp className="w-4 h-4 mr-1 text-blue-500" />
              成长能力
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">营收增长:</span>
                <span className="font-mono font-semibold text-green-600">
                  +{f.details?.revenueGrowth || '--'}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">利润增长:</span>
                <span className="font-mono font-semibold text-green-600">
                  +{f.details?.profitGrowth || '--'}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">评级:</span>
                <span>{f.growthRating || '--'}</span>
              </div>
              <div className="mt-2 bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
                  style={{ width: `${f.growthScore}%` }}
                />
              </div>
              <p className="text-xs text-right mt-1">{f.growthScore}/100</p>
            </div>
          </div>

          {/* 估值水平 */}
          <div>
            <h4 className="font-semibold mb-3 flex items-center">
              <BarChart3 className="w-4 h-4 mr-1 text-purple-500" />
              估值水平
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">PE:</span>
                <span className="font-mono">{f.details?.pe || '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">PE评级:</span>
                <span className={f.peLevel === '低估' ? 'text-green-600' : f.peLevel === '高估' ? 'text-red-600' : ''}>
                  {f.peLevel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">PB:</span>
                <span className="font-mono">{f.details?.pb || '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">PB评级:</span>
                <span className={f.pbLevel === '低估' ? 'text-green-600' : f.pbLevel === '高估' ? 'text-red-600' : ''}>
                  {f.pbLevel}
                </span>
              </div>
              <div className="mt-2 bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-400 to-purple-600"
                  style={{ width: `${f.valuationScore}%` }}
                />
              </div>
              <p className="text-xs text-right mt-1">{f.valuationScore}/100</p>
            </div>
          </div>
        </div>

        {/* 优势与劣势 */}
        {(f.strengths.length > 0 || f.weaknesses.length > 0) && (
          <div className="grid grid-cols-2 gap-6 mt-6 pt-6 border-t">
            <div>
              <h4 className="font-semibold mb-3 text-green-600 flex items-center">
                <CheckCircle className="w-4 h-4 mr-1" />
                核心优势
              </h4>
              <ul className="space-y-2">
                {f.strengths.map((strength, i) => (
                  <li key={i} className="text-sm flex items-start">
                    <span className="text-green-500 mr-2">•</span>
                    {strength}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-orange-600 flex items-center">
                <XCircle className="w-4 h-4 mr-1" />
                关注风险
              </h4>
              <ul className="space-y-2">
                {f.weaknesses.map((weakness, i) => (
                  <li key={i} className="text-sm flex items-start">
                    <span className="text-orange-500 mr-2">•</span>
                    {weakness}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function TechnicalAnalysisCard({ report }: AnalysisReportCardProps) {
  const t = report.technical

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center">
            <Activity className="w-5 h-5 mr-2 text-emerald-500" />
            技术面分析
          </span>
          <span className={cn(
            'px-3 py-1 rounded-full text-sm font-medium',
            t.trend === '强势' && 'bg-emerald-500/10 text-emerald-600',
            t.trend === '震荡偏强' && 'bg-blue-500/10 text-blue-600',
            t.trend === '震荡偏弱' && 'bg-yellow-500/10 text-yellow-600',
            t.trend === '弱势' && 'bg-orange-500/10 text-orange-600',
            t.trend === '超跌反弹' && 'bg-red-500/10 text-red-600'
          )}>
            {t.trend} ({t.score}/100)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          {/* 均线系统 */}
          <div>
            <h4 className="font-semibold mb-3 text-sm">均线系统</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">趋势</span>
                <span className={cn(
                  'font-medium px-2 py-0.5 rounded',
                  t.maTrend?.includes('多头') && 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  t.maTrend?.includes('空头') && 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                  !t.maTrend?.includes('多头') && !t.maTrend?.includes('空头') && 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                )}>
                  {t.maTrend}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">得分</span>
                <span className="font-mono">{t.maScore}/100</span>
              </div>
            </div>
          </div>

          {/* MACD */}
          <div>
            <h4 className="font-semibold mb-3 text-sm">MACD 指标</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">信号</span>
                <span className={cn(
                  'font-medium px-2 py-0.5 rounded',
                  t.macdSignal?.includes('金叉') && 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  t.macdSignal?.includes('死叉') && 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                  !t.macdSignal?.includes('金叉') && !t.macdSignal?.includes('死叉') && 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                )}>
                  {t.macdSignal}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">得分</span>
                <span className="font-mono">{t.macdScore}/100</span>
              </div>
            </div>
          </div>

          {/* KDJ */}
          <div>
            <h4 className="font-semibold mb-3 text-sm">KDJ 随机指标</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">位置</span>
                <span className={cn(
                  'font-medium px-2 py-0.5 rounded',
                  t.kdjPosition === '超买' && 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                  t.kdjPosition === '超卖' && 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  !['超买', '超卖'].includes(t.kdjPosition) && 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                )}>
                  {t.kdjPosition}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">得分</span>
                <span className="font-mono">{t.kdjScore}/100</span>
              </div>
            </div>
          </div>

          {/* RSI */}
          <div>
            <h4 className="font-semibold mb-3 text-sm">RSI 强弱指标</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">位置</span>
                <span className={cn(
                  'font-medium px-2 py-0.5 rounded',
                  t.rsiPosition?.includes('超买') && 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                  t.rsiPosition?.includes('超卖') && 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  !t.rsiPosition?.includes('超买') && !t.rsiPosition?.includes('超卖') && 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                )}>
                  {t.rsiPosition}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">RSI(6)</span>
                <span className="font-mono">{report.keyMetrics.rsiValue?.toFixed(1) || '--'}</span>
              </div>
            </div>
          </div>

          {/* BOLL */}
          <div>
            <h4 className="font-semibold mb-3 text-sm">布林带 BOLL</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">位置</span>
                <span className={cn(
                  'font-medium px-2 py-0.5 rounded',
                  t.bollPosition === '上轨上方' && 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                  t.bollPosition === '下轨下方' && 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  t.bollPosition === '通道内' && 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                )}>
                  {t.bollPosition}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">得分</span>
                <span className="font-mono">{t.bollScore}/100</span>
              </div>
            </div>
          </div>
        </div>

        {/* 技术形态信号 */}
        {t.patterns.length > 0 && (
          <div className="mt-6 pt-6 border-t">
            <h4 className="font-semibold mb-3 flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2 text-yellow-500" />
              检测到的技术形态
            </h4>
            <div className="flex flex-wrap gap-2">
              {t.patterns.map((pattern, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                >
                  {pattern}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function InvestmentSuggestionCard({ report }: AnalysisReportCardProps) {
  return (
    <Card className="mb-6 border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Star className="w-5 h-5 mr-2 text-yellow-500" />
          投资建议
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-base leading-relaxed mb-6">{report.suggestion}</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-1">建议操作</p>
            <p className="font-semibold">
              {report.overallScore >= 7 ? '积极关注' : 
               report.overallScore >= 5 ? '谨慎持有' :
               report.overallScore >= 3 ? '逢高减仓' : '暂时回避'}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-1">适合投资者</p>
            <p className="font-semibold">
              {report.fundamental.score >= 70 ? '价值型' : 
               report.technical.score >= 65 ? '技术派' : '综合型'}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-1">持有周期</p>
            <p className="font-semibold">
              {report.overallScore >= 7 ? '中长期' : 
               report.overallScore >= 5 ? '短期波段' : '观望为主'}
            </p>
          </div>
        </div>

        {report.risks.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-semibold mb-2 text-red-600 flex items-center">
              <AlertTriangle className="w-4 h-4 mr-1" />
              风险提示
            </h4>
            <ul className="space-y-1">
              {report.risks.map((risk, i) => (
                <li key={i} className="text-sm text-red-600 flex items-start">
                  <span className="mr-2">⚠️</span>
                  {risk}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 pt-4 border-t text-xs text-muted-foreground text-center">
          ⚠️ 免责声明：本分析结果仅供参考，不构成任何投资建议。股市有风险，入市需谨慎。
        </div>
      </CardContent>
    </Card>
  )
}
