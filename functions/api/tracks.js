import { json, error, rateLimit, handleOptions } from './_shared.js';

export async function onRequestOptions() {
  return handleOptions();
}

// GET /api/tracks?sort=new|popular|top&limit=50&offset=0
export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const sort = url.searchParams.get('sort') || 'new';
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 100);
  const offset = parseInt(url.searchParams.get('offset') || '0', 10);

  let orderBy;
  switch (sort) {
    case 'popular':
      orderBy = 'listens DESC';
      break;
    case 'top':
      orderBy = '(upvotes - downvotes) DESC';
      break;
    case 'new':
    default:
      orderBy = 'created_at DESC';
      break;
  }

  const { results } = await env.DB.prepare(`
    SELECT id, name, author, created_at, listens, upvotes, downvotes, is_builtin
    FROM tracks
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).bind(limit, offset).all();

  return json({ tracks: results });
}

// POST /api/tracks — publish a new track
export async function onRequestPost({ env, request }) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';

  if (await rateLimit(env.DB, ip, 'publish', 5)) {
    return error('Too many publishes. Try again in a minute.', 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return error('Invalid JSON body');
  }

  const { name, author, pattern } = body;
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return error('Track name is required');
  }
  if (name.length > 100) {
    return error('Track name too long (max 100 chars)');
  }
  if (!pattern || typeof pattern !== 'string') {
    return error('Pattern JSON is required');
  }
  // Validate pattern is valid JSON
  try {
    JSON.parse(pattern);
  } catch {
    return error('Pattern must be valid JSON');
  }
  if (pattern.length > 50_000) {
    return error('Pattern too large (max 50KB)');
  }

  const authorName = (author && typeof author === 'string' && author.trim())
    ? author.trim().slice(0, 50)
    : 'anonymous';

  const { meta } = await env.DB.prepare(`
    INSERT INTO tracks (name, author, pattern) VALUES (?, ?, ?)
  `).bind(name.trim(), authorName, pattern).run();

  // D1 doesn't return the generated id directly, so query it
  const { results } = await env.DB.prepare(
    'SELECT id FROM tracks WHERE rowid = ?'
  ).bind(meta.last_row_id).all();

  return json({ id: results[0]?.id, name: name.trim(), author: authorName }, 201);
}
