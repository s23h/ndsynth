// Shared helpers for API functions

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

export function error(message, status = 400) {
  return json({ error: message }, status);
}

/**
 * Simple IP-based rate limiter using D1.
 * Uses a rate_limits table (auto-created if missing).
 * Returns true if the request should be blocked.
 */
export async function rateLimit(db, ip, action, maxPerMinute) {
  const key = `${action}:${ip}`;
  const windowStart = new Date(Date.now() - 60_000).toISOString();

  try {
    // Ensure table exists (idempotent)
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT NOT NULL,
        ts TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `).run();

    // Count recent requests
    const { results } = await db.prepare(
      'SELECT COUNT(*) as cnt FROM rate_limits WHERE key = ? AND ts > ?'
    ).bind(key, windowStart).all();

    const count = results[0]?.cnt || 0;
    if (count >= maxPerMinute) return true;

    // Record this request
    await db.prepare('INSERT INTO rate_limits (key) VALUES (?)').bind(key).run();

    // Cleanup old entries (non-blocking)
    db.prepare('DELETE FROM rate_limits WHERE ts < ?').bind(windowStart).run();
  } catch {
    // If rate limiting fails, allow the request
    return false;
  }

  return false;
}

export function handleOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
