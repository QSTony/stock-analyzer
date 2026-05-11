'use client'

import useSWR from 'swr'
import axios from 'axios'

const fetcher = (url: string) => axios.get(url).then((res) => res.data)

export function useIndexData() {
  const { data, error, isLoading, mutate } = useSWR(
    '/api/market/index',
    fetcher,
    {
      refreshInterval: 15000,
      revalidateOnFocus: true,
    }
  )

  return {
    indexData: data?.data || [],
    isLoading,
    isError: error,
    mutate,
  }
}

export function useStockDetail(code: string) {
  const { data, error, isLoading, mutate } = useSWR(
    code ? `/api/market/stock/${code}` : null,
    fetcher,
    {
      refreshInterval: 15000,
      revalidateOnFocus: true,
    }
  )

  return {
    stockDetail: data?.data,
    isLoading,
    isError: error,
    mutate,
  }
}

export function useKlineData(code: string, period: 'daily' | 'weekly' | 'monthly' = 'daily', limit = 250) {
  const { data, error, isLoading, mutate } = useSWR(
    code ? `/api/market/kline?code=${code}&period=${period}&limit=${limit}` : null,
    fetcher,
    {
      refreshInterval: 300000,
      dedupingInterval: 60000,
    }
  )

  return {
    klineData: data?.data || [],
    isLoading,
    isError: error,
    mutate,
  }
}

export function useSectorData() {
  const { data, error, isLoading, mutate } = useSWR(
    '/api/market/sector',
    fetcher,
    {
      refreshInterval: 60000,
      revalidateOnFocus: true,
    }
  )

  return {
    sectorData: data?.data || [],
    isLoading,
    isError: error,
    mutate,
  }
}

export function useHotStocks(type: 'up' | 'down' | 'volume' | 'turnover' = 'up', limit = 20) {
  const { data, error, isLoading, mutate } = useSWR(
    `/api/market/hot?type=${type}&limit=${limit}`,
    fetcher,
    {
      refreshInterval: 30000,
      revalidateOnFocus: true,
    }
  )

  return {
    hotStocks: data?.data || [],
    isLoading,
    isError: error,
    mutate,
  }
}

export function useNews(limit = 10) {
  const { data, error, isLoading, mutate } = useSWR(
    `/api/market/news?limit=${limit}`,
    fetcher,
    {
      refreshInterval: 300000,
      dedupingInterval: 120000,
    }
  )

  return {
    news: data?.data || [],
    isLoading,
    isError: error,
    mutate,
  }
}

export function useStockSearch(query: string) {
  const { data, error, isLoading } = useSWR(
    query ? `/api/market/search?q=${encodeURIComponent(query)}` : null,
    fetcher,
    {
      dedupingInterval: 5000,
    }
  )

  return {
    results: data?.data || [],
    isLoading,
    isError: error,
  }
}
