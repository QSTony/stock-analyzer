import axios from 'axios'
import iconv from 'iconv-lite'
import type { IndexData, StockDetail, KlineData, SectorData, NewsItem } from '@/types/market'
import {
  isMXAvailable,
  getMXIndexData,
  getMXStockDetail,
  getMXKlineData,
  getMXFinancialData,
  getMXSectorData,
  getMXHotStocks,
} from '@/services/mx-api'

const https = require('https')
const http = require('http')

const ipv4Agent = new https.Agent({ family: 4 })
const ipv4HttpAgent = new http.Agent({ family: 4 })

const EASTMONEY_LIST_API = 'https://push2.eastmoney.com/api/qt/clist/get'
const EASTMONEY_KLINE_API = 'https://push2his.eastmoney.com/api/qt/stock/kline/get'
const EASTMONEY_DETAIL_API = 'https://push2.eastmoney.com/api/qt/stock/get'
const EASTMONEY_SEARCH_API = 'https://searchapi.eastmoney.com/api/suggest/get'
const SINA_HQ_API = 'https://hq.sinajs.cn/list='

const emHttp = axios.create({
  timeout: 15000,
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Referer: 'https://quote.eastmoney.com/',
    Accept: 'application/json, text/plain, */*',
  },
  httpsAgent: ipv4Agent,
  httpAgent: ipv4HttpAgent,
})

async function fetchWithRetry(
  url: string,
  params: Record<string, string>,
  retries = 2
): Promise<any> {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await emHttp.get(url, {
        params,
        timeout: 15000,
      })
      return response.data
    } catch (error: any) {
      const code = error?.code || ''
      if (
        i < retries &&
        (code === 'ECONNRESET' ||
          code === 'ETIMEDOUT' ||
          code === 'ECONNREFUSED' ||
          code === 'ERR_NETWORK')
      ) {
        await new Promise((resolve) => setTimeout(resolve, 1500 * (i + 1)))
        continue
      }
      throw error
    }
  }
}

function normalizeCode(code: string): string {
  return code.replace(/^(sh|sz|SH|SZ)/, '')
}

function getSecid(rawCode: string): string {
  const code = normalizeCode(rawCode)
  return code.startsWith('6') || code.startsWith('9') ? `1.${code}` : `0.${code}`
}

function getSinaCode(rawCode: string): string {
  const code = normalizeCode(rawCode)
  const prefix = code.startsWith('6') || code.startsWith('9') ? 'sh' : 'sz'
  return `${prefix}${code}`
}

async function fetchSinaHQ(codes: string[]): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>()
  try {
    const response = await emHttp.get(`${SINA_HQ_API}${codes.join(',')}`, {
      timeout: 10000,
      responseType: 'arraybuffer',
      headers: {
        Referer: 'https://finance.sina.com.cn/',
      },
    })
    const text = iconv.decode(Buffer.from(response.data), 'gbk')
    const lines = text.split('\n').filter((l: string) => l.includes('="'))
    for (const line of lines) {
      const match = line.match(/hq_str_(\w+)="(.+)"/)
      if (match) {
        result.set(match[1], match[2].split(','))
      }
    }
  } catch (e) {
    console.error('新浪行情获取失败:', e)
  }
  return result
}

const INDEX_CODES = [
  { code: '1.000001', name: '上证指数', short: 'sh000001' },
  { code: '0.399001', name: '深证成指', short: 'sz399001' },
  { code: '0.399006', name: '创业板指', short: 'sz399006' },
  { code: '1.000688', name: '科创50', short: 'sh000688' },
  { code: '1.000016', name: '上证50', short: 'sh000016' },
  { code: '1.000905', name: '中证500', short: 'sh000905' },
  { code: '0.399300', name: '国证1000', short: 'sz399300' },
  { code: '0.399673', name: '创业板50', short: 'sz399673' },
]

class DataCollectorService {
  private cache = new Map<string, { data: any; timestamp: number; duration: number }>()
  private cacheCleanupInterval: NodeJS.Timeout | null = null
  private static readonly MAX_CACHE_SIZE = 200

  constructor() {
    this.cacheCleanupInterval = setInterval(() => {
      const now = Date.now()
      for (const [key, entry] of this.cache) {
        if (now - entry.timestamp > entry.duration) {
          this.cache.delete(key)
        }
      }
    }, 60000)
  }

