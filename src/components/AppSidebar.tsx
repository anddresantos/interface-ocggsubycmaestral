import { Link, useLocation } from 'react-router-dom'
import {
  Brain,
  Plus,
  Home,
  Globe,
  Folder,
  Clock,
  Settings,
  Sparkles,
  ChevronDown,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

const FOLDERS = [
  { id: '1', title: 'Selasa', icon: Folder },
  { id: '2', title: 'Analytica ideas', icon: Folder },
]

const HISTORY = [
  { id: 'h1', title: 'Poem of the past', icon: Clock },
  { id: 'h2', title: 'Assistance request', icon: Clock },
  { id: 'h3', title: 'What is this?', icon: Clock },
  { id: 'h4', title: 'Analytica ideas', icon: Clock },
]

export function AppSidebar() {
  const location = useLocation()

  return (
    <Sidebar className="border-none md:border-r md:border-r-white/5 bg-black/20 backdrop-blur-xl">
      <SidebarHeader className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 px-2">
            <Brain className="w-6 h-6 text-indigo-400" />
            <span className="font-bold text-lg tracking-tight">synapse</span>
          </Link>
          <SidebarTrigger className="text-white/50 hover:text-white" />
        </div>

        <Button className="w-full justify-start gap-2 bg-white/5 hover:bg-white/15 text-white border border-white/5 shadow-sm h-10 rounded-xl transition-all">
          <Plus className="w-4 h-4" />
          New Chat
        </Button>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location.pathname === '/'}>
                  <Link to="/">
                    <Home className="w-4 h-4" />
                    <span>Home</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link to="/">
                    <Globe className="w-4 h-4" />
                    <span>Explore Synapse AI</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-white/40 flex justify-between items-center group/label">
            Folder
            <Plus className="w-3 h-3 opacity-0 group-hover/label:opacity-100 cursor-pointer" />
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {FOLDERS.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton asChild>
                    <a href="#" className="text-white/70">
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-white/40">History</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {HISTORY.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === '/chat/1' && item.id === 'h2'}
                  >
                    <Link to="/chat/1" className="text-white/70">
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-4">
        <div className="glass-card rounded-2xl p-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl" />
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <h4 className="font-medium text-sm text-white">Synapse Pro</h4>
          </div>
          <p className="text-xs text-white/50 mb-4 leading-relaxed">
            Enjoy more features like priority processing, custom AI models, and unlimited access
          </p>
          <Button
            variant="secondary"
            className="w-full bg-white/10 hover:bg-white/20 text-white border-white/5 rounded-lg h-9 text-xs"
          >
            Upgrade Plan
          </Button>
        </div>

        <div className="flex items-center justify-between px-2 py-1 rounded-xl glass-hover cursor-pointer group">
          <div className="flex items-center gap-3">
            <Avatar className="w-8 h-8 border border-white/10">
              <AvatarImage src="https://img.usecurling.com/ppl/thumbnail?gender=male&seed=1" />
              <AvatarFallback>MI</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-white/90 group-hover:text-white">
                Muhammad Iqbal
              </span>
              <span className="text-xs text-white/40">Free Plan</span>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-white/30 group-hover:text-white/60" />
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
