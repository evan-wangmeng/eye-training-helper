'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { AppSettings } from '@/types'
import { getSettings, saveSettings } from '@/lib/storage'

interface Props { onClose: () => void; onChange?: (s: AppSettings) => void }

export default function SettingsPanel({ onClose, onChange }: Props) {
  const [s, setS] = useState<AppSettings>(getSettings())

  const upd = (patch: Partial<AppSettings>) => {
    const next = { ...s, ...patch }; setS(next); saveSettings(next); onChange?.(next)
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
        className="w-full max-w-md bg-gray-900 border border-white/10 rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-white text-lg font-semibold">设置</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Rounds */}
        <div>
          <div className="flex justify-between text-sm mb-2"><span className="text-gray-400">每次练习轮数</span><span className="text-sky-400 font-mono">{s.totalRounds} 轮</span></div>
          <div className="flex gap-2">
            {[13,14,15].map((n) => (
              <button key={n} onClick={() => upd({ totalRounds: n })}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${s.totalRounds === n ? 'bg-sky-600 text-white' : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'}`}>
                {n}轮
              </button>
            ))}
          </div>
          <p className="text-gray-600 text-xs mt-1">医生建议 15 轮，约13–14分钟</p>
        </div>

        {/* Voice */}
        <div>
          <div className="flex items-center justify-between">
            <div><div className="text-white text-sm font-medium">语音指导</div><div className="text-gray-500 text-xs">实时播报练习指令</div></div>
            <Toggle value={s.enableVoice} onChange={(v) => upd({ enableVoice: v })} />
          </div>
          {s.enableVoice && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-500 mb-1"><span>语速</span><span>{s.voiceRate.toFixed(1)}x</span></div>
              <input type="range" min="0.6" max="1.3" step="0.1" value={s.voiceRate}
                onChange={(e) => upd({ voiceRate: parseFloat(e.target.value) })} className="w-full accent-sky-500" />
            </div>
          )}
        </div>

        {/* Camera */}
        <div className="flex items-center justify-between">
          <div><div className="text-white text-sm font-medium">摄像头坐姿检测</div><div className="text-gray-500 text-xs">MediaPipe 本地检测，不上传</div></div>
          <Toggle value={s.enableCamera} onChange={(v) => upd({ enableCamera: v })} />
        </div>

        {/* AI Key */}
        <div>
          <label className="text-gray-400 text-sm mb-1.5 block">AI API Key <span className="text-gray-600">（可选，用于姿势建议）</span></label>
          <input type="password" value={s.aiApiKey} onChange={(e) => upd({ aiApiKey: e.target.value })} placeholder="sk-..."
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-sky-500/50" />
          <p className="text-gray-600 text-xs mt-1">Key 仅存本地，兼容 DeepSeek / OpenAI 格式</p>
        </div>

        <button onClick={onClose} className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-semibold transition-colors">
          保存设置
        </button>
      </motion.div>
    </motion.div>
  )
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!value)}
      className={`relative w-12 h-6 rounded-full transition-colors ${value ? 'bg-sky-600' : 'bg-white/10'}`}>
      <motion.div animate={{ x: value ? 24 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-1 w-4 h-4 bg-white rounded-full shadow" />
    </button>
  )
}
