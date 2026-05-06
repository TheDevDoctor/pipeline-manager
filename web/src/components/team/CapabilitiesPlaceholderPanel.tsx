import { Star } from '@phosphor-icons/react/dist/ssr'
import { Card, CardHeader } from '@/components/ui/Card'

export function CapabilitiesPlaceholderPanel() {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <CardHeader
          icon={<Star size={15} weight="bold" />}
          title="Skills & Capabilities"
          meta={
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded-full">
              Phase 3
            </span>
          }
        />
      </div>
      <div className="px-5 pb-6 flex flex-col items-center text-center gap-3 py-4">
        <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
          <Star size={20} weight="duotone" className="text-violet-400" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-600">Capabilities coming in Phase 3</p>
          <p className="text-xs text-slate-400 mt-1 max-w-[220px]">
            Skills, service lines, and competency profiles will be added when the Capabilities module is built.
          </p>
        </div>
      </div>
    </Card>
  )
}
