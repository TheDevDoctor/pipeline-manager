import {
  BookOpen,
  FileText,
  ClipboardText,
  Lightbulb,
  ChartBar,
  Table,
  GraduationCap,
  Archive,
} from '@phosphor-icons/react/dist/ssr'
import { ASSET_TYPES } from '@/lib/constants/capabilities'
import type { CapabilityAsset, AssetType } from '@/lib/types/capabilities'

interface Props {
  assets: CapabilityAsset[]
}

const ASSET_ICONS: Record<string, React.ElementType> = {
  BookOpen,
  FileText,
  ClipboardText,
  Lightbulb,
  ChartBar,
  Table,
  GraduationCap,
}

// Tailwind class maps — avoids unsafe string interpolation
const COLOR_CLASSES: Record<string, { icon: string; bg: string; border: string }> = {
  violet:  { icon: 'text-violet-600',  bg: 'bg-violet-50',  border: 'border-violet-200'  },
  blue:    { icon: 'text-blue-600',    bg: 'bg-blue-50',    border: 'border-blue-200'    },
  emerald: { icon: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  amber:   { icon: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-200'   },
  cyan:    { icon: 'text-cyan-600',    bg: 'bg-cyan-50',    border: 'border-cyan-200'    },
  indigo:  { icon: 'text-indigo-600',  bg: 'bg-indigo-50',  border: 'border-indigo-200'  },
  rose:    { icon: 'text-rose-600',    bg: 'bg-rose-50',    border: 'border-rose-200'    },
}

export function CapabilityAssetsPanel({ assets }: Props) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
        <span className="text-violet-400"><Archive size={15} weight="bold" /></span>
        <p className="text-sm font-semibold text-slate-800">Knowledge Assets</p>
        <span className="ml-auto text-xs text-slate-400">{assets.length} asset{assets.length !== 1 ? 's' : ''}</span>
      </div>

      {assets.length === 0 ? (
        <div className="px-5 py-8 flex flex-col items-center text-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
            <Archive size={20} weight="duotone" className="text-violet-400" />
          </div>
          <p className="text-sm font-medium text-slate-600">No assets added yet</p>
          <p className="text-xs text-slate-400">Methodologies, templates, and case studies will appear here</p>
        </div>
      ) : (
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {assets.map((asset) => {
            const typeMeta = ASSET_TYPES[asset.type as AssetType]
            const IconComponent = typeMeta ? (ASSET_ICONS[typeMeta.icon] ?? Archive) : Archive
            const colors = typeMeta ? (COLOR_CLASSES[typeMeta.color] ?? COLOR_CLASSES.violet) : COLOR_CLASSES.violet

            return (
              <div
                key={asset.id}
                className={`rounded-xl border p-3.5 flex items-start gap-3 ${colors.bg} ${colors.border}`}
              >
                <div className={`shrink-0 w-8 h-8 rounded-lg bg-white/80 flex items-center justify-center shadow-sm`}>
                  <IconComponent size={16} weight="duotone" className={colors.icon} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 leading-snug truncate">{asset.name}</p>
                  {typeMeta && (
                    <p className={`text-[10px] font-medium mt-0.5 ${colors.icon}`}>{typeMeta.label}</p>
                  )}
                  {asset.description && (
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed line-clamp-2">{asset.description}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
