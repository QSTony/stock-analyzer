import { NextRequest, NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { codes } = body as { codes: string[] }

    if (!codes || !Array.isArray(codes) || codes.length === 0) {
      return NextResponse.json({ success: true, data: {} })
    }

    const priceMap = await dataCollector.getBatchPrices(codes)

    const data: Record<string, number> = {}
    for (const [code, price] of priceMap) {
      data[code] = price
    }

    return NextResponse.json({
      success: true,
      data,
      count: Object.keys(data).length,
    })
  } catch (error) {
    console.error('获取实时价格失败:', error)
    return NextResponse.json(
      { success: false, error: '获取实时价格失败' },
      { status: 500 }
    )
  }
}
