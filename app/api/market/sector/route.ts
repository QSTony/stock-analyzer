import { NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'

export async function GET() {
  try {
    const sectorData = await dataCollector.getSectorData()
    
    return NextResponse.json({
      success: true,
      data: sectorData,
      count: sectorData.length,
      timestamp: Date.now(),
    })
  } catch (error) {
    console.error('获取板块数据失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '获取板块数据失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
