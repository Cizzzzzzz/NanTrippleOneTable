export async function call(op, body) {
  const res = await fetch('/api/v1/' + op, {
    ...(body === undefined
      ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(8000),
  })
  const value = await res.json()
  if (!res.ok) throw Object.assign(new Error(value.error.message), value.error)
  return value
}
// Frames only invalidate local state. Secrets, control handles and game views stay out of the stream.
export function subscribe(refresh, connection, matchId) {
  let ws,
    timer,
    gone = false,
    backoff = 400
  const start = () => {
    if (gone) return
    ws = new WebSocket(
      location.origin.replace(/^http/, 'ws') +
        '/api/v1/live' +
        (matchId ? '?match=' + encodeURIComponent(matchId) : ''),
    )
    ws.onopen = () => {
      backoff = 400
      connection(true)
    }
    ws.onmessage = (e) => refresh(JSON.parse(e.data))
    ws.onclose = () => {
      if (gone) return
      connection(false)
      refresh()
      timer = setTimeout(start, backoff)
      backoff = Math.min(8000, backoff * 2)
    }
  }
  start()
  const poll = setInterval(refresh, 30000)
  window.addEventListener('pageshow', refresh)
  window.addEventListener('online', refresh)
  return () => {
    gone = true
    clearInterval(poll)
    clearTimeout(timer)
    ws?.close()
    window.removeEventListener('pageshow', refresh)
    window.removeEventListener('online', refresh)
  }
}