  private setCache(key: string, data: any, duration = 15000): void {
    if (this.cache.size >= DataCollectorService.MAX_CACHE_SIZE) {
      const oldest = [...this.cache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp)
      for (let i = 0; i < Math.min(50, oldest.length); i++) {
        this.cache.delete(oldest[i][0])
      }
    }
    this.cache.set(key, { data, timestamp: Date.now(), duration })
  }

  private getCache(key: string): any | null {
    const cached = this.cache.get(key)
    if (!cached) return null
    if (Date.now() - cached.timestamp > cached.duration) {
      this.cache.delete(key)
      return null
    }
    return cached.data
  }

  async getIndexData(): Promise<IndexData[]> {
    const cacheKey = 'index_data'
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    try {
      const mxData = await getMXIndexData()
      if (mxData && mxData.length > 0) {
        const results: IndexData[] = mxData.map((item) => {
          const changePercent = Math.round(item.changePercent * 1000) / 1000
          const change = changePercent !== 0 && item.price > 0
            ? Math.round(item.price * changePercent / (100 + changePercent) * 100) / 100
            : item.change
          return {
            code: item.code,
            name: item.name,
            price: item.price,
            change,
            changePercent,
            volume: item.volume,
            amount: item.amount,
            high: 0,
            low: 0,
            open: 0,
            preClose: item.price - change,
          }
        })
        this.setCache(cacheKey, results, 15000)
        return results
      }
    } catch (error) {
      console.error('妙想API获取指数数据失败，降级到东方财富:', error)
    }

    try {
      const secids = INDEX_CODES.map(i => i.code).join(',')
      const data = await fetchWithRetry(
        'https://push2.eastmoney.com/api/qt/ulist.np/get',
        {
          ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
          fltt: '2',
          invt: '2',
          fields: 'f1,f2,f3,f4,f5,f6,f7,f8,f12,f13,f14,f15,f16,f17,f18',
          secids,
          _: Date.now().toString(),
        }
      )

      if (data?.data?.diff) {
        const results: IndexData[] = data.data.diff.map((item: any) => {
          const price = parseFloat(item.f2) || 0
          const preClose = parseFloat(item.f18) || 0
          const change = parseFloat(item.f4) || 0
          const changePercent = parseFloat(item.f3) || 0
          const marketCode = item.f13 === 1 ? 'sh' : 'sz'
          const code = `${marketCode}${item.f12}`

          return {
            code,
            name: item.f14 || '',
            price,
            change,
            changePercent,
            volume: parseInt(item.f5) || 0,
            amount: parseFloat(item.f6) || 0,
            high: parseFloat(item.f15) || 0,
            low: parseFloat(item.f16) || 0,
            open: parseFloat(item.f17) || 0,
            preClose,
          }
        })

        if (results.length > 0) {
          this.setCache(cacheKey, results, 15000)
          return results
        }
      }

      return this.getIndexDataFallback()
    } catch (error) {
      console.error('获取指数数据失败，使用备用方案:', error)
      return this.getIndexDataFallback()
    }
  }

  private async getIndexDataFallback(): Promise<IndexData[]> {
    try {
      const sinaCodes = INDEX_CODES.map(i => i.short)
      const sinaData = await fetchSinaHQ(sinaCodes)

      if (sinaData.size > 0) {
        const results: IndexData[] = []
        for (const indexInfo of INDEX_CODES) {
          const parts = sinaData.get(indexInfo.short)
          if (!parts || parts.length < 32) continue

          const price = parseFloat(parts[3]) || 0
          const preClose = parseFloat(parts[2]) || 0
          const change = price - preClose
          const changePercent = preClose > 0 ? (change / preClose) * 100 : 0

          results.push({
            code: indexInfo.short,
            name: parts[0] || indexInfo.name,
            price,
            change,
            changePercent,
            volume: parseInt(parts[8]) || 0,
            amount: parseFloat(parts[9]) || 0,
            high: parseFloat(parts[4]) || 0,
            low: parseFloat(parts[5]) || 0,
            open: parseFloat(parts[1]) || 0,
            preClose,
          })
        }

        if (results.length > 0) {
          this.setCache('index_data', results, 15000)
          return results
        }
      }
    } catch (e) {
      console.error('新浪指数数据也失败:', e)
    }

    return this.getStaticIndexData()
  }

