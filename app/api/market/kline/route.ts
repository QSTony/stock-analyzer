import { NextRequest, NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code') || ''
    const period = (searchParams.get('period') as 'daily' | 'weekly' | 'monthly') || 'daily'
    const limit = parseInt(searchParams.get('limit') || '250')

    if (!code) {
      return NextResponse.json(
        { success: false, error: '缺少股票代码参数' },
        { status: 400 }
      )
    }

    const klineData = await dataCollector.getKlineData(code, period, limit)
    
    return NextResponse.json({
      success: true,
      data: klineData,
      count: klineData.length,
    })
  } catch (error) {
    console.error('获取K线数据失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '获取K线数据失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
