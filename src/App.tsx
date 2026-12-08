import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Index from './pages/Index'
import SampleChat from './pages/SampleChat'
import Conversation from './pages/Conversation'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'

/** Conversas de exemplo (cards "chats recentes" do hub): continuam em /chat/1..3. */
const SAMPLE_CHAT_IDS = new Set(['1', '2', '3'])

/**
 * /chat/:id serve DOIS tipos de conversa: os exemplos antigos (conteúdo
 * fixo, sem especialista) e as conversas reais do histórico do hub (com
 * mensagens salvas e o fluxo completo do hub).
 */
function ChatRoute() {
  const { id } = useParams()
  return id && SAMPLE_CHAT_IDS.has(id) ? <SampleChat /> : <Conversation />
}

const App = () => (
  <BrowserRouter>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Index />} />
          <Route path="/chat/:id" element={<ChatRoute />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </TooltipProvider>
  </BrowserRouter>
)

export default App
