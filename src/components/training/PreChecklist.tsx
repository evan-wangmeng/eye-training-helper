'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'

interface Props {
  onConfirm: () => void
  onCancel: () => void
}

const checks = [
  { id: 'light', icon: '💡', label: '光线充足', desc: '请在明亮自然光或台灯下练习，避免黑暗环境' },
  { id: 'tears', icon: '💧', label: '已滴人工泪液', desc: '先滴一次人工泪液，润滑眼表再开始' },
  { id: 'posture', icon: '🪑', label: '坐姿端正', desc: '坐稳，头部保持自然中立位，不要前倾' },
  { id: 'screen', icon: '📏', label: '距屏幕60–80cm', desc: '眼睛与屏幕保持一臂距离' },
]

export default function PreChecklist({ onConfirm, onCancel }: Props) {
  const [checked, setChecked] = useState<Set<string>>(new Set())

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const allChecked = checked.size === checks.length

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-sm mx-auto px-6 py-8 flex flex-col gap-6"
    >
      <div className="text-center">
        <div className="text-4xl mb-3">👁️</div>
        <h2 className="text-xl font-bold text-white">开始前确认</h2>
        <p className="text-gray-400 text-sm mt-1">请确认以下条件后再开始练习</p>
      </div>

      <div className="space-y-3">
        {checks.map((item, i) => {
          const done = checked.has(item.id)
          return (
            <motion.button
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              onClick={() => toggle(item.id)}
              className={`w-full flex items-start gap-4 p-4 rounded-2xl border text-left transition-all ${
                done
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-white/5 border-white/10 hover:border-white/20'
              }`}
            >
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                done ? 'bg-emerald-500 border-emerald-500' : 'border-white/30'
              }`}>
                {done && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">{item.icon}</span>
                  <span className={`font-medium text-sm ${done ? 'text-emerald-300' : 'text-white'}`}>{item.label}</span>
                </div>
                <p className="text-gray-500 text-xs mt-0.5">{item.desc}</p>
              </div>
            </motion.button>
          )
        })}
      </div>

      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-2xl text-sm font-medium transition-all"
        >
          返回
        </button>
        <motion.button
          onClick={onConfirm}
          disabled={!allChecked}
          whileTap={allChecked ? { scale: 0.97 } : {}}
          className={`flex-1 py-3 rounded-2xl text-sm font-semibold transition-all ${
            allChecked
              ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-500/20'
              : 'bg-white/5 text-gray-600 cursor-not-allowed'
          }`}
        >
          {allChecked ? '开始练习 →' : `还差 ${checks.length - checked.size} 项`}
        </motion.button>
      </div>
    </motion.div>
  )
}
