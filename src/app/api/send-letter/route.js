import { NextResponse } from "next/server"

const CHAT_ID = "7643222418"

export async function POST(request) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  if (!botToken) {
    return NextResponse.json({ error: "Telegram is not configured." }, { status: 500 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  const { text } = body ?? {}
  if (typeof text !== "string" || !text.trim() || text.length > 4096) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 })
  }

  const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: CHAT_ID, text }),
  })

  const result = await telegramResponse.json()
  if (!telegramResponse.ok || !result.ok) {
    return NextResponse.json({ error: "Telegram could not send the message." }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
