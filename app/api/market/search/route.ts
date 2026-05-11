import { NextRequest, NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''

    if (!query || query.trim().length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
      })
    }

    const results = await dataCollector.searchStocks(query.trim(), 20)

    return NextResponse.json({
      success: true,
      data: results,
      count: results.length,
    })
  } catch (error) {
    console.error('搜索股票失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '搜索股票失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
