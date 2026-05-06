'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { getRecords, getStreakDays, getTodayRecords } from '@/lib/storage'

interface Props {
  onStartFocus: () => void
  onStartWalk: () => void
  onViewRecords: () => void
}

export default function HomeHero({ onStartFocus, onStartWalk, onViewRecords }: Props) {
  const [stats, setStats] = useState({ streak: 0, todayFocus: 0, todayWalk: false })

  useEffect(() => {
    const today = getTodayRecords()
    setStats({
      streak: getStreakDays(),
      todayFocus: Math.min(today.filter((r) => r.type === 'focus' && r.completed).length, 3),
      todayWalk: today.some((r) => r.type === 'walk' && r.completed),
    })
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好'
  const timeHint = hour >= 6 && hour < 10 ? '上午是散步好时机 ☀️' : hour >= 17 && hour < 20 ? '傍晚是散步好时机 🌅' : hour >= 10 && hour < 17 ? '窗前聚焦练习时间到 👁️' : '注意眼睛休息 🌙'

  const todayDone = stats.todayFocus >= 3 && stats.todayWalk
  const todayPartial = stats.todayFocus > 0 || stats.todayWalk

  return (
    <div className="flex flex-col items-center justify-center min-h-svh px-6 py-12 text-center relative overflow-hidden">
      {/* Background orbs – use absolute (not fixed) for iOS Safari compat */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-sky-600/12 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-64 h-64 bg-violet-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-sm w-full">
        {/* Logo */}
        <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="text-6xl mb-5">👁️</motion.div>

        <h1 className="text-3xl font-bold text-white mb-1">眼睛训练助手</h1>
        <p className="text-gray-400 text-sm mb-6">三焦点晶体术后科学视力强化</p>

        <p className="text-gray-400 text-sm">{greeting} 👋 · {timeHint}</p>

        {/* Today status */}
        <div className="mt-4 mb-6 grid grid-cols-2 gap-2">
          <StatusCard icon="👁️" label="聚焦练习" done={stats.todayFocus} target={3} unit="次" />
          <StatusCard icon="🚶" label="户外散步" done={stats.todayWalk ? 1 : 0} target={1} unit="次" />
        </div>

        {stats.streak > 0 && (
          <div className="flex items-center justify-center gap-2 mb-6">
            <span className="text-orange-400 text-lg">🔥</span>
            <span className="text-white font-semibold">{stats.streak}</span>
            <span className="text-gray-400 text-sm">天连续打卡</span>
          </div>
        )}

        {/* CTA buttons */}
        <div className="space-y-3">
          <button onClick={onStartFocus}
            className="w-full py-4 bg-sky-600 active:bg-sky-700 hover:bg-sky-500 text-white rounded-2xl font-semibold transition-colors shadow-xl shadow-sky-500/15 flex items-center justify-center gap-3">
            <span className="text-xl">👁️</span>
            <div className="text-left">
              <div className="text-base">三距离聚焦练习</div>
              <div className="text-sky-200/70 text-xs">15轮·每轮55秒，约14分钟</div>
            </div>
          </button>

          <button onClick={onStartWalk}
            className="w-full py-3.5 bg-emerald-600/80 active:bg-emerald-700 hover:bg-emerald-600 text-white rounded-2xl font-semibold transition-colors flex items-center justify-center gap-3">
            <span className="text-xl">🚶</span>
            <div className="text-left">
              <div className="text-base">户外散步计时</div>
              <div className="text-emerald-200/70 text-xs">30分钟，放松视觉系统</div>
            </div>
          </button>

          <button onClick={onViewRecords}
            className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-2xl font-medium transition-all text-sm">
            查看训练记录 →
          </button>
        </div>

        {/* Doctor's reminder */}
        <div className="mt-6 p-4 bg-white/4 border border-white/8 rounded-2xl text-xs text-gray-500 space-y-1 text-left">
          <div className="text-gray-400 font-medium mb-1.5">医生提醒</div>
          <div>💧 练习前先滴人工泪液</div>
          <div>💡 光线充足再开始</div>
          <div>⛔ 模糊明显加重立即停止</div>
          <div>📵 每天最多2次，不要过量</div>
        </div>
      </div>
    </div>
  )
}

function StatusCard({ icon, label, done, target, unit }: { icon: string; label: string; done: number; target: number; unit: string }) {
  const isComplete = done >= target
  return (
    <div className={`p-3 rounded-xl border text-left transition-all ${isComplete ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-white/4 border-white/10'}`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-base">{icon}</span>
        {isComplete && <span className="text-emerald-400 text-xs">✓</span>}
      </div>
      <div className="text-white text-xs font-medium">{label}</div>
      <div className={`text-xs mt-0.5 ${isComplete ? 'text-emerald-400' : 'text-gray-500'}`}>
        {done}/{target} {unit}
      </div>
    </div>
  )
}
