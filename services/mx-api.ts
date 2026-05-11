import axios from 'axios'

const MX_API_BASE = 'https://mkapi2.dfcfs.com/finskillshub/api/claw/query'

const mxCache = new Map<string, { data: any; timestamp: number; duration: number }>()
const MX_CACHE_MAX = 100

setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of mxCache) {
    if (now - entry.timestamp > entry.duration) {
      mxCache.delete(key)
    }
  }
  if (mxCache.size > MX_CACHE_MAX) {
    const sorted = [...mxCache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp)
    for (let i = 0; i < sorted.length - MX_CACHE_MAX / 2; i++) {
      mxCache.delete(sorted[i][0])
    }
  }
}, 120000)

function getApiKey(): string {
  return process.env.MX_APIKEY || ''
}

async function mxQuery(toolQuery: string, cacheMs = 60000): Promise<any> {
  const cacheKey = toolQuery
  const cached = mxCache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < cacheMs) {
    return cached.data
  }

  const apiKey = getApiKey()
  if (!apiKey) {
    throw new Error('MX_APIKEY 环境变量未设置')
  }

  const response = await axios.post(MX_API_BASE, { toolQuery }, {
    headers: {
      'Content-Type': 'application/json',
      'apikey': apiKey,
    },
    timeout: 15000,
  })

  const data = response.data
  if (data?.status !== 0 && data?.status !== undefined) {
    throw new Error(`妙想API错误: ${data?.message || data?.status}`)
  }

  if (data?.status === 0 || data?.success) {
    mxCache.set(cacheKey, { data, timestamp: Date.now(), duration: cacheMs })
  }

  return data
}

interface MxDataTable {
  code: string
  entityName: string
  table: Record<string, string[]>
  rawTable: Record<string, string[]>
  nameMap: Record<string, string>
  headName: string[]
}

function getFirstDto(result: any): MxDataTable | null {
  const dtoList = result?.data?.data?.searchDataResultDTO?.dataTableDTOList
  if (!Array.isArray(dtoList) || dtoList.length === 0) return null
  return dtoList[0] as MxDataTable
}

function getAllDtos(result: any): MxDataTable[] {
  const dtoList = result?.data?.data?.searchDataResultDTO?.dataTableDTOList
  if (!Array.isArray(dtoList)) return []
  return dtoList as MxDataTable[]
}

function getRawValue(dto: MxDataTable, indicatorName: string, index = 0): number {
  const rawTable = dto.rawTable || dto.table
  const nameMap = dto.nameMap || {}

  for (const [key, label] of Object.entries(nameMap)) {
    if (label.includes(indicatorName)) {
      const values = rawTable[key]
      if (Array.isArray(values) && index < values.length) {
        const v = parseFloat(String(values[index]))
        return isNaN(v) ? 0 : v
      }
    }
  }
  return 0
}

function parseCode(rawCode: string): { code: string; market: string } {
  const match = rawCode.match(/^(\d{6})\.(SH|SZ)$/)
  if (match) {
    return {
      code: match[1],
      market: match[2] === 'SH' ? 'sh' : 'sz',
    }
  }
  return { code: rawCode, market: '' }
}

export interface MXStockQuote {
  code: string
  name: string
  price: number
  change: number
  changePercent: number
  volume: number
  amount: number
  high: number
  low: number
  open: number
  preClose: number
  pe: number
  pb: number
  totalMarketCap: number
  turnover: number
}

