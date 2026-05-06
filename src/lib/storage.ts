import { TrainingRecord, AppSettings } from '@/types'

const RECORDS_KEY = 'eye_records'
const SETTINGS_KEY = 'eye_settings'

export const defaultSettings: AppSettings = {
  enableVoice: true,
  enableCamera: false,
  voiceRate: 0.9,
  aiApiKey: '',
  aiModel: 'deepseek-chat',
  totalRounds: 15,
}

export function getRecords(): TrainingRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(RECORDS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

export function saveRecord(record: TrainingRecord): void {
  if (typeof window === 'undefined') return
  const records = getRecords()
  const idx = records.findIndex((r) => r.id === record.id)
  if (idx >= 0) records[idx] = record
  else records.push(record)
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records))
}

export function getSettings(): AppSettings {
  if (typeof window === 'undefined') return defaultSettings
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings
  } catch { return defaultSettings }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function getTodayRecords(): TrainingRecord[] {
  const today = new Date().toISOString().split('T')[0]
  return getRecords().filter((r) => r.date.startsWith(today))
}

export function getStreakDays(): number {
  const records = getRecords()
  if (!records.length) return 0
  const dates = [...new Set(records.map((r) => r.date.split('T')[0]))].sort().reverse()
  let streak = 0
  let current = new Date().toISOString().split('T')[0]
  for (const d of dates) {
    if (d === current) {
      streak++
      const dt = new Date(current)
      dt.setDate(dt.getDate() - 1)
      current = dt.toISOString().split('T')[0]
    } else break
  }
  return streak
}
