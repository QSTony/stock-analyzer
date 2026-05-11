'use client'

import { useState, useMemo } from 'react'
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { KlineData } from '@/types/market'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Maximize2, Minimize2 } from 'lucide-react'

interface KlineChartProps {
  data: KlineData[]
  height?: number
  showMA?: boolean
  showVolume?: boolean
  period?: 'daily' | 'weekly' | 'monthly'
  onPeriodChange?: (period: 'daily' | 'weekly' | 'monthly') => void
}

export function KlineChart({
  data,
  height = 500,
  showMA = true,
  showVolume = true,
  period = 'daily',
  onPeriodChange,
}: KlineChartProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [activeTooltipIndex, setActiveTooltipIndex] = useState<number | null>(null)

  const chartData = useMemo(() => {
    if (!data || data.length === 0) return []

    return data.map((item) => ({
      ...item,
      date: item.date.slice(5), // 只显示月-日
      isUp: item.close >= item.open,
      body: Math.abs(item.close - item.open),
      upperShadow: item.high - Math.max(item.open, item.close),
      lowerShadow: Math.min(item.open, item.close) - item.low,
    }))
  }, [data])

  if (!data || data.length === 0) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-muted/20 rounded-lg',
          isFullscreen ? 'fixed inset-0 z-50 bg-background' : ''
        )}
        style={{ height }}
      >
        <div className="text-center text-muted-foreground">
          <p className="text-lg">暂无K线数据</p>
          <p className="text-sm mt-1">请选择股票代码查看</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('relative', isFullscreen && 'fixed inset-0 z-50 bg-background p-8')}>
      {/* 控制栏 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex space-x-2">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <Button
              key={p}
              variant={period === p ? 'default' : 'outline'}
              size="sm"
              onClick={() => onPeriodChange?.(p)}
            >
              {p === 'daily' ? '日K' : p === 'weekly' ? '周K' : '月K'}
            </Button>
          ))}
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsFullscreen(!isFullscreen)}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* K线图 */}
      <ResponsiveContainer width="100%" height={showVolume ? height * 0.7 : height}>
        <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            interval="preserveStartEnd"
          />
          <YAxis
            yAxisId="price"
            domain={['auto', 'auto']}
            tick={{ fontSize: 12 }}
            width={70}
            tickFormatter={(value) => value.toFixed(2)}
          />

          {/* K线蜡烛图 */}
          <Bar
            yAxisId="price"
            dataKey="body"
            fill="#888888"
            barSize={6}
            shape={(props: any) => {
              const { x, y, width, height, payload } = props
              if (!payload) return <g />

              const upperHeight = (payload.upperShadow / (data[0]?.high || 1)) * height * 10
              const lowerHeight = (payload.lowerShadow / (data[0]?.high || 1)) * height * 10
              const bodyY = y + (payload.isUp ? 0 : 0)

              return (
                <g>
                  <line
                    x1={x + width / 2}
                    y1={y - upperHeight}
                    x2={x + width / 2}
                    y2={bodyY}
                    stroke={payload.isUp ? '#10b981' : '#ef4444'}
                    strokeWidth={1}
                  />
                  <rect
                    x={x}
                    y={bodyY}
                    width={width}
                    height={Math.max(height, 1)}
                    fill={payload.isUp ? '#10b981' : '#ef4444'}
                  />
                  <line
                    x1={x + width / 2}
                    y1={bodyY + height}
                    x2={x + width / 2}
                    y2={bodyY + height + lowerHeight}
                    stroke={payload.isUp ? '#10b981' : '#ef4444'}
                    strokeWidth={1}
                  />
                </g>
              )
            }}
          />

          {/* MA均线 */}
          {showMA && (
            <>
              <Line
                type="monotone"
                dataKey="ma5"
                stroke="#f59e0b"
                dot={false}
                strokeWidth={1}
                yAxisId="price"
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="ma10"
                stroke="#3b82f6"
                dot={false}
                strokeWidth={1}
                yAxisId="price"
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="ma20"
                stroke="#a855f7"
                dot={false}
                strokeWidth={1}
                yAxisId="price"
                connectNulls={false}
              />
            </>
          )}

          {/* 当前价格线 */}
          {chartData.length > 0 && (
            <ReferenceLine
              yAxisId="price"
              y={chartData[chartData.length - 1].close}
              stroke="#ef4444"
              strokeDasharray="5 5"
              label={{
                value: chartData[chartData.length - 1].close.toFixed(2),
                position: 'right',
                fill: '#ef4444',
                fontSize: 12,
              }}
            />
          )}

          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const data = payload[0].payload as any
              setActiveTooltipIndex(payload[0].payload?.index || null)
              
              return (
                <div className="bg-popover border rounded-lg p-3 shadow-lg min-w-[200px]">
                  <p className="font-semibold mb-2">{data.date}</p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">开盘:</span>
                      <span className="font-mono">{data.open?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">收盘:</span>
                      <span className={cn('font-mono font-bold', data.isUp ? 'text-emerald-500' : 'text-red-500')}>
                        {data.close?.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">最高:</span>
                      <span className="font-mono text-red-500">{data.high?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">最低:</span>
                      <span className="font-mono text-emerald-500">{data.low?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">成交量:</span>
                      <span className="font-mono">{(data.volume / 10000).toFixed(0)}万</span>
                    </div>
                    {showMA && data.ma5 && (
                      <>
                        <hr className="my-1" />
                        <div className="flex justify-between">
                          <span style={{ color: '#f59e0b' }}>MA5:</span>
                          <span className="font-mono" style={{ color: '#f59e0b' }}>{data.ma5.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: '#3b82f6' }}>MA10:</span>
                          <span className="font-mono" style={{ color: '#3b82f6' }}>{data.ma10?.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: '#a855f7' }}>MA20:</span>
                          <span className="font-mono" style={{ color: '#a855f7' }}>{data.ma20?.toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* 成交量 */}
      {showVolume && (
        <ResponsiveContainer width="100%" height={height * 0.25}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis
              yAxisId="volume"
              tick={{ fontSize: 12 }}
              width={60}
              tickFormatter={(value) => `${(value / 10000).toFixed(0)}万`}
            />
            <Bar
              yAxisId="volume"
              dataKey="volume"
              fill="rgba(16, 185, 129, 0.5)"
              barSize={6}
              shape={(props: any) => {
                const { x, y, width, height, payload } = props
                if (!payload) return <g />
                return (
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    fill={payload.isUp ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)'}
                  />
                )
              }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const data = payload[0].payload as any
                return (
                  <div className="bg-popover border rounded-lg p-2 shadow-lg">
                    <p className="text-xs">{data.date}</p>
                    <p className="text-xs font-mono">成交量: {(data.volume / 10000).toFixed(0)}万</p>
                  </div>
                )
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      {/* 图例 */}
      {showMA && (
        <div className="flex items-center justify-center space-x-6 mt-4 text-sm">
          <div className="flex items-center">
            <div className="w-4 h-0.5 bg-[#f59e0b] mr-2" />
            <span>MA5</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-0.5 bg-[#3b82f6] mr-2" />
            <span>MA10</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-0.5 bg-[#a855f7] mr-2" />
            <span>MA20</span>
          </div>
        </div>
      )}

      {/* 全屏关闭按钮 */}
      {isFullscreen && (
        <button
          onClick={() => setIsFullscreen(false)}
          className="absolute top-4 right-4 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          关闭全屏
        </button>
      )}
    </div>
  )
}