  private getStaticIndexData(): IndexData[] {
    return [
      { code: 'sh000001', name: '上证指数', price: 0, change: 0, changePercent: 0, volume: 0, amount: 0, high: 0, low: 0, open: 0, preClose: 0 },
      { code: 'sz399001', name: '深证成指', price: 0, change: 0, changePercent: 0, volume: 0, amount: 0, high: 0, low: 0, open: 0, preClose: 0 },
      { code: 'sz399006', name: '创业板指', price: 0, change: 0, changePercent: 0, volume: 0, amount: 0, high: 0, low: 0, open: 0, preClose: 0 },
      { code: 'sh000688', name: '科创50', price: 0, change: 0, changePercent: 0, volume: 0, amount: 0, high: 0, low: 0, open: 0, preClose: 0 },
    ]
  }

  async getStockDetail(code: string): Promise<StockDetail> {
    const cacheKey = `stock_${code}`
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    try {
      const mxData = await getMXStockDetail(code)
      if (mxData && mxData.price > 0) {
        const result: StockDetail = {
          code: mxData.code,
          name: mxData.name,
          price: mxData.price,
          change: mxData.change,
          changePercent: mxData.changePercent,
          volume: mxData.volume,
          amount: mxData.amount,
          high: mxData.high,
          low: mxData.low,
          open: mxData.open,
          preClose: mxData.preClose,
          pe: mxData.pe,
          pb: mxData.pb,
          totalMarketCap: mxData.totalMarketCap,
          floatMarketCap: 0,
          turnover: mxData.turnover,
          sector: '',
          listDate: '',
        }
        this.setCache(cacheKey, result, 10000)
        return result
      }
    } catch (error) {
      console.error('妙想API获取股票详情失败，降级到东方财富:', error)
    }

    try {
      const secid = getSecid(code)
      const data = await fetchWithRetry(EASTMONEY_DETAIL_API, {
        ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
        fltt: '2',
        invt: '2',
        fields:
          'f43,f44,f45,f46,f47,f48,f50,f51,f52,f55,f57,f58,f60,f116,f117,f162,f167,f168,f169,f170,f171',
        secid,
        _: Date.now().toString(),
      })

      if (data?.data) {
        const d = data.data
        const price = parseFloat(d.f43) || 0
        const preClose = parseFloat(d.f60) || 0
        const change = price - preClose
        const changePercent =
          preClose > 0 ? (change / preClose) * 100 : parseFloat(d.f170) || 0

        const detail: StockDetail = {
          code,
          name: d.f58 || '',
          price,
          change,
          changePercent,
          volume: parseInt(d.f47) || 0,
          amount: parseFloat(d.f48) || 0,
          high: parseFloat(d.f44) || 0,
          low: parseFloat(d.f45) || 0,
          open: parseFloat(d.f46) || 0,
          preClose,
          turnover: parseFloat(d.f168) || 0,
          pe: parseFloat(d.f162) || 0,
          pb: parseFloat(d.f167) || 0,
          totalMarketCap: parseFloat(d.f116) || 0,
          floatMarketCap: parseFloat(d.f117) || 0,
          sector: '',
          listDate: '',
        }

        this.setCache(cacheKey, detail, 15000)
        return detail
      }

      throw new Error('无法解析股票数据')
    } catch (error) {
      console.error(`获取股票 ${code} 详情失败，尝试新浪:`, error)
      return this.getStockDetailFromSina(code)
    }
  }

  private async getStockDetailFromSina(code: string): Promise<StockDetail> {
    const sinaCode = getSinaCode(code)

    let pe = 0, pb = 0, totalMarketCap = 0, floatMarketCap = 0, turnover = 0

    try {
      const metricRes = await emHttp.get(
        'https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData',
        {
          params: { page: 1, num: 1, sort: 'symbol', asc: 1, node: 'hs_a', symbol: sinaCode, _s_r_a: 'auto' },
          timeout: 8000,
          headers: { Referer: 'https://finance.sina.com.cn/' },
        }
      )
      if (Array.isArray(metricRes.data) && metricRes.data.length > 0) {
        const m = metricRes.data[0]
        pe = parseFloat(m.per) || 0
        pb = parseFloat(m.pb) || 0
        totalMarketCap = (parseFloat(m.mktcap) || 0) * 10000
        floatMarketCap = (parseFloat(m.nmc) || 0) * 10000
        turnover = parseFloat(m.turnoverratio) || 0
      }
    } catch (e) {
      // ignore
    }

    const sinaData = await fetchSinaHQ([sinaCode])
    const parts = sinaData.get(sinaCode)

    if (!parts || parts.length < 32) {
      throw new Error(`无法获取股票 ${code} 的数据`)
    }

    const price = parseFloat(parts[3]) || 0
    const preClose = parseFloat(parts[2]) || 0
    const change = price - preClose
    const changePercent = preClose > 0 ? (change / preClose) * 100 : 0

    const detail: StockDetail = {
      code,
      name: parts[0] || '',
      price,
      change,
      changePercent,
      volume: parseInt(parts[8]) || 0,
      amount: parseFloat(parts[9]) || 0,
      high: parseFloat(parts[4]) || 0,
      low: parseFloat(parts[5]) || 0,
      open: parseFloat(parts[1]) || 0,
      preClose,
      turnover,
      pe,
      pb,
      totalMarketCap,
      floatMarketCap,
      sector: '',
      listDate: '',
    }

    this.setCache(`stock_${code}`, detail, 15000)
    return detail
  }