export async function getMXStockDetail(code: string, name?: string): Promise<MXStockQuote | null> {
  try {
    const queryName = name || code
    const result = await mxQuery(`${queryName}最新价 涨跌幅 涨跌额 成交量 成交额 最高价 最低价 开盘价 昨收 市盈率 市净率 换手率 总市值`, 30000)

    const dto = getFirstDto(result)
    if (!dto) return null

    const parsed = parseCode(dto.code)
    const entityName = dto.entityName || ''
    const stockName = entityName.replace(/\(\d+\.\w+\)$/, '') || name || ''

    const price = getRawValue(dto, '收盘价') || getRawValue(dto, '最新')
    const changePercent = getRawValue(dto, '涨跌幅')
    const change = getRawValue(dto, '涨跌额')
    const volume = getRawValue(dto, '成交量')
    const amount = getRawValue(dto, '成交额')
    const high = getRawValue(dto, '最高')
    const low = getRawValue(dto, '最低')
    const open = getRawValue(dto, '开盘')
    const preClose = getRawValue(dto, '昨收')
    const pe = getRawValue(dto, '市盈率')
    const pb = getRawValue(dto, '市净率')
    const turnover = getRawValue(dto, '换手率')
    const totalMarketCap = getRawValue(dto, '总市值')

    return {
      code: parsed.market ? `${parsed.market}${parsed.code}` : code,
      name: stockName,
      price: Math.round(price * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      volume,
      amount,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      open: Math.round(open * 100) / 100,
      preClose: Math.round(preClose * 100) / 100,
      pe: Math.round(pe * 100) / 100,
      pb: Math.round(pb * 100) / 100,
      totalMarketCap: totalMarketCap,
      turnover: Math.round(turnover * 100) / 100,
    }
  } catch (error) {
    console.error('妙想API获取股票详情失败:', error)
    return null
  }
}

export interface MXIndexQuote {
  code: string
  name: string
  price: number
  change: number
  changePercent: number
  volume: number
  amount: number
}

export async function getMXIndexData(): Promise<MXIndexQuote[]> {
  try {
    const result = await mxQuery('上证指数 深证成指 创业板指 科创50 沪深300 最新价 涨跌幅', 30000)

    const dtos = getAllDtos(result)
    if (dtos.length === 0) return []

    const indices: MXIndexQuote[] = []

    for (const dto of dtos) {
      const parsed = parseCode(dto.code)
      const entityName = dto.entityName || ''
      const stockName = entityName.replace(/\(\d+\.\w+\)$/, '')

      const price = getRawValue(dto, '收盘价') || getRawValue(dto, '最新')
      const changePercent = getRawValue(dto, '涨跌幅')

      if (price <= 0) continue

      indices.push({
        code: parsed.market ? `${parsed.market}${parsed.code}` : parsed.code,
        name: stockName,
        price,
        change: 0,
        changePercent: changePercent * 100,
        volume: 0,
        amount: 0,
      })
    }

    return indices
  } catch (error) {
    console.error('妙想API获取指数数据失败:', error)
    return []
  }
}

export interface MXKlineRow {
  date: string
  open: number
  close: number
  high: number
  low: number
  volume: number
  amount: number
}

export async function getMXKlineData(code: string, name: string, days = 120): Promise<MXKlineRow[]> {
  try {
    const result = await mxQuery(`${name}近${days}个交易日每日开盘价 收盘价 最高价 最低价 成交量`, 300000)

    const dto = getFirstDto(result)
    if (!dto) return []

    const rawTable = dto.rawTable || dto.table
    const nameMap = dto.nameMap || {}
    const headName = rawTable.headName || []

    if (headName.length === 0) return []

    const dataKeys = Object.keys(rawTable).filter((k) => k !== 'headName')

    const findKey = (keyword: string): string | null => {
      for (const [key, label] of Object.entries(nameMap)) {
        if (label.includes(keyword) && dataKeys.includes(key)) return key
      }
      return null
    }

    const openKey = findKey('开盘')
    const closeKey = findKey('收盘')
    const highKey = findKey('最高')
    const lowKey = findKey('最低')
    const volumeKey = findKey('成交量')

    const rows: MXKlineRow[] = []

    for (let i = 0; i < headName.length; i++) {
      const date = String(headName[i]).replace(/\(.*\)$/, '').trim()
      const open = openKey ? parseFloat(String(rawTable[openKey]?.[i] || '0')) || 0 : 0
      const close = closeKey ? parseFloat(String(rawTable[closeKey]?.[i] || '0')) || 0 : 0
      const high = highKey ? parseFloat(String(rawTable[highKey]?.[i] || '0')) || 0 : 0
      const low = lowKey ? parseFloat(String(rawTable[lowKey]?.[i] || '0')) || 0 : 0
      const volume = volumeKey ? parseFloat(String(rawTable[volumeKey]?.[i] || '0')) || 0 : 0

      if (close > 0) {
        rows.push({ date, open, close, high, low, volume, amount: 0 })
      }
    }

    return rows
  } catch (error) {
    console.error('妙想API获取K线数据失败:', error)
    return []
  }
}

export interface MXFinancialData {
  roe: number
  grossMargin: number
  netMargin: number
  debtRatio: number
  revenueGrowth: number
  profitGrowth: number
  netProfit: number
  revenue: number
  eps: number
}

export async function getMXFinancialData(code: string, name: string): Promise<MXFinancialData | null> {
  try {
    const result = await mxQuery(`${name}最新年报 净资产收益率 毛利率 净利率 资产负债率 营业收入同比增长率 净利润同比增长率 每股收益`, 600000)

    const dto = getFirstDto(result)
    if (!dto) return null

    return {
      roe: getRawValue(dto, '净资产收益率'),
      grossMargin: getRawValue(dto, '毛利率'),
      netMargin: getRawValue(dto, '净利率'),
      debtRatio: getRawValue(dto, '资产负债率'),
      revenueGrowth: getRawValue(dto, '营业收入同比增长'),
      profitGrowth: getRawValue(dto, '净利润同比增长'),
      netProfit: getRawValue(dto, '净利润'),
      revenue: getRawValue(dto, '营业收入'),
      eps: getRawValue(dto, '每股收益'),
    }
  } catch (error) {
    console.error('妙想API获取财务数据失败:', error)
    return null
  }
}

export interface MXSectorData {
  code: string
  name: string
  changePercent: number
  stockCount: number
  leaderStock: string
  leaderName: string
}

export async function getMXSectorData(): Promise<MXSectorData[]> {
  try {
    const result = await mxQuery('申万行业板块今日涨跌幅 领涨股', 60000)

    const dtos = getAllDtos(result)
    if (dtos.length === 0) return []

    const sectors: MXSectorData[] = []

    for (const dto of dtos) {
      const rawTable = dto.rawTable || dto.table
      const nameMap = dto.nameMap || {}
      const headName = rawTable.headName || []

      const dataKeys = Object.keys(rawTable).filter((k) => k !== 'headName')

      const findKey = (keyword: string): string | null => {
        for (const [key, label] of Object.entries(nameMap)) {
          if (label.includes(keyword) && dataKeys.includes(key)) return key
        }
        return null
      }

      const changeKey = findKey('涨跌幅')
      const leaderKey = findKey('领涨')

      for (let i = 0; i < headName.length; i++) {
        const changePercent = changeKey ? parseFloat(String(rawTable[changeKey]?.[i] || '0')) || 0 : 0
        const leaderName = leaderKey ? String(rawTable[leaderKey]?.[i] || '') : ''

        sectors.push({
          code: '',
          name: String(headName[i]),
          changePercent: changePercent * 100,
          stockCount: 0,
          leaderStock: '',
          leaderName,
        })
      }
    }

    return sectors
  } catch (error) {
    console.error('妙想API获取板块数据失败:', error)
    return []
  }
}

export interface MXHotStock {
  code: string
  name: string
  price: number
  changePercent: number
  amount: number
  pe: number
}

export async function getMXHotStocks(type: 'up' | 'down' = 'up', limit = 20): Promise<MXHotStock[]> {
  try {
    const direction = type === 'up' ? '涨幅' : '跌幅'
    const result = await mxQuery(`A股今日${direction}前${limit}名 最新价 涨跌幅 成交额 市盈率`, 30000)

    const dtos = getAllDtos(result)
    if (dtos.length === 0) return []

    const stocks: MXHotStock[] = []

    for (const dto of dtos) {
      const rawTable = dto.rawTable || dto.table
      const nameMap = dto.nameMap || {}
      const headName = rawTable.headName || []
      const parsed = parseCode(dto.code)
      const entityName = dto.entityName || ''
      const stockName = entityName.replace(/\(\d+\.\w+\)$/, '')

      const dataKeys = Object.keys(rawTable).filter((k) => k !== 'headName')

      const findKey = (keyword: string): string | null => {
        for (const [key, label] of Object.entries(nameMap)) {
          if (label.includes(keyword) && dataKeys.includes(key)) return key
        }
        return null
      }

      const priceKey = findKey('最新') || findKey('收盘')
      const changeKey = findKey('涨跌幅')
      const amountKey = findKey('成交额')
      const peKey = findKey('市盈率')

      for (let i = 0; i < headName.length; i++) {
        const price = priceKey ? parseFloat(String(rawTable[priceKey]?.[i] || '0')) || 0 : 0
        const changePercent = changeKey ? parseFloat(String(rawTable[changeKey]?.[i] || '0')) || 0 : 0
        const amount = amountKey ? parseFloat(String(rawTable[amountKey]?.[i] || '0')) || 0 : 0
        const pe = peKey ? parseFloat(String(rawTable[peKey]?.[i] || '0')) || 0 : 0

        if (price > 0) {
          stocks.push({
            code: parsed.market ? `${parsed.market}${parsed.code}` : parsed.code,
            name: stockName || String(headName[i]),
            price,
            changePercent: changePercent * 100,
            amount,
            pe,
          })
        }
      }
    }

    return stocks
  } catch (error) {
    console.error('妙想API获取热门股票失败:', error)
    return []
  }
}

export async function isMXAvailable(): Promise<boolean> {
  try {
    const apiKey = getApiKey()
    if (!apiKey) return false

    const result = await mxQuery('上证指数最新价')
    return result?.status === 0
  } catch {
    return false
  }
}

export interface MXScreenerStock {
  code: string
  name: string
  price: number
  changePercent: number
  pe: number
  pb: number
  roe: number
  grossMargin: number
  netMargin: number
  debtRatio: number
  revenueGrowth: number
  profitGrowth: number
  marketCap: number
}

export async function getMXScreenerStocks(
  strategy: 'value' | 'growth' | 'quality',
  limit = 30
): Promise<MXScreenerStock[]> {
  try {
    const queries: Record<string, string> = {
      value: `A股PE在1到15之间PB在0.1到2.5之间ROE大于10%资产负债率小于60%的前${limit}只股票 最新价 涨跌幅 市盈率 市净率 净资产收益率 毛利率 净利率 资产负债率 营业收入同比增长率 净利润同比增长率 总市值`,
      growth: `A股营业收入同比增长率大于20%净利润同比增长率大于25%毛利率大于25%的前${limit}只股票 最新价 涨跌幅 市盈率 市净率 净资产收益率 毛利率 净利率 资产负债率 营业收入同比增长率 净利润同比增长率 总市值`,
      quality: `A股ROE大于15%毛利率大于30%资产负债率小于50%净利率大于10%的前${limit}只股票 最新价 涨跌幅 市盈率 市净率 净资产收益率 毛利率 净利率 资产负债率 营业收入同比增长率 净利润同比增长率 总市值`,
    }

    const result = await mxQuery(queries[strategy], 300000)
    const dtos = getAllDtos(result)
    if (dtos.length === 0) return []

    const stocks: MXScreenerStock[] = []

    for (const dto of dtos) {
      const rawTable = dto.rawTable || dto.table
      const nameMap = dto.nameMap || {}
      const headName = rawTable.headName || []

      const dataKeys = Object.keys(rawTable).filter((k) => k !== 'headName')

      const findKey = (keyword: string): string | null => {
        for (const [key, label] of Object.entries(nameMap)) {
          if (label.includes(keyword) && dataKeys.includes(key)) return key
        }
        return null
      }

      const priceKey = findKey('最新') || findKey('收盘')
      const changeKey = findKey('涨跌幅')
      const peKey = findKey('市盈率')
      const pbKey = findKey('市净率')
      const roeKey = findKey('净资产收益率')
      const grossMarginKey = findKey('毛利率')
      const netMarginKey = findKey('净利率')
      const debtRatioKey = findKey('资产负债率')
      const revenueGrowthKey = findKey('营业收入同比增长')
      const profitGrowthKey = findKey('净利润同比增长')
      const marketCapKey = findKey('总市值')

      for (let i = 0; i < headName.length && stocks.length < limit; i++) {
        const price = priceKey ? parseFloat(String(rawTable[priceKey]?.[i] || '0')) || 0 : 0
        if (price <= 0) continue

        const entityName = dto.entityName || ''
        const stockName = entityName.replace(/\(\d+\.\w+\)$/, '')
        const parsed = parseCode(dto.code)

        const changePercent = changeKey ? parseFloat(String(rawTable[changeKey]?.[i] || '0')) || 0 : 0
        const pe = peKey ? parseFloat(String(rawTable[peKey]?.[i] || '0')) || 0 : 0
        const pb = pbKey ? parseFloat(String(rawTable[pbKey]?.[i] || '0')) || 0 : 0
        const roe = roeKey ? parseFloat(String(rawTable[roeKey]?.[i] || '0')) || 0 : 0
        const grossMargin = grossMarginKey ? parseFloat(String(rawTable[grossMarginKey]?.[i] || '0')) || 0 : 0
        const netMargin = netMarginKey ? parseFloat(String(rawTable[netMarginKey]?.[i] || '0')) || 0 : 0
        const debtRatio = debtRatioKey ? parseFloat(String(rawTable[debtRatioKey]?.[i] || '0')) || 0 : 0
        const revenueGrowth = revenueGrowthKey ? parseFloat(String(rawTable[revenueGrowthKey]?.[i] || '0')) || 0 : 0
        const profitGrowth = profitGrowthKey ? parseFloat(String(rawTable[profitGrowthKey]?.[i] || '0')) || 0 : 0
        const marketCap = marketCapKey ? parseFloat(String(rawTable[marketCapKey]?.[i] || '0')) || 0 : 0

        stocks.push({
          code: parsed.market ? `${parsed.market}${parsed.code}` : dto.code,
          name: stockName || String(headName[i]),
          price: Math.round(price * 100) / 100,
          changePercent: Math.round(changePercent * 10000) / 100,
          pe: Math.round(pe * 100) / 100,
          pb: Math.round(pb * 100) / 100,
          roe: Math.round(roe * 100) / 100,
          grossMargin: Math.round(grossMargin * 100) / 100,
          netMargin: Math.round(netMargin * 100) / 100,
          debtRatio: Math.round(debtRatio * 100) / 100,
          revenueGrowth: Math.round(revenueGrowth * 100) / 100,
          profitGrowth: Math.round(profitGrowth * 100) / 100,
          marketCap,
        })
      }
    }

    return stocks
  } catch (error) {
    console.error('妙想API选股失败:', error)
    return []
  }
}

const MX_NEWS_SEARCH_URL = 'https://mkapi2.dfcfs.com/finskillshub/api/claw/news-search'
const MX_STOCK_SCREEN_URL = 'https://mkapi2.dfcfs.com/finskillshub/api/claw/stock-screen'

export interface MXNewsItem {
  title: string
  content: string
  date: string
  source: string
  type: string
  entityName: string
  institution: string
  rating: string
  secuList: Array<{ code: string; name: string; type: string }>
}

export async function mxNewsSearch(query: string, cacheMs = 120000): Promise<MXNewsItem[]> {
  try {
    const cacheKey = `news:${query}`
    const cached = mxCache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < cacheMs) {
      return cached.data
    }

    const apiKey = getApiKey()
    if (!apiKey) return []

    const response = await axios.post(MX_NEWS_SEARCH_URL, { query }, {
      headers: { 'Content-Type': 'application/json', apikey: apiKey },
      timeout: 15000,
    })

    const data = response.data
    if (data?.status !== 0) return []

    const items = data?.data?.data?.llmSearchResponse?.data || []
    if (!Array.isArray(items) || items.length === 0) return []

    const typeMap: Record<string, string> = {
      REPORT: '研报',
      NEWS: '新闻',
      ANNOUNCEMENT: '公告',
    }

    const news: MXNewsItem[] = items.map((item: any) => ({
      title: item.title || '无标题',
      content: item.content || '',
      date: item.date || '',
      source: item.insName || '东方财富',
      type: typeMap[item.informationType] || item.informationType || '资讯',
      entityName: item.entityFullName || '',
      institution: item.insName || '',
      rating: item.rating || '',
      secuList: (item.secuList || []).map((s: any) => ({
        code: s.secuCode || '',
        name: s.secuName || '',
        type: s.secuType || '',
      })),
    }))

    mxCache.set(cacheKey, { data: news, timestamp: Date.now(), duration: cacheMs })
    return news
  } catch (error) {
    console.error('妙想资讯搜索失败:', error)
    return []
  }
}

