'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { getRecords, getStreakDays } from '@/lib/storage'
import { TrainingRecord } from '@/types'

export default function TrainingRecords() {
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [streak, setStreak] = useState(0)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => { setRecords(getRecords()); setStreak(getStreakDays()) }, [])

  const focusSessions = records.filter((r) => r.type === 'focus' && r.completed)
  const walkSessions = records.filter((r) => r.type === 'walk' && r.completed)
  const totalFocusRounds = focusSessions.reduce((s, r) => s + (r.rounds ?? 0), 0)
  const totalWalkMins = walkSessions.reduce((s, r) => s + (r.walkMinutes ?? 0), 0)

  const [year, month] = selectedMonth.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDow = new Date(year, month - 1, 1).getDay()

  const byDay = new Map<number, TrainingRecord[]>()
  for (const r of records) {
    const d = new Date(r.date)
    if (d.getFullYear() === year && d.getMonth() + 1 === month) {
      const day = d.getDate(); if (!byDay.has(day)) byDay.set(day, []); byDay.get(day)!.push(r)
    }
  }

  const weeklyData = getWeeklyData(records)
  const prevMonth = () => { const d = new Date(year, month - 2, 1); setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`) }
  const nextMonth = () => { const d = new Date(year, month, 1); setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`) }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
      <h2 className="text-2xl font-bold text-white">训练记录</h2>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon="🔥" value={streak} unit="天" label="连续打卡" color="sky" />
        <StatCard icon="👁️" value={focusSessions.length} unit="次" label="聚焦练习" color="violet" />
        <StatCard icon="🎯" value={totalFocusRounds} unit="轮" label="累计轮次" color="amber" />
        <StatCard icon="🚶" value={totalWalkMins} unit="分钟" label="累计散步" color="emerald" />
      </div>

      {/* Calendar */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <span className="text-white font-semibold text-sm">{year} 年 {month} 月</span>
          <button onClick={nextMonth} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <div className="grid grid-cols-7 mb-1">
          {['日','一','二','三','四','五','六'].map((d) => (
            <div key={d} className="text-center text-gray-600 text-xs py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDow }, (_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1, recs = byDay.get(day) || []
            const hasCompleted = recs.some((r) => r.completed)
            const hasPartial = recs.length > 0 && !hasCompleted
            const n = new Date(), isToday = n.getDate() === day && n.getMonth()+1 === month && n.getFullYear() === year
            const hasFocus = recs.some((r) => r.type === 'focus' && r.completed)
            const hasWalk = recs.some((r) => r.type === 'walk' && r.completed)
            return (
              <div key={day} title={hasFocus && hasWalk ? '聚焦+散步' : hasFocus ? '聚焦练习' : hasWalk ? '散步' : ''}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-medium transition-all relative ${
                  hasCompleted ? 'bg-sky-500 text-white shadow shadow-sky-500/30'
                  : hasPartial ? 'bg-sky-500/30 text-sky-300'
                  : isToday ? 'border border-sky-500/50 text-sky-400'
                  : 'text-gray-600 hover:bg-white/5'
                }`}
              >
                {day}
                {hasFocus && hasWalk && <div className="absolute bottom-0.5 w-1 h-1 bg-emerald-400 rounded-full" />}
              </div>
            )
          })}
        </div>
        <div className="flex gap-4 mt-3 text-xs text-gray-500 flex-wrap">
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-sky-500 rounded inline-block" /> 已完成</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-sky-500/30 rounded inline-block" /> 部分</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 rounded-full inline-block" /> 聚焦+散步</span>
        </div>
      </div>

      {/* Weekly chart */}
      {weeklyData.some((d) => d.focus > 0 || d.walk > 0) && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <div className="text-white font-semibold text-sm mb-4">近8周训练频次</div>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={weeklyData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="week" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} labelStyle={{ color: '#e5e7eb' }} />
              <Bar dataKey="focus" name="聚焦练习" fill="#0ea5e9" radius={[3,3,0,0]} />
              <Bar dataKey="walk" name="散步" fill="#10b981" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent */}
      {records.length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <div className="text-white font-semibold text-sm mb-3">最近记录</div>
          <div className="space-y-2">
            {[...records].reverse().slice(0, 6).map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-lg">{r.type === 'focus' ? '👁️' : '🚶'}</span>
                  <div>
                    <div className="text-white text-sm">{r.type === 'focus' ? `聚焦练习 ${r.rounds}/${r.totalRounds}轮` : `散步 ${r.walkMinutes}分钟`}</div>
                    <div className="text-gray-500 text-xs">{new Date(r.date).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${r.completed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                  {r.completed ? '完成' : '中断'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {records.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <div className="text-5xl mb-4">👁️</div>
          <div className="text-sm">还没有训练记录，开始你的第一次练习吧！</div>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, value, unit, label, color }: { icon: string; value: number; unit: string; label: string; color: string }) {
  const cls: Record<string, string> = {
    sky: 'from-sky-500/15 to-sky-600/5 border-sky-500/20 text-sky-300',
    violet: 'from-violet-500/15 to-violet-600/5 border-violet-500/20 text-violet-300',
    amber: 'from-amber-500/15 to-amber-600/5 border-amber-500/20 text-amber-300',
    emerald: 'from-emerald-500/15 to-emerald-600/5 border-emerald-500/20 text-emerald-300',
  }
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className={`bg-gradient-to-b ${cls[color]} border rounded-2xl p-4 flex items-center gap-3`}>
      <span className="text-2xl">{icon}</span>
      <div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-white">{value}</span>
          <span className="text-xs text-gray-400">{unit}</span>
        </div>
        <div className="text-xs text-gray-500 mt-0.5">{label}</div>
      </div>
    </motion.div>
  )
}

function getWeeklyData(records: TrainingRecord[]) {
  const now = new Date()
  return Array.from({ length: 8 }, (_, i) => {
    const ws = new Date(now); ws.setDate(now.getDate() - i * 7); ws.setHours(0,0,0,0)
    const we = new Date(ws); we.setDate(ws.getDate() + 7)
    const inRange = records.filter((r) => { const d = new Date(r.date); return d >= ws && d < we })
    return {
      week: `${ws.getMonth()+1}/${ws.getDate()}`,
      focus: inRange.filter((r) => r.type === 'focus' && r.completed).length,
      walk: inRange.filter((r) => r.type === 'walk' && r.completed).length,
    }
  }).reverse()
}
