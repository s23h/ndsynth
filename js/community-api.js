// Community API client for stochastic.fm

const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const API_BASE = isLocal ? 'https://stochastic.fm/api' : '/api';

export async function fetchTracks(sort = 'new', limit = 50, offset = 0) {
  const res = await fetch(`${API_BASE}/tracks?sort=${sort}&limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error('Failed to fetch tracks');
  const data = await res.json();
  return data.tracks;
}

export async function fetchTrack(id) {
  const res = await fetch(`${API_BASE}/tracks/${id}`);
  if (!res.ok) throw new Error('Failed to fetch track');
  const data = await res.json();
  return data.track;
}

export async function publishTrack(name, author, patternJson) {
  const res = await fetch(`${API_BASE}/tracks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, author, pattern: patternJson }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to publish');
  return data;
}

export function recordListen(id) {
  const key = `listened:${id}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  fetch(`${API_BASE}/tracks/${id}/listen`, { method: 'POST' }).catch(() => {});
}

export async function vote(trackId, direction) {
  const key = `vote:${trackId}`;
  const existing = localStorage.getItem(key);
  const isUndo = existing === direction;

  const res = await fetch(`${API_BASE}/tracks/${trackId}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction, undo: isUndo }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed to vote');
  }

  if (isUndo) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, direction);
  }
  return { ok: true, previous: existing, undone: isUndo };
}

export function getUserVote(trackId) {
  return localStorage.getItem(`vote:${trackId}`) || null;
}
