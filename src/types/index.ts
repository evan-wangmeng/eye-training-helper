export type FocusDistance = 'far' | 'mid' | 'near' | 'rest'
export type TrainingPhase = 'idle' | 'far' | 'mid' | 'near' | 'rest' | 'complete'
export type SessionType = 'focus' | 'walk'

export interface FocusRound {
  far: number    // seconds
  mid: number
  near: number
  rest: number   // blink + close eyes
}

export interface FocusSession {
  rounds: number          // 6–8
  roundConfig: FocusRound
  preChecklist: string[]  // reminders before start
}

export interface TrainingRecord {
  id: string
  date: string            // ISO
  type: SessionType
  rounds?: number         // for focus session
  totalRounds?: number
  walkMinutes?: number    // for walk session
  completed: boolean
  durationSeconds: number
}

export interface PostureData {
  shoulderSlope: number
  spineAlignment: number
  headForward: number
  timestamp: number
}

export interface AppSettings {
  enableVoice: boolean
  enableCamera: boolean
  voiceRate: number
  aiApiKey: string
  aiModel: string         // deepseek-chat or other
  totalRounds: number     // 6 or 7 or 8
}
