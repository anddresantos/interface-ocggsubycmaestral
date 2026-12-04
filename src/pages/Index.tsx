import { Image as ImageIcon, ListTodo, AlignLeft, PenLine, Sparkles, CloudRain } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { ChatInput } from '@/components/ChatInput'

const QUICK_ACTIONS = [
  { icon: ImageIcon, label: 'Create image' },
  { icon: ListTodo, label: 'Make a plan' },
  { icon: AlignLeft, label: 'Summarize text' },
  { icon: PenLine, label: 'Help me write' },
  { icon: Sparkles, label: 'Brainstorm' },
]

const RECENT_CHATS = [
  { id: '1', title: 'Poem of the past', time: '23 hours ago' },
  { id: '2', title: 'Assistance request', time: '2 days ago' },
  { id: '3', title: 'Analytica ideas', time: '3 weeks ago' },
]

export default function Index() {
  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 md:px-12 lg:px-24 pb-24">
      <div className="max-w-4xl mx-auto w-full flex flex-col pt-10 md:pt-16 lg:pt-20 animate-fade-in-up">
        {/* Greeting */}
        <div className="text-center space-y-3 mb-10">
          <h1 className="text-3xl md:text-4xl lg:text-[40px] font-semibold tracking-tight text-white">
            Good evening, Iqbal
          </h1>
          <p className="text-white/60 text-lg md:text-xl">How can I help you?</p>
        </div>

        {/* Main Input */}
        <div className="w-full max-w-3xl mx-auto mb-8">
          <ChatInput focused />
        </div>

        {/* Quick Actions */}
        <ScrollArea className="w-full whitespace-nowrap mb-12">
          <div className="flex w-max space-x-3 mx-auto pb-4 px-2">
            {QUICK_ACTIONS.map((action, i) => (
              <Button
                key={i}
                variant="secondary"
                className="rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-white/80 h-10 px-5 gap-2 transition-all hover:scale-105"
              >
                <action.icon className="w-4 h-4 opacity-70" />
                {action.label}
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>

        {/* Widgets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10 max-w-3xl mx-auto w-full">
          {/* Weather Widget */}
          <div className="glass-card rounded-3xl p-6 flex flex-col justify-between h-40 group cursor-pointer hover:bg-white/10 transition-colors">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-1 text-white/80 font-medium">
                Pekanbaru
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="ml-1 opacity-50"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
              <CloudRain className="w-6 h-6 text-white" />
            </div>
            <div className="flex justify-between items-end">
              <div className="text-4xl font-light text-white tracking-tighter">32°C</div>
              <div className="text-right text-sm">
                <div className="text-white/90 font-medium">Sunny</div>
                <div className="text-white/50">H:31° L:24°</div>
              </div>
            </div>
          </div>

          {/* Feature Widget */}
          <div className="glass-card rounded-3xl p-6 h-40 relative group cursor-pointer hover:bg-white/10 transition-colors overflow-hidden">
            <div className="absolute top-4 right-4 opacity-50 hover:opacity-100 transition-opacity">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </div>
            <div className="bg-white/10 text-white/90 text-[10px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 mb-3">
              <Sparkles className="w-3 h-3" /> New
            </div>
            <h3 className="text-white font-medium mb-2">Context-Aware Chat</h3>
            <p className="text-sm text-white/50 leading-relaxed pr-6">
              Your AI remembers past interactions to provide more relevant and personalized
              responses.
            </p>
          </div>
        </div>

        {/* Recent Chats */}
        <div className="max-w-3xl mx-auto w-full">
          <div className="flex items-center gap-2 mb-4 text-white/80 hover:text-white cursor-pointer transition-colors w-max">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="font-medium text-sm">Your recent chats</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </div>

          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex w-max space-x-4 pb-4">
              {RECENT_CHATS.map((chat) => (
                <Link to={`/chat/${chat.id}`} key={chat.id}>
                  <div className="glass-card rounded-2xl p-5 w-64 h-32 flex flex-col justify-between group hover:bg-white/10 transition-all hover:-translate-y-1">
                    <div className="text-white/40 group-hover:text-white/60 transition-colors">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-white font-medium text-sm mb-1 truncate">{chat.title}</h4>
                      <p className="text-white/40 text-xs">{chat.time}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <ScrollBar orientation="horizontal" className="hidden" />
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