  async getKlineData(
    code: string,
    period: 'daily' | 'weekly' | 'monthly' = 'daily',
    limit: number = 250
  ): Promise<KlineData[]> {
    const cacheKey = `kline_${code}_${period}_${limit}`
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    if (period === 'daily') {
      try {
        const stockName = this.getCache(`stock_${code}`)?.name || ''
        const mxData = await getMXKlineData(code, stockName || code, limit)
        if (mxData && mxData.length > 0) {
          const results: KlineData[] = mxData.map((item, idx) => {
            const prevClose = idx > 0 ? mxData[idx - 1].close : item.open
            const change = item.close - prevClose
            const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0
            return {
              date: item.date,
              open: item.open,
              close: item.close,
              high: item.high,
              low: item.low,
              volume: item.volume,
              amount: item.amount,
              change: Math.round(change * 100) / 100,
              changePercent: Math.round(changePercent * 100) / 100,
              turnover: 0,
            }
          })
          this.calculateMA(results)
          this.setCache(cacheKey, results, 30000)
          return results
        }
      } catch (error) {
        console.error('妙想API获取K线数据失败，降级到东方财富:', error)
      }
    }

    try {
      const secid = getSecid(code)
      const klt = period === 'daily' ? 101 : period === 'weekly' ? 102 : 103

      const data = await fetchWithRetry(EASTMONEY_KLINE_API, {
        fields1: 'f1,f2,f3,f4,f5,f6',
        fields2: 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61',
        klt: klt.toString(),
        fqt: '1',
        end: '20500101',
        lmt: limit.toString(),
        ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
        secid,
        _: Date.now().toString(),
      })

      if (data?.data?.klines) {
        const klines: KlineData[] = data.data.klines.map((kline: string) => {
          const parts = kline.split(',')
          return {
            date: parts[0],
            open: parseFloat(parts[1]),
            close: parseFloat(parts[2]),
            high: parseFloat(parts[3]),
            low: parseFloat(parts[4]),
            volume: parseInt(parts[5]),
            amount: parseFloat(parts[6]),
          }
        })

        this.calculateMA(klines)
        this.setCache(cacheKey, klines, 300000)
        return klines
      }

      throw new Error('无法获取K线数据')
    } catch (error) {
      console.error(`获取 ${code} K线数据失败，尝试新浪:`, error)
      return this.getKlineDataFromSina(code, period, limit)
    }
  }

  private async getKlineDataFromSina(
    code: string,
    period: 'daily' | 'weekly' | 'monthly' = 'daily',
    limit: number = 250
  ): Promise<KlineData[]> {
    try {
      const sinaCode = getSinaCode(code)
      const scaleMap: Record<string, string> = {
        daily: '240',
        weekly: '1200',
        monthly: '5200',
      }

      const response = await emHttp.get(
        'https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData',
        {
          params: {
            symbol: sinaCode,
            scale: scaleMap[period],
            ma: 'no',
            datalen: limit.toString(),
          },
          timeout: 15000,
          headers: { Referer: 'https://finance.sina.com.cn/' },
        }
      )

      if (Array.isArray(response.data) && response.data.length > 0) {
        const klines: KlineData[] = response.data.map((item: any) => ({
          date: item.day || '',
          open: parseFloat(item.open) || 0,
          close: parseFloat(item.close) || 0,
          high: parseFloat(item.high) || 0,
          low: parseFloat(item.low) || 0,
          volume: parseInt(item.volume) || 0,
          amount: 0,
        }))

        this.calculateMA(klines)
        const cacheKey = `kline_${code}_${period}_${limit}`
        this.setCache(cacheKey, klines, 300000)
        return klines
      }

      throw new Error('新浪K线数据为空')
    } catch (error) {
      console.error(`新浪 ${code} K线数据也失败:`, error)
      throw error
    }
  }

