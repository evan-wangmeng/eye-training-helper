import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

export async function POST(req: NextRequest) {
  const { postureData, apiKey, model = 'deepseek-chat' } = await req.json()
  if (!apiKey) return NextResponse.json({ error: '请先配置 API Key' }, { status: 400 })

  const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com' })
  const { shoulderSlope, spineAlignment, headForward } = postureData
  const issues: string[] = []
  if (shoulderSlope > 5) issues.push(`肩膀倾斜 ${shoulderSlope.toFixed(1)} 度`)
  if (spineAlignment < 0.85) issues.push(`脊柱对齐度 ${(spineAlignment * 100).toFixed(0)}%，身体歪斜`)
  if (Math.abs(headForward) > 8) issues.push('头部前倾明显')

  if (!issues.length) return NextResponse.json({ advice: '坐姿很好，保持当前体位。' })

  try {
    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: '你是一位专业的视力康复指导师，用户正在做三焦点晶体手术后的眼部康复训练。根据实时姿势检测数据，用友好简短的中文给出1句姿势纠正建议，不超过40个字。' },
        { role: 'user', content: `检测到：${issues.join('；')}。请给出改善建议。` },
      ],
      max_tokens: 80, temperature: 0.7,
    })
    return NextResponse.json({ advice: res.choices[0]?.message?.content ?? '请注意保持正确坐姿。' })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'AI建议获取失败' }, { status: 500 })
  }
}