export interface MXScreenStock {
  code: string
  name: string
  market: string
  price: number
  changePercent: number
  change: number
  [key: string]: any
}

export interface MXScreenResult {
  stocks: MXScreenStock[]
  total: number
  conditions: string[]
  columns: Array<{ key: string; title: string }>
}

export async function mxStockScreen(keyword: string, cacheMs = 300000): Promise<MXScreenResult | null> {
  try {
    const cacheKey = `screen:${keyword}`
    const cached = mxCache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < cacheMs) {
      return cached.data
    }

    const apiKey = getApiKey()
    if (!apiKey) return null

    const response = await axios.post(MX_STOCK_SCREEN_URL, { keyword }, {
      headers: { 'Content-Type': 'application/json', apikey: apiKey },
      timeout: 15000,
    })

    const data = response.data
    if (data?.status !== 0) return null

    const innerData = data?.data?.data || {}
    const allResults = innerData.allResults?.result || {}
    const dataList: any[] = allResults.dataList || []
    const columns: any[] = allResults.columns || []
    const conditionList: any[] = innerData.responseConditionList || []
    const totalCondition = innerData.totalCondition || {}

    const colMap: Array<{ key: string; title: string }> = columns.map((col: any) => ({
      key: col.key || col.field || col.name || '',
      title: (col.title || col.displayName || col.label || '') + (col.dateMsg ? ' ' + col.dateMsg : ''),
    }))

    const stocks: MXScreenStock[] = dataList.map((row: any) => ({
      code: String(row.SECURITY_CODE || ''),
      name: String(row.SECURITY_SHORT_NAME || ''),
      market: String(row.MARKET_SHORT_NAME || ''),
      price: parseFloat(String(row.NEWEST_PRICE || '0')) || 0,
      changePercent: parseFloat(String(row.CHG || '0')) || 0,
      change: parseFloat(String(row.PCHG || '0')) || 0,
      ...row,
    }))

    const conditions = conditionList.map((c: any) => c.describe || '').filter(Boolean)

    const result: MXScreenResult = {
      stocks,
      total: allResults.total || stocks.length,
      conditions,
      columns: colMap,
    }

    mxCache.set(cacheKey, { data: result, timestamp: Date.now(), duration: cacheMs })
    return result
  } catch (error) {
    console.error('妙想智能选股失败:', error)
    return null
  }
}