  private calculateMA(klines: KlineData[]): void {
    const periods = [5, 10, 20, 60] as const
    for (const period of periods) {
      const key = `ma${period}` as 'ma5' | 'ma10' | 'ma20' | 'ma60'
      for (let i = period - 1; i < klines.length; i++) {
        let sum = 0
        for (let j = 0; j < period; j++) {
          sum += klines[i - j].close
        }
        klines[i][key] = Math.round((sum / period) * 100) / 100
      }
    }
  }

  async getSectorData(): Promise<SectorData[]> {
    const cacheKey = 'sector_data'
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    try {
      const mxData = await getMXSectorData()
      if (mxData && mxData.length > 0) {
        const results: SectorData[] = mxData.map((item) => ({
          code: item.code,
          name: item.name,
          changePercent: item.changePercent,
          stockCount: item.stockCount,
          leaderStock: item.leaderStock,
          leaderName: item.leaderName,
          leaderChange: 0,
        }))
        this.setCache(cacheKey, results, 30000)
        return results
      }
    } catch (error) {
      console.error('妙想API获取板块数据失败，降级到东方财富:', error)
    }

    try {
      const data = await fetchWithRetry(EASTMONEY_LIST_API, {
        pn: '1',
        pz: '50',
        po: '1',
        np: '1',
        ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
        fltt: '2',
        invt: '2',
        fid: 'f3',
        fs: 'm:90+t:2',
        fields: 'f2,f3,f4,f8,f12,f14,f104,f105,f128,f140',
      })

      if (data?.data?.diff) {
        const sectors: SectorData[] = data.data.diff.map((item: any) => ({
          code: item.f12 || '',
          name: item.f14 || '',
          changePercent: parseFloat(item.f3) || 0,
          stockCount: parseInt(item.f104) || 0,
          leaderStock: '',
          leaderName: item.f128 || '',
          leaderChange: parseFloat(item.f2) || 0,
        }))

        this.setCache(cacheKey, sectors, 60000)
        return sectors
      }

      return this.getSectorDataFromSina()
    } catch (error) {
      console.error('获取板块数据失败，尝试新浪:', error)
      return this.getSectorDataFromSina()
    }
  }

  private async getSectorDataFromSina(): Promise<SectorData[]> {
    try {
      const response = await emHttp.get(
        'https://vip.stock.finance.sina.com.cn/q/view/newSinaHy.php',
        {
          timeout: 10000,
          responseType: 'arraybuffer',
          headers: { Referer: 'https://finance.sina.com.cn/' },
        }
      )

      const text = iconv.decode(Buffer.from(response.data), 'gbk')
      const jsonMatch = text.match(/\{([\s\S]+)\}/)
      if (!jsonMatch) return []

      const rawJson = '{' + jsonMatch[1] + '}'
      const data = JSON.parse(rawJson)

      const sectors: SectorData[] = []
      for (const key of Object.keys(data)) {
        const parts = String(data[key]).split(',')
        if (parts.length >= 13) {
          sectors.push({
            code: parts[0] || key,
            name: parts[1] || '',
            changePercent: parseFloat(parts[5]) || 0,
            stockCount: parseInt(parts[2]) || 0,
            leaderStock: parts[8] || '',
            leaderName: parts[12] || '',
            leaderChange: parseFloat(parts[9]) || 0,
          })
        }
      }

      sectors.sort((a, b) => b.changePercent - a.changePercent)

      if (sectors.length > 0) {
        this.setCache('sector_data', sectors, 60000)
      }
      return sectors
    } catch (error) {
      console.error('新浪板块数据也失败:', error)
      return []
    }
  }

