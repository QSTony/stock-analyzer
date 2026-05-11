import { NextRequest, NextResponse } from 'next/server'
import { mxNewsSearch } from '@/services/mx-api'
import { dataCollector } from '@/services/data-collector'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const limit = parseInt(searchParams.get('limit') || '10')

    if (query && process.env.MX_APIKEY) {
      const mxNews = await mxNewsSearch(query)
      if (mxNews.length > 0) {
        return NextResponse.json({
          success: true,
          data: mxNews.slice(0, limit),
          count: Math.min(mxNews.length, limit),
          source: 'mx',
        })
      }
    }

    const news = await dataCollector.getNews(limit)
    return NextResponse.json({
      success: true,
      data: news,
      count: news.length,
      source: 'eastmoney',
    })
  } catch (error) {
    console.error('获取资讯失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '获取资讯失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
