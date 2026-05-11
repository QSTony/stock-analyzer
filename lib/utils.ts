import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(num: number, decimals = 2): string {
  if (num >= 1e8) return (num / 1e8).toFixed(2) + '亿'
  if (num >= 1e4) return (num / 1e4).toFixed(2) + '万'
  return num.toFixed(decimals)
}

export function formatPercent(num: number): string {
  return `${num >= 0 ? '+' : ''}${num.toFixed(2)}%`
}

export function formatPrice(price: number): string {
  return price.toFixed(2)
}

export function getChangeColor(value: number): string {
  if (value > 0) return 'text-emerald-500'
  if (value < 0) return 'text-red-500'
  return 'text-muted-foreground'
}

export function getChangeBgColor(value: number): string {
  if (value > 0) return 'bg-emerald-500/10 text-emerald-500'
  if (value < 0) return 'bg-red-500/10 text-red-500'
  return 'bg-muted text-muted-foreground'
}
