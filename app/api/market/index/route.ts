import { NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function GET() {
  try {
    const indexData = await dataCollector.getIndexData()
    
    return NextResponse.json({
      success: true,
      data: indexData,
      timestamp: Date.now(),
      updateTime: new Date().toLocaleString('zh-CN'),
    })
  } catch (error) {
    console.error('获取指数数据失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '获取指数数据失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
