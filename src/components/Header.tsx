import { Palette, Share, Star, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useLocation } from 'react-router-dom'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useIsMobile } from '@/hooks/use-mobile'

export function Header() {
  const location = useLocation()
  const isChat = location.pathname.startsWith('/chat')
  const isMobile = useIsMobile()

  return (
    <header className="flex items-center justify-between p-4 h-16 shrink-0 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {isMobile && <SidebarTrigger />}
        {isChat && (
          <div className="flex items-center gap-3 animate-fade-in">
            <h2 className="font-semibold text-sm md:text-base">Assistance request</h2>
            <Badge
              variant="secondary"
              className="bg-white/10 hover:bg-white/15 text-xs font-normal border-white/10"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mr-1.5" />
              Private
            </Badge>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 md:gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="hidden sm:flex rounded-full text-white/70 hover:text-white glass-hover"
        >
          <Palette className="w-4 h-4 mr-2" />
          Appearance
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-white/70 hover:text-white glass-hover"
        >
          <Share className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-white/70 hover:text-white glass-hover"
        >
          <Star className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-white/70 hover:text-white glass-hover"
        >
          <Settings className="w-4 h-4" />
        </Button>
      </div>
    </header>
  )
}
