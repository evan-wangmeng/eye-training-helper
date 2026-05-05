'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PostureData } from '@/types'

interface Props {
  enabled: boolean
  onPostureData?: (data: PostureData) => void
}

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

export default function PoseDetector({ enabled, onPostureData }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<unknown>(null)
  const animFrameRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(-1)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [isOk, setIsOk] = useState(true)
  const [ready, setReady] = useState(false)

  const analyzePosture = useCallback((lms: { x: number; y: number; z: number }[]) => {
    if (lms.length < 33) return
    const ls = lms[11], rs = lms[12], lh = lms[23], rh = lms[24], nose = lms[0], le = lms[7], re = lms[8]
    const shoulderSlope = Math.abs(ls.y - rs.y) * 100
    const smx = (ls.x + rs.x) / 2, hmx = (lh.x + rh.x) / 2
    const spineAlignment = 1 - Math.min(Math.abs(smx - hmx) * 5, 1)
    const earMidX = (le.x + re.x) / 2
    const headForward = (nose.x - earMidX) * 100

    onPostureData?.({ shoulderSlope, spineAlignment, headForward, timestamp: Date.now() })

    if (shoulderSlope > 5) { setIsOk(false); setFeedback('⚠️ 肩膀倾斜，调整坐姿') }
    else if (spineAlignment < 0.85) { setIsOk(false); setFeedback('⚠️ 身体歪斜，挺直腰背') }
    else if (Math.abs(headForward) > 8) { setIsOk(false); setFeedback('⚠️ 头部前倾，收下巴放松') }
    else { setIsOk(true); setFeedback('✅ 坐姿良好') }
  }, [onPostureData])

  const renderLoop = useCallback(() => {
    const video = videoRef.current, canvas = canvasRef.current
    const lm = landmarkerRef.current as { detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks: { x: number; y: number; z: number }[][] } } | null
    if (!video || !canvas || !lm || video.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(renderLoop); return
    }
    const now = performance.now()
    if (now !== lastTimeRef.current) {
      lastTimeRef.current = now
      try {
        const res = lm.detectForVideo(video, now)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          if (res.landmarks?.[0]) {
            analyzePosture(res.landmarks[0])
            drawSkeleton(ctx, res.landmarks[0], canvas.width, canvas.height)
          }
        }
      } catch { /* continue */ }
    }
    animFrameRef.current = requestAnimationFrame(renderLoop)
  }, [analyzePosture])

  const startCamera = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const vision = await import('@mediapipe/tasks-vision')
      const { PoseLandmarker, FilesetResolver } = vision
      const fr = await FilesetResolver.forVisionTasks(WASM_URL)
      landmarkerRef.current = await PoseLandmarker.createFromOptions(fr, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      })
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
      setReady(true)
      animFrameRef.current = requestAnimationFrame(renderLoop)
    } catch (e) { setError(e instanceof Error ? e.message : '摄像头启动失败') }
    finally { setLoading(false) }
  }, [renderLoop])

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current)
    const v = videoRef.current
    if (v?.srcObject) { (v.srcObject as MediaStream).getTracks().forEach((t) => t.stop()); v.srcObject = null }
    setReady(false); setFeedback('')
  }, [])

  useEffect(() => {
    if (enabled) startCamera(); else stopCamera()
    return () => stopCamera()
  }, [enabled, startCamera, stopCamera])

  if (!enabled) return null

  return (
    <div className="rounded-2xl overflow-hidden bg-black/40 border border-white/10">
      <div className="relative" style={{ aspectRatio: '4/3', maxWidth: 256 }}>
        <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline muted />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full scale-x-[-1]" />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <div className="text-center text-white">
              <div className="w-7 h-7 border-2 border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <div className="text-xs">加载姿态检测...</div>
            </div>
          </div>
        )}
        {error && <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-3"><p className="text-red-400 text-xs text-center">{error}</p></div>}
      </div>
      {ready && (
        <AnimatePresence mode="wait">
          <motion.div key={feedback} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className={`px-3 py-2 text-xs font-medium ${isOk ? 'text-emerald-300' : 'text-amber-300'}`}>
            {feedback || '检测中...'}
          </motion.div>
        </AnimatePresence>
      )}
      <div className="px-3 py-1.5 text-xs text-gray-600 border-t border-white/5">🔒 纯本地检测，不上传</div>
    </div>
  )
}

function drawSkeleton(ctx: CanvasRenderingContext2D, lms: { x: number; y: number; z: number }[], w: number, h: number) {
  const connections = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[0,11],[0,12]]
  ctx.strokeStyle = 'rgba(14,165,233,0.6)'; ctx.lineWidth = 2
  for (const [a, b] of connections) {
    const la = lms[a], lb = lms[b]; if (!la || !lb) continue
    ctx.beginPath(); ctx.moveTo(la.x * w, la.y * h); ctx.lineTo(lb.x * w, lb.y * h); ctx.stroke()
  }
  ctx.fillStyle = 'rgba(244,63,94,0.85)'
  for (const lm of lms.slice(0, 29)) { ctx.beginPath(); ctx.arc(lm.x * w, lm.y * h, 3, 0, Math.PI * 2); ctx.fill() }
}
