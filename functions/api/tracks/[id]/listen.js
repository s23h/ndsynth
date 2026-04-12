import { json, error, handleOptions } from '../../_shared.js';

export async function onRequestOptions() {
  return handleOptions();
}

// POST /api/tracks/:id/listen — increment listen count
export async function onRequestPost({ env, params }) {
  const { id } = params;

  const { meta } = await env.DB.prepare(
    'UPDATE tracks SET listens = listens + 1 WHERE id = ?'
  ).bind(id).run();

  if (meta.changes === 0) {
    return error('Track not found', 404);
  }

  return json({ ok: true });
}
