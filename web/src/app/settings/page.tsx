import { Gear } from '@phosphor-icons/react/dist/ssr'
import { DataQualityPanel } from './DataQualityPanel'

export const metadata = { title: 'Settings — Pipeline Manager' }

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Application configuration and data health.</p>
      </div>

      {/* Data health card */}
      <DataQualityPanel />

      {/* About card */}
      <div className="rounded-2xl border border-slate-200/60 bg-white shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <span className="text-violet-400 shrink-0"><Gear size={15} weight="bold" /></span>
          <p className="text-sm font-semibold text-slate-800">Environment</p>
        </div>
        <dl className="mt-4 space-y-2 text-xs">
          <div className="flex gap-4">
            <dt className="text-slate-500 w-36 shrink-0">Database</dt>
            <dd className="font-mono text-slate-700">Postgres (Neon)</dd>
          </div>
          <div className="flex gap-4">
            <dt className="text-slate-500 w-36 shrink-0">Environment</dt>
            <dd className="font-mono text-slate-700">{process.env.NODE_ENV}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
