'use server'

import { runDataQualityChecks } from '@/lib/data/data-quality'
import type { DataQualityReport } from '@/lib/data/data-quality'

export async function runDataQualityCheck(): Promise<DataQualityReport> {
  return runDataQualityChecks()
}
