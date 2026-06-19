'use client'
import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User } from 'lucide-react'
import BottomNav from '@/components/BottomNav'

interface Message { role: 'user' | 'assistant'; content: string }

const STARTERS = [
  'How did I sleep last night?',
  'Am I ready to train today?',
  'What does my HRV mean?',
  'How is my stress this week?',
]

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function send(text?: string) {
    const content = (text || input).trim()
    if (!content || loading) return

    const userMsg: Message = { role: 'user', content }
    const next = [...messages, userMsg]
    setMessages(next)
    setInput('')
    setLoading(true)

    const aiMsg: Message = { role: 'assistant', content: '' }
    setMessages([...next, aiMsg])

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: next }),
    })

    if (!res.body) { setLoading(false); return }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let full = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      full += decoder.decode(value, { stream: true })
      setMessages([...next, { role: 'assistant', content: full }])
    }

    setLoading(false)
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: '#0a0a0a' }}>
      {/* Header */}
      <div style={{
        padding: '56px 16px 14px',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)',
        background: '#141414', borderBottom: '1px solid #2a2a2a',
        display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
      }}>
        <div style={{
          width: 38, height: 38, borderRadius: 12,
          background: 'rgba(0,175,185,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Bot size={20} color="#00afb9" />
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#f0f0f0' }}>AI Fitness Coach</div>
          <div style={{ fontSize: 11, color: '#00afb9' }}>● Powered by your Garmin data</div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 20, paddingBottom: 40 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 20,
              background: 'rgba(0,175,185,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Bot size={32} color="#00afb9" />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#f0f0f0', marginBottom: 6 }}>Your AI Coach</div>
              <div style={{ fontSize: 13, color: '#666', maxWidth: 280 }}>Ask me anything about your health data, training load, sleep, recovery, or fitness goals.</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', maxWidth: 320 }}>
              {STARTERS.map(s => (
                <button key={s} onClick={() => send(s)} style={{
                  background: '#141414', border: '1px solid #2a2a2a', borderRadius: 12,
                  padding: '10px 14px', color: '#888', fontSize: 13, cursor: 'pointer', textAlign: 'left',
                  transition: 'border-color 0.15s, color 0.15s',
                }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex', gap: 10,
            flexDirection: m.role === 'user' ? 'row-reverse' : 'row',
            animation: 'fadeIn 0.2s ease',
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: 10, flexShrink: 0,
              background: m.role === 'user' ? 'rgba(0,175,185,0.2)' : '#1e1e1e',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginTop: 2,
            }}>
              {m.role === 'user' ? <User size={16} color="#00afb9" /> : <Bot size={16} color="#888" />}
            </div>
            <div style={{
              maxWidth: '78%',
              background: m.role === 'user' ? 'rgba(0,175,185,0.12)' : '#141414',
              border: `1px solid ${m.role === 'user' ? 'rgba(0,175,185,0.25)' : '#2a2a2a'}`,
              borderRadius: m.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
              padding: '10px 14px',
              fontSize: 14, lineHeight: 1.6, color: '#e0e0e0',
              whiteSpace: 'pre-wrap',
            }}>
              {m.content}
              {loading && i === messages.length - 1 && m.role === 'assistant' && !m.content && (
                <span style={{ display: 'flex', gap: 4, padding: '2px 0' }}>
                  {[0, 1, 2].map(n => (
                    <span key={n} style={{
                      width: 6, height: 6, borderRadius: '50%', background: '#00afb9',
                      animation: `bounce 1s ease infinite ${n * 0.15}s`,
                    }} />
                  ))}
                </span>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px 16px',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 76px)',
        background: '#141414', borderTop: '1px solid #2a2a2a',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask your coach…"
            rows={1}
            style={{
              flex: 1, background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 12,
              padding: '10px 14px', color: '#f0f0f0', fontSize: 14, resize: 'none',
              outline: 'none', fontFamily: 'inherit', lineHeight: 1.5,
              maxHeight: 120, overflowY: 'auto',
            }}
          />
          <button onClick={() => send()} disabled={!input.trim() || loading} style={{
            width: 42, height: 42, borderRadius: 12, flexShrink: 0,
            background: input.trim() && !loading ? '#00afb9' : '#2a2a2a',
            border: 'none', cursor: input.trim() && !loading ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.15s',
          }}>
            <Send size={18} color={input.trim() && !loading ? '#fff' : '#555'} />
          </button>
        </div>
      </div>

      <BottomNav />

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-6px); } }
      `}</style>
    </div>
  )
}
