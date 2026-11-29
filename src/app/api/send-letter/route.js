import { NextResponse } from "next/server"

const CHAT_ID = process.env.TELEGRAM_CHAT_ID || "7643222418"

export async function POST(request) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim()
  if (!botToken || !CHAT_ID) {
    return NextResponse.json({ error: "Telegram is not configured. Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Vercel Environment Variables." }, { status: 500 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  const { text } = body ?? {}
  if (typeof text !== "string" || !text.trim() || text.length > 4096) {
    return NextResponse.json({ error: "Invalid message. It must be 1 to 4096 characters." }, { status: 400 })
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12000)

  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text: text.trim() }),
      signal: controller.signal,
      cache: "no-store",
    })

    const result = await telegramResponse.json().catch(() => null)
    if (!telegramResponse.ok || !result?.ok) {
      const code = result?.error_code || telegramResponse.status
      const description = result?.description || "Telegram rejected the request."
      console.error("[send-letter] Telegram API error:", code, description)
      let error = "Telegram couldn't send the letter. Please try again."
      if (code === 401) error = "Bot token is invalid. Update TELEGRAM_BOT_TOKEN in Vercel."
      if (code === 400 && /chat not found/i.test(description)) error = "Telegram chat not found. Open the bot and press Start, then check the chat ID."
      if (code === 403) error = "Telegram denied the message. The bot may be blocked or hasn't been started in that chat."
      return NextResponse.json({ error }, { status: 502 })
    }

    return NextResponse.json({ ok: true, messageId: result.result?.message_id })
  } catch (error) {
    const timeoutError = error?.name === "AbortError"
    console.error("[send-letter] Request failed:", timeoutError ? "timeout" : error?.message)
    return NextResponse.json({ error: timeoutError ? "Telegram request timed out. Please retry." : "Server couldn't reach Telegram. Check the Vercel Function Logs." }, { status: timeoutError ? 504 : 502 })
  } finally {
    clearTimeout(timeout)
  }
}
