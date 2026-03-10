import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCO2e(kgCO2e: number): string {
  if (kgCO2e >= 1_000_000) {
    return `${(kgCO2e / 1_000_000).toFixed(2)} tCO2e M`
  }
  if (kgCO2e >= 1_000) {
    return `${(kgCO2e / 1_000).toFixed(2)} tCO2e`
  }
  return `${kgCO2e.toFixed(2)} kgCO2e`
}

export function kgToTonnes(kg: number): number {
  return kg / 1000
}

export function formatNumber(n: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

export function scopeColor(scope: 1 | 2 | 3): string {
  const colors: Record<number, string> = {
    1: '#ef4444',
    2: '#f97316',
    3: '#3b82f6',
  }
  return colors[scope] ?? '#6b7280'
}

export function scopeBgClass(scope: 1 | 2 | 3): string {
  const classes: Record<number, string> = {
    1: 'bg-red-100 text-red-800',
    2: 'bg-orange-100 text-orange-800',
    3: 'bg-blue-100 text-blue-800',
  }
  return classes[scope] ?? 'bg-gray-100 text-gray-800'
}

export function verificationBadgeClass(status: string): string {
  const map: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    flagged: 'bg-red-100 text-red-800',
    excluded: 'bg-gray-100 text-gray-500 line-through',
  }
  return map[status] ?? 'bg-gray-100 text-gray-800'
}
