import { Brain } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface ChatMessageProps {
  role: 'user' | 'assistant'
  content: string | React.ReactNode
  className?: string
}

export function ChatMessage({ role, content, className }: ChatMessageProps) {
  const isUser = role === 'user'

  return (
    <div
      className={cn(
        'flex w-full gap-4 max-w-4xl animate-slide-up-fade',
        isUser ? 'justify-end' : 'justify-start',
        className,
      )}
    >
      {!isUser && (
        <div className="flex-shrink-0 mt-1">
          <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
            <Brain className="w-4 h-4 text-white/70" />
          </div>
        </div>
      )}

      <div
        className={cn(
          'flex flex-col gap-2 max-w-[85%] md:max-w-[75%]',
          isUser ? 'items-end' : 'items-start',
        )}
      >
        <div
          className={cn(
            'px-5 py-3.5 rounded-2xl text-[15px] leading-relaxed',
            isUser ? 'glass-card rounded-tr-sm text-white' : 'bg-transparent text-white/90',
          )}
        >
          {typeof content === 'string' ? <p className="whitespace-pre-wrap">{content}</p> : content}
        </div>
      </div>

      {isUser && (
        <div className="flex-shrink-0 mt-1">
          <Avatar className="w-8 h-8 border border-white/10">
            <AvatarImage src="https://img.usecurling.com/ppl/thumbnail?gender=male&seed=1" />
            <AvatarFallback>MI</AvatarFallback>
          </Avatar>
        </div>
      )}
    </div>
  )
}