  async getHotStocks(
    type: 'up' | 'down' | 'volume' | 'turnover' = 'up',
    limit = 20
  ): Promise<StockDetail[]> {
    const cacheKey = `hot_${type}_${limit}`
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    if (type === 'up' || type === 'down') {
      try {
        const mxData = await getMXHotStocks(type, limit)
        if (mxData && mxData.length > 0) {
          const results: StockDetail[] = mxData.map((item) => ({
            code: item.code,
            name: item.name,
            price: item.price,
            change: 0,
            changePercent: item.changePercent,
            volume: 0,
            amount: item.amount,
            high: 0,
            low: 0,
            open: 0,
            preClose: 0,
            pe: item.pe,
            pb: 0,
            totalMarketCap: 0,
            floatMarketCap: 0,
            turnover: 0,
            sector: '',
            listDate: '',
          }))
          this.setCache(cacheKey, results, 15000)
          return results
        }
      } catch (error) {
        console.error('妙想API获取热门股票失败，降级到东方财富:', error)
      }
    }

    try {
      const sortMap: Record<string, string> = {
        up: 'f3',
        down: 'f3',
        volume: 'f6',
        turnover: 'f8',
      }

      const data = await fetchWithRetry(EASTMONEY_LIST_API, {
        pn: '1',
        pz: (limit * 3).toString(),
        po: '0',
        np: '1',
        ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
        fltt: '2',
        invt: '2',
        fid: sortMap[type],
        fs: 'm:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23',
        fields:
          'f2,f3,f4,f5,f6,f7,f8,f12,f14,f15,f16,f17,f18,f62,f115,f128,f140,f152',
      })

      if (data?.data?.diff) {
        let stocks: StockDetail[] = data.data.diff
          .filter((item: any) => item.f2 !== '-' && item.f3 !== '-')
          .map((item: any) => {
            const price = parseFloat(item.f2) || 0
            const preClose = parseFloat(item.f18) || 0
            const change = price - preClose
            const changePercent = parseFloat(item.f3) || 0

            return {
              code: item.f12 || '',
              name: item.f14 || '',
              price,
              change,
              changePercent,
              volume: parseInt(item.f5) || 0,
              amount: parseFloat(item.f6) || 0,
              high: parseFloat(item.f15) || 0,
              low: parseFloat(item.f16) || 0,
              open: parseFloat(item.f17) || 0,
              preClose,
              turnover: parseFloat(item.f8) || 0,
              pe: parseFloat(item.f62) || 0,
              pb: parseFloat(item.f115) || 0,
              totalMarketCap: parseFloat(item.f20) || 0,
              floatMarketCap: parseFloat(item.f21) || 0,
              sector: item.f128 || '',
              listDate: '',
            }
          })

        if (type === 'up') {
          stocks.sort((a, b) => b.changePercent - a.changePercent)
        } else if (type === 'down') {
          stocks.sort((a, b) => a.changePercent - b.changePercent)
        }

        stocks = stocks.slice(0, limit)

        this.setCache(cacheKey, stocks, 30000)
        return stocks
      }

      return []
    } catch (error) {
      console.error('获取热门股票失败，尝试新浪:', error)
      return this.getHotStocksFromSina(type, limit)
    }
  }

  private async getHotStocksFromSina(
    type: 'up' | 'down' | 'volume' | 'turnover' = 'up',
    limit = 20
  ): Promise<StockDetail[]> {
    try {
      const sortMap: Record<string, string> = {
        up: 'changepercent',
        down: 'changepercent',
        volume: 'amount',
        turnover: 'turnoverratio',
      }

      const ascMap: Record<string, number> = {
        up: 0,
        down: 1,
        volume: 0,
        turnover: 0,
      }

      const response = await emHttp.get(
        'https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData',
        {
          params: {
            page: 1,
            num: limit,
            sort: sortMap[type],
            asc: ascMap[type],
            node: 'hs_a',
            symbol: '',
            _s_r_a: 'auto',
          },
          timeout: 10000,
          headers: {
            Referer: 'https://finance.sina.com.cn/',
          },
        }
      )

      if (Array.isArray(response.data) && response.data.length > 0) {
        const stocks: StockDetail[] = response.data.map((item: any) => {
          const price = parseFloat(item.trade) || 0
          const preClose = parseFloat(item.settlement) || 0
          const change = parseFloat(item.pricechange) || 0
          const changePercent = parseFloat(item.changepercent) || 0

          return {
            code: item.code || '',
            name: item.name || '',
            price,
            change,
            changePercent,
            volume: parseInt(item.volume) || 0,
            amount: parseFloat(item.amount) || 0,
            high: parseFloat(item.high) || 0,
            low: parseFloat(item.low) || 0,
            open: parseFloat(item.open) || 0,
            preClose,
            turnover: parseFloat(item.turnoverratio) || 0,
            pe: parseFloat(item.per) || 0,
            pb: parseFloat(item.pb) || 0,
            totalMarketCap: (parseFloat(item.mktcap) || 0) * 10000,
            floatMarketCap: (parseFloat(item.nmc) || 0) * 10000,
            sector: '',
            listDate: '',
          }
        })

        const cacheKey = `hot_${type}_${limit}`
        this.setCache(cacheKey, stocks, 30000)
        return stocks
      }

      return []
    } catch (error) {
      console.error('新浪热门股票也失败:', error)
      return []
    }
  }

