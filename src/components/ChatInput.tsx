import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Paperclip, Globe, Mic, ChevronDown, ChevronUp } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface ChatInputProps {
  className?: string
  focused?: boolean
}

export function ChatInput({ className, focused }: ChatInputProps) {
  const [text, setText] = useState('')

  return (
    <div
      className={cn(
        'relative glass rounded-[24px] overflow-hidden transition-all duration-300 ease-out flex flex-col group',
        focused && 'ring-1 ring-white/20 bg-white/10',
        className,
      )}
    >
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-[80px] bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 resize-none text-white placeholder:text-white/40 text-base md:text-lg px-6 pt-5 pb-2"
        placeholder="Ask Synapse AI.."
      />

      <div className="flex items-center justify-between px-4 pb-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="secondary"
              size="sm"
              className="bg-white/5 hover:bg-white/10 border border-white/5 text-white/70 rounded-full h-8 px-4 font-normal gap-2"
            >
              Synapse 0.11
              <ChevronDown className="w-3 h-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="bg-black/80 backdrop-blur-xl border-white/10 rounded-xl text-white"
          >
            <DropdownMenuItem className="focus:bg-white/10">Synapse 0.11</DropdownMenuItem>
            <DropdownMenuItem className="focus:bg-white/10">Synapse 1.0 Pro</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10"
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 rounded-full text-white/50 hover:text-white hover:bg-white/10"
          >
            <Globe className="w-4 h-4" />
          </Button>
          <Button
            variant="default"
            size="icon"
            className="w-8 h-8 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white ml-1 transition-all duration-200"
          >
            {text.length > 0 ? (
              <ChevronUp className="w-4 h-4 animate-in fade-in zoom-in duration-200" />
            ) : (
              <Mic className="w-4 h-4 animate-in fade-in zoom-in duration-200" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
