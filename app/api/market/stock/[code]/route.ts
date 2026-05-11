import { NextRequest, NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params
    const stockDetail = await dataCollector.getStockDetail(code)
    
    return NextResponse.json({
      success: true,
      data: stockDetail,
      timestamp: Date.now(),
    })
  } catch (error) {
    console.error('获取股票详情失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '获取股票详情失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
