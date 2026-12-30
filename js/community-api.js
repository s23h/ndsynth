// Community API client for stochastic.fm (browser storage wrapper around headless client)
import { createCommunityClient } from './engine.js';

const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const API_BASE = isLocal ? 'https://stochastic.fm/api' : '/api';
const client = createCommunityClient({ apiBase: API_BASE });

export { createCommunityClient };

export function fetchTracks(sort = 'new', limit = 50, offset = 0) {
  return client.fetchTracks(sort, limit, offset);
}

export function fetchTrack(id) {
  return client.fetchTrack(id);
}

export function publishTrack(name, author, patternJson) {
  return client.publishTrack(name, author, patternJson);
}

export function recordListen(id) {
  const key = `listened:${id}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  client.recordListen(id);
}

export async function vote(trackId, direction) {
  const key = `vote:${trackId}`;
  const existing = localStorage.getItem(key);
  const isUndo = existing === direction;

  await client.vote(trackId, direction, isUndo);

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
