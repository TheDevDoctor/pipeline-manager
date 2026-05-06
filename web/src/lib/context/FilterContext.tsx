'use client'

import { createContext, useContext, useState } from 'react'
import type { ValuationBasis, RegionFilter } from '../types/pipeline'

interface FilterContextValue {
  basis: ValuationBasis
  setBasis: (b: ValuationBasis) => void
  region: RegionFilter
  setRegion: (r: RegionFilter) => void
}

const FilterContext = createContext<FilterContextValue>({
  basis: 'Total Value',
  setBasis: () => {},
  region: 'All Markets',
  setRegion: () => {},
})

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [basis, setBasis] = useState<ValuationBasis>('Total Value')
  const [region, setRegion] = useState<RegionFilter>('All Markets')
  return (
    <FilterContext.Provider value={{ basis, setBasis, region, setRegion }}>
      {children}
    </FilterContext.Provider>
  )
}

export function useFilter() {
  return useContext(FilterContext)
}