  async getStockListWithMetrics(limit = 100): Promise<StockDetail[]> {
    const cacheKey = `stock_list_${limit}`
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    try {
      const data = await fetchWithRetry(EASTMONEY_LIST_API, {
        pn: '1',
        pz: limit.toString(),
        po: '1',
        np: '1',
        ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
        fltt: '2',
        invt: '2',
        fid: 'f3',
        fs: 'm:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23',
        fields:
          'f2,f3,f4,f5,f6,f7,f8,f9,f12,f14,f15,f16,f17,f18,f20,f21,f23,f62,f115,f128,f140,f152',
      })

      if (data?.data?.diff) {
        const stocks: StockDetail[] = data.data.diff
          .filter((item: any) => item.f2 !== '-' && item.f3 !== '-' && item.f14)
          .map((item: any) => {
            const price = parseFloat(item.f2) || 0
            const preClose = parseFloat(item.f18) || 0
            const change = price - preClose
            const changePercent = parseFloat(item.f3) || 0

            return {
              code: item.f12 || '',
              name: item.f14 || '',
              price,
              change,
              changePercent,
              volume: parseInt(item.f5) || 0,
              amount: parseFloat(item.f6) || 0,
              high: parseFloat(item.f15) || 0,
              low: parseFloat(item.f16) || 0,
              open: parseFloat(item.f17) || 0,
              preClose,
              turnover: parseFloat(item.f8) || 0,
              pe: parseFloat(item.f9) || 0,
              pb: parseFloat(item.f23) || 0,
              totalMarketCap: parseFloat(item.f20) || 0,
              floatMarketCap: parseFloat(item.f21) || 0,
              sector: item.f128 || '',
              listDate: '',
            }
          })

        this.setCache(cacheKey, stocks, 30000)
        return stocks
      }

      return []
    } catch (error) {
      console.error('获取股票列表失败:', error)
      return []
    }
  }

  async getNews(limit = 20): Promise<NewsItem[]> {
    try {
      const data = await fetchWithRetry(
        'https://push2ex.eastmoney.com/getTopicQTList',
        {
          ut: 'fa5fd1943c7b386f172d6893dbbd10d0',
          fields1: 'f1,f2,f3,f4,f5',
          fields2: 'f51,f52,f53,f54,f55',
          pn: '1',
          pz: limit.toString(),
          _: Date.now().toString(),
        }
      )

      if (data?.data?.list) {
        return data.data.list.map((item: any, index: number) => ({
          id: index + 1,
          title: item.f54 || '',
          summary: item.f55 || '',
          source: '东方财富',
          publishTime: new Date(parseInt(item.f52) * 1000).toISOString(),
          url: '#',
        }))
      }
    } catch (e) {
      console.error('获取新闻失败:', e)
    }

    return this.getMockNews()
  }

  private getMockNews(): NewsItem[] {
    return [
      {
        id: 1,
        title: 'A股三大指数集体高开 半导体板块领涨',
        summary: '今日早盘，A股三大指数集体高开，半导体、人工智能等科技板块表现活跃。',
        source: '东方财富',
        publishTime: new Date(Date.now() - 1500000).toISOString(),
        url: '#',
      },
      {
        id: 2,
        title: '央行宣布降准0.5个百分点 释放长期资金约1万亿元',
        summary: '中国人民银行决定于近期下调金融机构存款准备金率，将释放长期流动性约1万亿元。',
        source: '新浪财经',
        publishTime: new Date(Date.now() - 3600000).toISOString(),
        url: '#',
      },
      {
        id: 3,
        title: '北向资金今日净买入超50亿元 连续3日净流入',
        summary: '数据显示，北向资金全天净买入超50亿元，其中沪股通净流入30亿元，深股通净流入20亿元。',
        source: '同花顺',
        publishTime: new Date(Date.now() - 7200000).toISOString(),
        url: '#',
      },
      {
        id: 4,
        title: '新能源汽车销量创新高 产业链公司业绩亮眼',
        summary: '据乘联会数据，新能源汽车月度销量再创历史新高，相关产业链上市公司业绩表现亮眼。',
        source: '第一财经',
        publishTime: new Date(Date.now() - 10800000).toISOString(),
        url: '#',
      },
    ]
  }

