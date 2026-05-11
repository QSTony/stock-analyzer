'use client'

import { useState, useEffect } from 'react'
import {
  Star,
  Clock,
  Heart,
  Settings,
  Trash2,
  Plus,
  TrendingUp,
  Moon,
  Sun,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/shared/theme-toggle'

interface WatchlistItem {
  code: string
  name: string
  addedAt: string
}

interface FavoriteItem {
  id: string
  type: string
  title: string
  createdAt: string
}

interface HistoryItem {
  code: string
  name: string
  viewedAt: string
}

export default function WorkspacePage() {
  const [activeTab, setActiveTab] = useState<'watchlist' | 'favorites' | 'history' | 'settings'>('watchlist')
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [favorites, setFavorites] = useState<FavoriteItem[]>([])
  const [history, setHistory] = useState<HistoryItem[]>([])

  useEffect(() => {
    // 从 localStorage 加载数据
    const savedWatchlist = localStorage.getItem('watchlist')
    const savedFavorites = localStorage.getItem('favorites')
    const savedHistory = localStorage.getItem('browseHistory')

    if (savedWatchlist) setWatchlist(JSON.parse(savedWatchlist))
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites))
    if (savedHistory) setHistory(JSON.parse(savedHistory))
  }, [])

  const tabs = [
    { id: 'watchlist' as const, label: '自选股', icon: Star, count: watchlist.length },
    { id: 'favorites' as const, label: '收藏夹', icon: Heart, count: favorites.length },
    { id: 'history' as const, label: '浏览历史', icon: Clock, count: history.length },
    { id: 'settings' as const, label: '偏好设置', icon: Settings, count: 0 },
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">我的工作台</h1>
          <p className="text-muted-foreground">
            管理你的自选股、收藏夹、浏览历史和个人偏好
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-6 bg-muted p-1 rounded-lg w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-background shadow-sm'
                  : 'hover:bg-background/50'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className="px-1.5 py-0.5 text-xs bg-primary/10 text-primary rounded-full">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'watchlist' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">自选股列表</h2>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-1" />
                添加股票
              </Button>
            </div>
            {watchlist.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <Star className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-lg font-medium mb-2">暂无自选股</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    在行情页面点击「添加到自选」来添加你关注的股票
                  </p>
                  <Button variant="outline" onClick={() => window.location.href = '/market'}>
                    去添加股票
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {watchlist.map((item) => (
                  <Card key={item.code} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          <p className="text-sm text-muted-foreground font-mono">{item.code}</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                      <div className="mt-3 pt-3 border-t flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          添加于 {new Date(item.addedAt).toLocaleDateString()}
                        </span>
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'favorites' && (
          <div>
            <h2 className="text-xl font-bold mb-4">收藏夹</h2>
            {favorites.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-lg font-medium mb-2">暂无收藏</p>
                  <p className="text-sm text-muted-foreground">
                    收藏你感兴趣的分析报告、选股方案或新闻资讯
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {favorites.map((item) => (
                  <Card key={item.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            收藏于 {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">浏览历史</h2>
              <Button variant="outline" size="sm" onClick={() => setHistory([])}>
                清空历史
              </Button>
            </div>
            {history.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-lg font-medium mb-2">暂无浏览记录</p>
                  <p className="text-sm text-muted-foreground">
                    你查看过的股票会自动出现在这里
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {history.slice(0, 100).map((item, index) => (
                  <Card key={`${item.code}-${index}`} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-3 flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-muted-foreground w-8">{index + 1}</span>
                        <div>
                          <p className="font-medium text-sm">{item.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{item.code}</p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(item.viewedAt).toLocaleString()}
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div>
            <h2 className="text-xl font-bold mb-4">偏好设置</h2>
            <div className="max-w-2xl space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">外观设置</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {typeof window !== 'undefined' && document.documentElement.classList.contains('dark') ? (
                        <Moon className="w-5 h-5" />
                      ) : (
                        <Sun className="w-5 h-5" />
                      )}
                      <div>
                        <p className="font-medium">主题模式</p>
                        <p className="text-sm text-muted-foreground">切换深色或浅色主题</p>
                      </div>
                    </div>
                    <ThemeToggle />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">数据刷新频率</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    设置实时行情数据的自动刷新间隔
                  </p>
                  <div className="flex space-x-2">
                    {['5秒', '15秒', '30秒', '60秒'].map((interval) => (
                      <Button key={interval} variant="outline" size="sm">
                        {interval}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">数据管理</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button variant="outline" className="w-full justify-start">
                    导出自选股和收藏数据
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    导入备份数据
                  </Button>
                  <Button variant="destructive" className="w-full justify-start">
                    清除所有本地数据
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
