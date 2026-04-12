import { json, error, handleOptions } from '../_shared.js';

export async function onRequestOptions() {
  return handleOptions();
}

// GET /api/tracks/:id — get full track with pattern
export async function onRequestGet({ env, params }) {
  const { id } = params;

  const { results } = await env.DB.prepare(
    'SELECT * FROM tracks WHERE id = ?'
  ).bind(id).all();

  if (!results.length) {
    return error('Track not found', 404);
  }

  return json({ track: results[0] });
}
