import { NextRequest, NextResponse } from 'next/server'
import { executeScreener, type ScreenerRequest } from '@/services/screener-engine'

export async function POST(request: NextRequest) {
  try {
    const body: ScreenerRequest = await request.json()

    if (!body.strategy && !body.conditions?.length && !body.mxKeyword) {
      return NextResponse.json(
        {
          success: false,
          error: '请选择内置策略、配置自定义条件或输入妙想选股关键词',
        },
        { status: 400 }
      )
    }

    const screenerRequest: ScreenerRequest = {
      strategy: body.strategy || 'quality',
      conditions: body.conditions,
      logic: body.logic || 'AND',
      sortBy: body.sortBy || 'score',
      sortOrder: body.sortOrder || 'desc',
      limit: Math.min(body.limit || 30, 100),
      mxKeyword: body.mxKeyword,
    }

    const result = await executeScreener(screenerRequest)

    return NextResponse.json({
      success: true,
      ...result,
      strategy: screenerRequest.mxKeyword ? 'mx-smart' : screenerRequest.strategy,
      timestamp: Date.now(),
    })
  } catch (error) {
    console.error('执行选股失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '执行选股失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}

export async function GET() {
  const strategies = [
    {
      id: 'value',
      name: '价值投资策略',
      description: '低PE、低PB、高ROE的优质标的',
      conditions: ['PE < 15', 'PB < 2.5', 'ROE ≥ 10%', '负债率 ≤ 60%'],
      suitableFor: '稳健型投资者',
    },
    {
      id: 'growth',
      name: '成长投资策略',
      description: '高营收增长、高净利润增长的潜力股',
      conditions: ['营收增长 > 20%', '利润增长 > 25%', '毛利率 > 25%'],
      suitableFor: '积极型投资者',
    },
    {
      id: 'trend',
      name: '趋势投资策略',
      description: '均线多头、MACD金叉的趋势股',
      conditions: ['均线多头排列', 'MACD金叉', '当日上涨', '成交活跃'],
      suitableFor: '技术分析派投资者',
    },
    {
      id: 'quality',
      name: '质量投资策略',
      description: '高ROE、高毛利率、低负债率',
      conditions: ['ROE ≥ 15%', '毛利率 > 30%', '负债率 < 50%'],
      suitableFor: '价值成长兼顾的投资者',
    },
    {
      id: 'dividend',
      name: '高股息策略',
      description: '高股息率、稳定分红的蓝筹股',
      conditions: ['PE < 20', 'PB < 3', 'ROE ≥ 8%', '负债率 ≤ 65%'],
      suitableFor: '追求稳定现金流的投资者',
    },
  ]

  return NextResponse.json({
    success: true,
    data: strategies,
  })
}
