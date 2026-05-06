'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { TrainingPhase } from '@/types'

interface Props {
  phase: TrainingPhase
  timeRemaining: number
  totalTime: number
}

const config = {
  idle:     { label: '准备好了吗？', sub: '点击开始练习', color: '#6366f1', dotSize: 40, depth: 0.5 },
  far:      { label: '看远处',       sub: '窗外20米以上建筑、树木、招牌', color: '#0ea5e9', dotSize: 12, depth: 0.05 },
  mid:      { label: '看中距',       sub: '前方3–5米文字或物体', color: '#8b5cf6', dotSize: 28, depth: 0.4 },
  near:     { label: '看近处',       sub: '书本或手机 约40–60cm', color: '#f59e0b', dotSize: 44, depth: 0.85 },
  rest:     { label: '闭眼休息',     sub: '主动眨眼5次，深呼吸', color: '#10b981', dotSize: 36, depth: 0.5 },
  complete: { label: '本轮完成！',   sub: '眼睛好好休息一下', color: '#10b981', dotSize: 36, depth: 0.5 },
}

export default function DistanceVisualizer({ phase, timeRemaining, totalTime }: Props) {
  const cfg = config[phase] ?? config.idle
  const progress = totalTime > 0 ? (totalTime - timeRemaining) / totalTime : 0
  const circumference = 2 * Math.PI * 108

  return (
    <div className="flex flex-col items-center gap-6 select-none">
      {/* 3D depth lane */}
      <div className="relative w-72 h-72 flex items-center justify-center">

        {/* Circular progress ring */}
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 240 240">
          <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
          <circle
            cx="120" cy="120" r="108" fill="none"
            stroke={cfg.color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            style={{ transition: 'stroke-dashoffset 0.95s linear, stroke 0.5s ease' }}
          />
        </svg>

        {/* Perspective tunnel – simulates near/far depth */}
        <div className="absolute inset-0 flex items-center justify-center">
          {/* Far ring (smallest) */}
          <motion.div
            className="absolute rounded-full border"
            animate={{ opacity: phase === 'far' ? 1 : 0.15, borderColor: phase === 'far' ? cfg.color : 'rgba(255,255,255,0.1)' }}
            style={{ width: 48, height: 48 }}
            transition={{ duration: 0.5 }}
          />
          {/* Mid ring */}
          <motion.div
            className="absolute rounded-full border"
            animate={{ opacity: phase === 'mid' ? 1 : 0.15, borderColor: phase === 'mid' ? cfg.color : 'rgba(255,255,255,0.1)' }}
            style={{ width: 110, height: 110 }}
            transition={{ duration: 0.5 }}
          />
          {/* Near ring (largest) */}
          <motion.div
            className="absolute rounded-full border"
            animate={{ opacity: phase === 'near' ? 1 : 0.15, borderColor: phase === 'near' ? cfg.color : 'rgba(255,255,255,0.1)' }}
            style={{ width: 175, height: 175 }}
            transition={{ duration: 0.5 }}
          />

          {/* Active focus dot */}
          <motion.div
            className="absolute rounded-full shadow-2xl"
            animate={{
              width: cfg.dotSize,
              height: cfg.dotSize,
              backgroundColor: cfg.color,
              boxShadow: `0 0 ${cfg.dotSize * 1.5}px ${cfg.color}88`,
            }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
          >
            {/* Pulse for active phases */}
            {(phase === 'far' || phase === 'mid' || phase === 'near') && (
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ backgroundColor: cfg.color }}
                animate={{ scale: [1, 2.5, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </motion.div>

          {/* Blink animation for rest phase */}
          {phase === 'rest' && (
            <motion.div
              className="absolute flex flex-col items-center justify-center"
              style={{ width: 80, height: 80 }}
            >
              <EyeBlinkSVG />
            </motion.div>
          )}
        </div>

        {/* Center text */}
        <div className="relative z-10 text-center pointer-events-none" style={{ marginTop: phase === 'rest' ? 60 : 0 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={phase}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center gap-1"
            >
              <span className="text-white text-2xl font-bold">{cfg.label}</span>
              {phase !== 'idle' && phase !== 'complete' && timeRemaining > 0 && (
                <span className="text-white/90 text-3xl font-mono font-bold">{timeRemaining}s</span>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Instruction sub-label */}
      <AnimatePresence mode="wait">
        <motion.p
          key={phase + '-sub'}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="text-sm text-center max-w-xs"
          style={{ color: cfg.color }}
        >
          {cfg.sub}
        </motion.p>
      </AnimatePresence>

      {/* Distance rail indicator */}
      <DistanceRail phase={phase} />
    </div>
  )
}

function DistanceRail({ phase }: { phase: TrainingPhase }) {
  const items = [
    { id: 'far',  label: '远', sub: '20m+', active: phase === 'far' },
    { id: 'mid',  label: '中', sub: '3–5m', active: phase === 'mid' },
    { id: 'near', label: '近', sub: '60cm', active: phase === 'near' },
    { id: 'rest', label: '休', sub: '闭眼', active: phase === 'rest' },
  ]
  const colors: Record<string, string> = { far: '#0ea5e9', mid: '#8b5cf6', near: '#f59e0b', rest: '#10b981' }

  return (
    <div className="flex items-center gap-2">
      {items.map((item, i) => (
        <div key={item.id} className="flex items-center gap-2">
          <div className="flex flex-col items-center gap-1">
            <motion.div
              animate={{
                backgroundColor: item.active ? colors[item.id] : 'rgba(255,255,255,0.08)',
                scale: item.active ? 1.15 : 1,
                boxShadow: item.active ? `0 0 12px ${colors[item.id]}88` : 'none',
              }}
              transition={{ duration: 0.3 }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ color: item.active ? '#fff' : 'rgba(255,255,255,0.3)' }}
            >
              {item.label}
            </motion.div>
            <span className="text-xs" style={{ color: item.active ? colors[item.id] : 'rgba(255,255,255,0.25)' }}>
              {item.sub}
            </span>
          </div>
          {i < items.length - 1 && (
            <div className="w-6 h-px bg-white/10 mb-4" />
          )}
        </div>
      ))}
    </div>
  )
}

function EyeBlinkSVG() {
  return (
    <motion.svg
      width="72" height="40" viewBox="0 0 72 40" fill="none"
      animate={{ scaleY: [1, 0.05, 1, 0.05, 1, 0.05, 1, 0.05, 1, 0.05, 1] }}
      transition={{ duration: 5, repeat: Infinity, repeatDelay: 2, times: [0, 0.08, 0.16, 0.24, 0.32, 0.40, 0.48, 0.56, 0.64, 0.72, 1] }}
    >
      {/* Eye outline */}
      <path d="M4 20 Q36 2 68 20 Q36 38 4 20Z" fill="#10b981" opacity="0.15" />
      <path d="M4 20 Q36 2 68 20 Q36 38 4 20Z" stroke="#10b981" strokeWidth="1.5" fill="none" />
      {/* Iris */}
      <circle cx="36" cy="20" r="9" fill="#10b981" opacity="0.8" />
      <circle cx="36" cy="20" r="5" fill="#065f46" />
      <circle cx="39" cy="17" r="2" fill="white" opacity="0.7" />
    </motion.svg>
  )
}
