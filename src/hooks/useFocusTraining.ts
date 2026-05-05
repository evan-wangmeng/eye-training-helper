'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { TrainingPhase } from '@/types'
import { saveRecord } from '@/lib/storage'

const ROUND_CONFIG = { far: 30, mid: 30, near: 25, rest: 10 }
const PHASE_ORDER: TrainingPhase[] = ['far', 'mid', 'near', 'rest']

interface State {
  phase: TrainingPhase
  round: number
  totalRounds: number
  timeRemaining: number
  totalElapsed: number
  progress: number
}

export function useFocusTraining(
  totalRounds: number,
  onPhaseChange?: (phase: TrainingPhase, round: number, timeLeft: number) => void
) {
  const [state, setState] = useState<State>({
    phase: 'idle', round: 1, totalRounds,
    timeRemaining: 0, totalElapsed: 0, progress: 0,
  })
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const sessionIdRef = useRef('')
  const stateRef = useRef(state)
  stateRef.current = state

  const totalSessionSeconds = totalRounds * (ROUND_CONFIG.far + ROUND_CONFIG.mid + ROUND_CONFIG.near + ROUND_CONFIG.rest)

  const getPhaseSeconds = (phase: TrainingPhase) => ROUND_CONFIG[phase as keyof typeof ROUND_CONFIG] ?? 0

  const nextPhase = useCallback((cur: State): Partial<State> => {
    const idx = PHASE_ORDER.indexOf(cur.phase)
    if (idx < PHASE_ORDER.length - 1) {
      const next = PHASE_ORDER[idx + 1]
      return { phase: next, timeRemaining: getPhaseSeconds(next) }
    }
    // end of rest → next round or complete
    if (cur.round < cur.totalRounds) {
      return { phase: 'far', round: cur.round + 1, timeRemaining: ROUND_CONFIG.far }
    }
    return { phase: 'complete', timeRemaining: 0 }
  }, [])

  const start = useCallback(() => {
    sessionIdRef.current = `eye_${Date.now()}`
    setIsRunning(true)
    setIsPaused(false)
    setState({ phase: 'far', round: 1, totalRounds, timeRemaining: ROUND_CONFIG.far, totalElapsed: 0, progress: 0 })
  }, [totalRounds])

  const pause = useCallback(() => {
    if (isPaused) { setIsPaused(false); setIsRunning(true) }
    else { setIsPaused(true); setIsRunning(false) }
  }, [isPaused])

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setIsRunning(false); setIsPaused(false)
    const s = stateRef.current
    if (sessionIdRef.current) {
      saveRecord({
        id: sessionIdRef.current, date: new Date().toISOString(),
        type: 'focus', rounds: s.round - 1, totalRounds: s.totalRounds,
        completed: false, durationSeconds: s.totalElapsed,
      })
    }
    setState({ phase: 'idle', round: 1, totalRounds, timeRemaining: 0, totalElapsed: 0, progress: 0 })
  }, [totalRounds])

  // Tick
  useEffect(() => {
    if (!isRunning) return
    intervalRef.current = setInterval(() => {
      setState((prev) => {
        if (prev.phase === 'complete' || prev.phase === 'idle') return prev
        const newElapsed = prev.totalElapsed + 1
        const progress = Math.min(newElapsed / totalSessionSeconds, 1)
        if (prev.timeRemaining <= 1) return { ...prev, timeRemaining: 0, totalElapsed: newElapsed, progress }
        return { ...prev, timeRemaining: prev.timeRemaining - 1, totalElapsed: newElapsed, progress }
      })
    }, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isRunning, totalSessionSeconds])

  // Advance phase when time runs out
  useEffect(() => {
    if (state.timeRemaining === 0 && isRunning && state.phase !== 'idle' && state.phase !== 'complete') {
      setState((prev) => ({ ...prev, ...nextPhase(prev) }))
    }
  }, [state.timeRemaining, state.phase, isRunning, nextPhase])

  // Complete handler
  useEffect(() => {
    if (state.phase === 'complete' && sessionIdRef.current) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      setIsRunning(false)
      saveRecord({
        id: sessionIdRef.current, date: new Date().toISOString(),
        type: 'focus', rounds: state.totalRounds, totalRounds: state.totalRounds,
        completed: true, durationSeconds: state.totalElapsed,
      })
    }
  }, [state.phase, state.totalRounds, state.totalElapsed])

  // Phase change callback — fires only when phase or round changes, NOT every tick
  useEffect(() => {
    if (onPhaseChange && state.phase !== 'idle') {
      onPhaseChange(state.phase, state.round, state.timeRemaining)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.round, onPhaseChange])

  return { ...state, isRunning, isPaused, start, pause, stop, ROUND_CONFIG }
}
