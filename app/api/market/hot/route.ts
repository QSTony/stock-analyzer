import { NextRequest, NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') as 'up' | 'down' | 'volume' | 'turnover' || 'up'
    const limit = parseInt(searchParams.get('limit') || '20')

    const hotStocks = await dataCollector.getHotStocks(type, limit)
    
    return NextResponse.json({
      success: true,
      data: hotStocks,
      count: hotStocks.length,
    })
  } catch (error) {
    console.error('获取热门股票失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '获取热门股票失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
