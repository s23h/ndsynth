import { json, error, rateLimit, handleOptions } from '../../_shared.js';

export async function onRequestOptions() {
  return handleOptions();
}

// POST /api/tracks/:id/vote — { direction: 'up' | 'down' }
export async function onRequestPost({ env, request, params }) {
  const { id } = params;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';

  if (await rateLimit(env.DB, ip, 'vote', 30)) {
    return error('Too many votes. Try again in a minute.', 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return error('Invalid JSON body');
  }

  const { direction, undo } = body;
  if (direction !== 'up' && direction !== 'down') {
    return error('direction must be "up" or "down"');
  }

  const column = direction === 'up' ? 'upvotes' : 'downvotes';
  const op = undo ? '-' : '+';
  const { meta } = await env.DB.prepare(
    `UPDATE tracks SET ${column} = MAX(0, ${column} ${op} 1) WHERE id = ?`
  ).bind(id).run();

  if (meta.changes === 0) {
    return error('Track not found', 404);
  }

  return json({ ok: true });
}
