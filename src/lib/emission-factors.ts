import factorDb from '@/data/emission-factors.json'
import type { EmissionFactor, EmissionFactorDatabase } from './types'

const db = factorDb as EmissionFactorDatabase

export function getAllFactors(): EmissionFactor[] {
  return db.factors
}

export function getFactorById(id: string): EmissionFactor | undefined {
  return db.factors.find((f) => f.id === id)
}

export function getFactorsByCategory(category: string): EmissionFactor[] {
  return db.factors.filter((f) => f.category === category)
}

export function getFactorsByScope(scope: 1 | 2 | 3): EmissionFactor[] {
  return db.factors.filter((f) => f.scope === scope)
}

export function getCategories(): string[] {
  return [...new Set(db.factors.map((f) => f.category))]
}

export function getSourceInfo(sourceKey: string) {
  return db.sources[sourceKey]
}

export function calculateCO2e(
  quantity: number,
  factorId: string
): { co2e_kg: number; factor: EmissionFactor } | null {
  const factor = getFactorById(factorId)
  if (!factor) return null
  return {
    co2e_kg: quantity * factor.value,
    factor,
  }
}

export { db as factorDatabase }
