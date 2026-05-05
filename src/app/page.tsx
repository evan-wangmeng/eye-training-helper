'use client'
import { useState, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AppSettings, PostureData } from '@/types'
import { getSettings, saveSettings } from '@/lib/storage'
import HomeHero from '@/components/ui/HomeHero'
import FocusSession from '@/components/training/FocusSession'
import WalkTracker from '@/components/walk/WalkTracker'
import TrainingRecords from '@/components/records/TrainingRecords'
import PoseDetector from '@/components/pose/PoseDetector'
import SettingsPanel from '@/components/ui/SettingsPanel'

type View = 'home' | 'focus' | 'walk' | 'records'

const pv = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.22 } },
  exit: { opacity: 0, x: -16, transition: { duration: 0.18 } },
}

export default function App() {
  const [view, setView] = useState<View>('home')
  const [settings, setSettings] = useState<AppSettings>(getSettings())
  const [showSettings, setShowSettings] = useState(false)
  const [postureAdvice, setPostureAdvice] = useState('')
  const lastAdvice = useRef(0)

  const handleSettings = (s: AppSettings) => { setSettings(s); saveSettings(s) }

  const handlePostureData = useCallback(async (data: PostureData) => {
    if (!settings.aiApiKey) return
    const now = Date.now()
    if (now - lastAdvice.current < 30000) return
    const hasIssue = data.shoulderSlope > 5 || data.spineAlignment < 0.85 || Math.abs(data.headForward) > 8
    if (!hasIssue) return
    lastAdvice.current = now
    try {
      const res = await fetch('/api/posture-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postureData: data, apiKey: settings.aiApiKey, model: settings.aiModel }),
      })
      const json = await res.json()
      if (json.advice) {
        setPostureAdvice(json.advice)
        if (settings.enableVoice && typeof window !== 'undefined') {
          const u = new SpeechSynthesisUtterance(json.advice)
          u.lang = 'zh-CN'; u.rate = settings.voiceRate
          window.speechSynthesis.speak(u)
        }
        setTimeout(() => setPostureAdvice(''), 10000)
      }
    } catch { /* silent */ }
  }, [settings])

  const showNav = view === 'home' || view === 'records'

  return (
    <div className="relative min-h-screen bg-[#080c14]">
      {/* Nav */}
      {showNav && (
        <nav className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3 bg-[#080c14]/85 backdrop-blur-xl border-b border-white/5">
          <button onClick={() => setView('home')} className="text-white font-semibold hover:text-sky-300 transition-colors flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap text-sm">
            <span className="text-base">👁️</span>眼睛训练助手
          </button>
          <div className="flex items-center gap-2">
            <NavBtn active={view === 'home'} onClick={() => setView('home')}>首页</NavBtn>
            <NavBtn active={view === 'records'} onClick={() => setView('records')}>记录</NavBtn>
            <button onClick={() => setShowSettings(true)} title="设置"
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-all">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </nav>
      )}

      <main className={showNav ? 'pt-16' : ''}>
        <AnimatePresence mode="wait" initial={false}>
          {view === 'home' && (
            <div key="home">
              <HomeHero onStartFocus={() => setView('focus')} onStartWalk={() => setView('walk')} onViewRecords={() => setView('records')} />
            </div>
          )}
          {view === 'focus' && (
            <motion.div key="focus" variants={pv} initial="initial" animate="animate" exit="exit" className="relative">
              <FocusSession onComplete={() => setView('records')} onBack={() => setView('home')} />
              {settings.enableCamera && (
                <div className="fixed bottom-4 right-4 z-30 w-60">
                  <PoseDetector enabled={settings.enableCamera} onPostureData={handlePostureData} />
                  {postureAdvice && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className="mt-2 p-3 bg-amber-500/15 border border-amber-500/25 rounded-xl text-amber-300 text-xs">
                      🤖 {postureAdvice}
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>
          )}
          {view === 'walk' && (
            <motion.div key="walk" variants={pv} initial="initial" animate="animate" exit="exit">
              <WalkTracker onBack={() => setView('home')} />
            </motion.div>
          )}
          {view === 'records' && (
            <motion.div key="records" variants={pv} initial="initial" animate="animate" exit="exit">
              <TrainingRecords />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} onChange={handleSettings} />}
      </AnimatePresence>
    </div>
  )
}

function NavBtn({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${active ? 'bg-sky-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}>
      {children}
    </button>
  )
}
