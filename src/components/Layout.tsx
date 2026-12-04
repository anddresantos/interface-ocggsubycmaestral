import { Outlet } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { Header } from '@/components/Header'

export default function Layout() {
  return (
    <div className="min-h-screen bg-[#060b14] text-foreground font-sans relative selection:bg-indigo-500/30 overflow-hidden">
      {/* Complex Ambient Background Gradients */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden mix-blend-screen opacity-80">
        <div
          className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-[#1a4b5c] rounded-full blur-[140px] opacity-40 animate-pulse"
          style={{ animationDuration: '8s' }}
        />
        <div
          className="absolute bottom-[-10%] right-[-20%] w-[70%] h-[70%] bg-[#5c3716] rounded-full blur-[150px] opacity-30 animate-pulse"
          style={{ animationDuration: '12s' }}
        />
        <div
          className="absolute top-[30%] right-[10%] w-[40%] h-[40%] bg-[#2d3b6e] rounded-full blur-[120px] opacity-40 animate-pulse"
          style={{ animationDuration: '10s' }}
        />
        <div className="absolute top-[10%] left-[30%] w-[30%] h-[30%] bg-[#162544] rounded-full blur-[100px] opacity-50" />
      </div>

      <SidebarProvider className="relative z-10">
        <AppSidebar />
        <SidebarInset className="bg-transparent flex flex-col h-screen overflow-hidden">
          <Header />
          <main className="flex-1 overflow-hidden relative">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}
