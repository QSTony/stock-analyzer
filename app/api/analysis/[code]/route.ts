import { NextRequest, NextResponse } from 'next/server'
import { dataCollector } from '@/services/data-collector'
import { generateAnalysisReport, type AnalysisReport } from '@/services/stock-analysis'
import { getMXFinancialData } from '@/services/mx-api'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params

    if (!code) {
      return NextResponse.json(
        { success: false, error: '缺少股票代码参数' },
        { status: 400 }
      )
    }

    const [stockDetail, klineData] = await Promise.all([
      dataCollector.getStockDetail(code).catch(() => null),
      dataCollector.getKlineData(code, 'daily', 250).catch(() => []),
    ])

    if (!stockDetail || !klineData || klineData.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `无法获取股票 ${code} 的数据`,
          message: '请检查股票代码是否正确',
        },
        { status: 404 }
      )
    }

    const fundamentalData: Record<string, any> = {
      pe: stockDetail.pe || undefined,
      pb: stockDetail.pb || undefined,
      marketCap: stockDetail.totalMarketCap / 100000000 || undefined,
    }

    try {
      const mxFnData = await getMXFinancialData(code, stockDetail.name)
      if (mxFnData) {
        const round2 = (v: number) => Math.round(v * 100) / 100
        fundamentalData.roe = mxFnData.roe ? round2(mxFnData.roe) : undefined
        fundamentalData.grossMargin = mxFnData.grossMargin ? round2(mxFnData.grossMargin) : undefined
        fundamentalData.netMargin = mxFnData.netMargin ? round2(mxFnData.netMargin) : undefined
        fundamentalData.debtRatio = mxFnData.debtRatio ? round2(mxFnData.debtRatio) : undefined
        fundamentalData.revenueGrowth = mxFnData.revenueGrowth ? round2(mxFnData.revenueGrowth) : undefined
        fundamentalData.profitGrowth = mxFnData.profitGrowth ? round2(mxFnData.profitGrowth) : undefined
        fundamentalData.eps = mxFnData.eps ? round2(mxFnData.eps) : undefined
      }
    } catch (error) {
      console.error('妙想API获取财务数据失败，使用基础数据:', error)
    }

    const report = generateAnalysisReport(
      code,
      stockDetail.name,
      klineData as any,
      fundamentalData
    )

    return NextResponse.json({
      success: true,
      data: report,
      timestamp: Date.now(),
    })
  } catch (error) {
    console.error('生成分析报告失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '生成分析报告失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 500 }
    )
  }
}