  async getBatchPrices(codes: string[]): Promise<Map<string, number>> {
    const priceMap = new Map<string, number>()
    if (!codes || codes.length === 0) return priceMap

    const cacheKey = `batch_${codes.sort().join(',')}`
    const cached = this.getCache(cacheKey)
    if (cached) return cached

    try {
      const sinaCodes = codes.map(getSinaCode)
      const batchSize = 50
      for (let i = 0; i < sinaCodes.length; i += batchSize) {
        const batch = sinaCodes.slice(i, i + batchSize)
        const sinaData = await fetchSinaHQ(batch)
        for (const rawCode of codes) {
          const sinaCode = getSinaCode(rawCode)
          const fields = sinaData.get(sinaCode)
          if (fields && fields.length > 3) {
            const price = parseFloat(fields[3])
            if (price > 0) {
              priceMap.set(rawCode, price)
            }
          }
        }
      }
      if (priceMap.size > 0) {
        this.setCache(cacheKey, priceMap, 10000)
        return priceMap
      }
    } catch (e) {
      console.error('新浪批量行情获取失败，尝试腾讯:', e)
    }

    try {
      const tencentCodes = codes.map(code => {
        const pure = normalizeCode(code)
        const prefix = pure.startsWith('6') || pure.startsWith('9') ? 'sh' : 'sz'
        return `${prefix}${pure}`
      })
      const tencentUrl = `https://qt.gtimg.cn/q=${tencentCodes.join(',')}`
      const response = await emHttp.get(tencentUrl, {
        timeout: 10000,
        responseType: 'arraybuffer',
        headers: { Referer: 'https://gu.qq.com/' },
      })
      const text = iconv.decode(Buffer.from(response.data), 'gbk')
      const lines = text.split(';').filter((l: string) => l.includes('="'))
      for (const line of lines) {
        const match = line.match(/v_(\w+)="(.+)"/)
        if (match) {
          const fields = match[2].split('~')
          if (fields.length > 3) {
            const rawCode = match[1]
            const price = parseFloat(fields[3])
            if (price > 0) {
              const pure = rawCode.replace(/^(sh|sz)/, '')
              const prefix = rawCode.startsWith('sh') ? 'sh' : 'sz'
              priceMap.set(`${prefix}${pure}`, price)
            }
          }
        }
      }
      if (priceMap.size > 0) {
        this.setCache(cacheKey, priceMap, 10000)
      }
    } catch (e) {
      console.error('腾讯批量行情获取失败:', e)
    }

    return priceMap
  }

  async searchStocks(query: string, limit = 20): Promise<StockDetail[]> {
    try {
      return await this.searchStocksFromTencent(query, limit)
    } catch (error) {
      console.error('腾讯搜索失败，尝试东方财富:', error)
    }

    try {
      const data = await fetchWithRetry(EASTMONEY_SEARCH_API, {
        key: query,
        type: '14',
        token: 'd43d77e8a25bcd7df0f6b087e44edaa0',
        count: limit.toString(),
      })

      if (data?.data?.Quote) {
        return data.data.Quote.map((item: any) => ({
          code: item.Code || '',
          name: item.Name || '',
          price: 0,
          change: 0,
          changePercent: 0,
          volume: 0,
          amount: 0,
          high: 0,
          low: 0,
          open: 0,
          preClose: 0,
          turnover: 0,
          pe: 0,
          pb: 0,
          totalMarketCap: 0,
          floatMarketCap: 0,
          sector: '',
          listDate: '',
        }))
      }

      return []
    } catch (error) {
      console.error('搜索股票失败:', error)
      return []
    }
  }

  private async searchStocksFromTencent(query: string, limit = 20): Promise<StockDetail[]> {
    const response = await emHttp.get(
      'https://smartbox.gtimg.cn/s3/',
      {
        params: { q: query, t: 'all' },
        timeout: 8000,
        responseType: 'arraybuffer',
      }
    )

    const text = iconv.decode(Buffer.from(response.data), 'gbk')
    const match = text.match(/v_hint="(.+)"/)
    if (!match) return []

    const hints = match[1].split('^')
    const results: StockDetail[] = []

    for (const hint of hints) {
      if (results.length >= limit) break

      const parts = hint.split('~')
      if (parts.length < 5) continue

      const market = parts[0]
      const code = parts[1]
      const name = parts[2]
      const stockType = parts[4]

      if (stockType !== 'GP-A' && stockType !== 'GP') continue
      if (market !== 'sh' && market !== 'sz') continue

      results.push({
        code: `${market}${code}`,
        name,
        price: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        amount: 0,
        high: 0,
        low: 0,
        open: 0,
        preClose: 0,
        turnover: 0,
        pe: 0,
        pb: 0,
        totalMarketCap: 0,
        floatMarketCap: 0,
        sector: '',
        listDate: '',
      })
    }

    return results
  }
}

export const dataCollector = new DataCollectorService()
