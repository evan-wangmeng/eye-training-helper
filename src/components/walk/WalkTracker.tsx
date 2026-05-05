'use client'
import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { saveRecord } from '@/lib/storage'

interface Props {
  onBack: () => void
}

export default function WalkTracker({ onBack }: Props) {
  const [state, setState] = useState<'idle' | 'walking' | 'done'>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [minutes, setMinutes] = useState(30)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const sessionId = useRef('')

  const target = minutes * 60
  const progress = Math.min(elapsed / target, 1)

  const start = () => {
    sessionId.current = `walk_${Date.now()}`
    setState('walking')
    setElapsed(0)
  }

  const stop = (done = false) => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (sessionId.current) {
      saveRecord({
        id: sessionId.current,
        date: new Date().toISOString(),
        type: 'walk',
        walkMinutes: Math.round(elapsed / 60),
        completed: done,
        durationSeconds: elapsed,
      })
    }
    if (done) setState('done')
    else { setState('idle'); setElapsed(0) }
  }

  useEffect(() => {
    if (state !== 'walking') return
    intervalRef.current = setInterval(() => {
      setElapsed((e) => {
        if (e + 1 >= target) { stop(true); return target }
        return e + 1
      })
    }, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [state, target])

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const tips = [
    '👁️ 每2–3分钟，望一次远处建筑或树梢',
    '📵 不要低头看手机',
    '☀️ 有眩光可戴太阳镜，不要眯眼',
    '🚶 正常散步节奏，避免强烈阳光直射',
  ]

  return (
    <div className="max-w-sm mx-auto px-6 py-8 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="text-white text-lg font-bold">户外散步计时</h2>
      </div>

      {state === 'done' ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12 space-y-4">
          <div className="text-6xl">🎉</div>
          <div className="text-2xl font-bold text-white">散步完成！</div>
          <div className="text-gray-400">已散步 {Math.round(elapsed / 60)} 分钟</div>
          <button onClick={onBack} className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-semibold transition-colors mt-4">
            返回首页
          </button>
        </motion.div>
      ) : (
        <>
          {/* Duration selector */}
          {state === 'idle' && (
            <div>
              <div className="text-gray-400 text-sm mb-3">目标时长</div>
              <div className="flex gap-2">
                {[20, 30, 45].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMinutes(m)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      minutes === m ? 'bg-emerald-600 text-white' : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'
                    }`}
                  >
                    {m}分钟
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Timer circle */}
          <div className="flex flex-col items-center py-4">
            <div className="relative w-56 h-56">
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                <motion.circle
                  cx="100" cy="100" r="88" fill="none"
                  stroke="#10b981" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 88}
                  animate={{ strokeDashoffset: 2 * Math.PI * 88 * (1 - progress) }}
                  transition={{ duration: 0.8 }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-5xl font-mono font-bold text-white">{formatTime(elapsed)}</div>
                <div className="text-emerald-400 text-sm mt-1">/ {formatTime(target)}</div>
                {state === 'walking' && (
                  <motion.div
                    animate={{ opacity: [1, 0.4, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="text-xs text-gray-400 mt-2"
                  >
                    🚶 步行中
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-3">
            {state === 'idle' ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={start}
                className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-semibold transition-colors shadow-lg shadow-emerald-500/20"
              >
                开始计时
              </motion.button>
            ) : (
              <>
                <button
                  onClick={() => stop(true)}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-medium transition-colors"
                >
                  完成散步
                </button>
                <button
                  onClick={() => stop(false)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-2xl font-medium transition-all"
                >
                  取消
                </button>
              </>
            )}
          </div>

          {/* Tips */}
          <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-2">
            <div className="text-white text-xs font-semibold mb-2">散步时记住</div>
            {tips.map((t, i) => (
              <div key={i} className="text-xs text-gray-400">{t}</div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
