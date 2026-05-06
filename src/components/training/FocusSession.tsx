'use client'
import { useCallback, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TrainingPhase } from '@/types'
import { useFocusTraining } from '@/hooks/useFocusTraining'
import { useVoice } from '@/hooks/useVoice'
import { getSettings } from '@/lib/storage'
import DistanceVisualizer from './DistanceVisualizer'
import PreChecklist from './PreChecklist'

interface Props {
  onComplete: () => void
  onBack: () => void
}

const voiceScripts: Record<TrainingPhase, (round: number, total: number) => string> = {
  idle: () => '',
  far: (r) => `第${r}轮，看远处。望向窗外20米以上的建筑、树木或招牌，放松眼睛，不要眯眼。`,
  mid: () => `中距离。把视线移到前方3到5米处的文字或物体，能看清即可，不要强迫极致清晰。`,
  near: () => `近距离。看书本或手机，距离约40到60厘米，感受晶体慢慢调焦。`,
  rest: (r, t) => r === t
    ? '最后一轮，闭眼休息十秒，主动眨眼五次，深呼一口气。十秒后练习完成。'
    : '闭眼休息。主动眨眼五次，深呼一口气。',
  complete: () => '恭喜完成！全部十五轮已结束，眼睛好好休息，不要立刻看手机。',
}

type Step = 'checklist' | 'training' | 'complete'

export default function FocusSession({ onComplete, onBack }: Props) {
  const settings = getSettings()
  const [step, setStep] = useState<Step>('checklist')
  const prevPhaseRef = useRef<TrainingPhase>('idle')
  const { speak, stop } = useVoice(settings.enableVoice, settings.voiceRate)

  const handlePhaseChange = useCallback((phase: TrainingPhase, round: number, _timeLeft: number) => {
    if (phase !== prevPhaseRef.current) {
      prevPhaseRef.current = phase
      const script = voiceScripts[phase]?.(round, settings.totalRounds)
      if (script) speak(script, true)
      if (phase === 'complete') setStep('complete')
    }
  }, [speak, settings.totalRounds])

  const training = useFocusTraining(settings.totalRounds, handlePhaseChange)

  const handleStart = () => {
    speak('练习开始！请先放松眼睛，准备看远处。', true)
    setTimeout(() => training.start(), 1800)
  }

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  const getPhaseTotal = () => {
    if (training.phase === 'far') return training.ROUND_CONFIG.far
    if (training.phase === 'mid') return training.ROUND_CONFIG.mid
    if (training.phase === 'near') return training.ROUND_CONFIG.near
    if (training.phase === 'rest') return training.ROUND_CONFIG.rest
    return 0
  }

  if (step === 'checklist') {
    return <PreChecklist onConfirm={() => setStep('training')} onCancel={onBack} />
  }

  if (step === 'complete') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center min-h-[80vh] gap-6 px-6 text-center"
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-7xl"
        >👁️✨</motion.div>
        <div>
          <h2 className="text-3xl font-bold text-white">练习完成！</h2>
          <p className="text-gray-400 mt-2">共完成 {settings.totalRounds} 轮，用时 {formatTime(training.totalElapsed)}</p>
        </div>
        <div className="bg-sky-500/10 border border-sky-500/20 rounded-2xl p-4 max-w-xs text-sm text-sky-300 text-left space-y-2">
          <p>✅ 接下来让眼睛完全休息</p>
          <p>✅ 避免立刻看手机或屏幕</p>
          <p>✅ 可以眺望远处或闭目养神</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onComplete} className="px-8 py-3 bg-sky-600 hover:bg-sky-500 text-white rounded-2xl font-semibold transition-colors">
            查看记录
          </button>
          <button onClick={onBack} className="px-8 py-3 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-2xl font-semibold transition-all">
            返回首页
          </button>
        </div>
      </motion.div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4">
        <button
          onClick={() => { training.stop(); stop(); onBack() }}
          className="text-gray-400 hover:text-white flex items-center gap-1.5 text-sm transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          返回
        </button>
        <div className="text-center">
          <div className="text-white font-semibold text-sm">三距离聚焦练习</div>
          {training.isRunning && <div className="text-gray-500 text-xs mt-0.5">{formatTime(training.totalElapsed)}</div>}
        </div>
        <div className="text-sky-400 text-sm font-mono w-16 text-right">
          {training.isRunning && `${training.round}/${training.totalRounds}`}
        </div>
      </div>

      {/* Progress bar */}
      {training.isRunning && (
        <div className="mx-6 h-1 bg-white/8 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-sky-500 rounded-full"
            animate={{ width: `${training.progress * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      )}

      {/* Round dots */}
      {training.isRunning && (
        <div className="flex justify-center gap-1.5 mt-3">
          {Array.from({ length: training.totalRounds }, (_, i) => (
            <motion.div
              key={i}
              animate={{
                backgroundColor: i < training.round - 1
                  ? '#10b981'
                  : i === training.round - 1
                  ? '#0ea5e9'
                  : 'rgba(255,255,255,0.1)',
                scale: i === training.round - 1 ? 1.3 : 1,
              }}
              className="w-2 h-2 rounded-full"
            />
          ))}
        </div>
      )}

      {/* Main visualizer */}
      <div className="flex-1 flex flex-col items-center justify-center py-6 px-6">
        <DistanceVisualizer
          phase={training.phase}
          timeRemaining={training.timeRemaining}
          totalTime={getPhaseTotal()}
        />

        {/* Controls */}
        <div className="flex gap-3 mt-8">
          {!training.isRunning && !training.isPaused ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={handleStart}
              className="px-10 py-4 bg-sky-600 hover:bg-sky-500 text-white rounded-2xl text-base font-semibold transition-colors shadow-xl shadow-sky-500/20"
            >
              开始练习
            </motion.button>
          ) : (
            <>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={training.pause}
                className="px-8 py-3 bg-white/10 hover:bg-white/15 text-white rounded-2xl font-medium transition-all"
              >
                {training.isPaused ? '▶ 继续' : '⏸ 暂停'}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => { training.stop(); stop(); onBack() }}
                className="px-8 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-2xl font-medium transition-all"
              >
                结束
              </motion.button>
            </>
          )}
        </div>
      </div>

      {/* Doctor's tip bar */}
      <TipBar phase={training.phase} />
    </div>
  )
}

const tips: Partial<Record<TrainingPhase, string>> = {
  far: '放松眼肌，不要眯眼强迫清晰，模糊是正常的',
  mid: '前方3–5米距离，能看清即可，不强迫极致清晰',
  near: '书本或手机约40–60cm，感受晶体调焦过程',
  rest: '完全放松，轻轻闭眼，主动眨眼5次',
  idle: '练习宁短勿长，感到疲劳时随时停止',
}

function TipBar({ phase }: { phase: TrainingPhase }) {
  const tip = tips[phase]
  if (!tip) return null
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={phase}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="mx-4 mb-4 px-4 py-3 bg-white/4 border border-white/8 rounded-2xl text-center text-xs text-gray-400"
      >
        💡 {tip}
      </motion.div>
    </AnimatePresence>
  )
}
