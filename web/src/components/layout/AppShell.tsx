import { FilterProvider } from '@/lib/context/FilterContext'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { getInProgressCount } from '@/lib/data/projects'

export async function AppShell({ children }: { children: React.ReactNode }) {
  const inProgressCount = await getInProgressCount()
  return (
    <FilterProvider>
      <div className="flex min-h-[100dvh] bg-[#f9fafb]">
        <Sidebar inProgressCount={inProgressCount} />
        <div className="flex flex-col flex-1 min-w-0">
          <TopBar />
          <main className="flex-1 p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </FilterProvider>
  )
}
