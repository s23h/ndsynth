import { fetchTracks, fetchTrack, publishTrack, recordListen, vote, getUserVote } from './community-api.js';
import { loadState, getStateSnapshot, refreshPresetList, cacheSession } from './presets.js';
import { state } from './state.js';

const $ = id => document.getElementById(id);

let currentSort = 'top';
let tracks = [];
let loading = false;

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr + 'Z').getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

function renderTrackList() {
  const list = $('exploreTrackList');
  if (!list) return;

  if (loading) {
    list.innerHTML = '<div class="explore-loading">Loading...</div>';
    return;
  }

  if (!tracks.length) {
    list.innerHTML = '<div class="explore-empty">No tracks yet. Be the first to publish!</div>';
    return;
  }

  list.innerHTML = tracks.map(t => {
    const userVote = getUserVote(t.id);
    const score = (t.upvotes || 0) - (t.downvotes || 0);
    return `
      <div class="explore-track" data-id="${t.id}">
        <div class="explore-track-votes">
          <button class="vote-btn vote-up${userVote === 'up' ? ' voted' : ''}" data-id="${t.id}" data-dir="up" title="Upvote">&#9650;</button>
          <span class="vote-score">${score}</span>
          <button class="vote-btn vote-down${userVote === 'down' ? ' voted' : ''}" data-id="${t.id}" data-dir="down" title="Downvote">&#9660;</button>
        </div>
        <div class="explore-track-info" data-id="${t.id}">
          <div class="explore-track-name">
            ${escapeHtml(t.name)}
          </div>
          <div class="explore-track-meta">
            <span class="explore-author">${escapeHtml(t.author)}</span>
            <span class="explore-sep">&middot;</span>
            <span class="explore-listens">${t.listens || 0} plays</span>
            <span class="explore-sep">&middot;</span>
            <span class="explore-time">${timeAgo(t.created_at)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

async function loadTracks() {
  loading = true;
  renderTrackList();
  try {
    tracks = await fetchTracks(currentSort);
  } catch (e) {
    tracks = [];
    console.error('Failed to load community tracks:', e);
  }
  loading = false;
  renderTrackList();
}

async function handleTrackClick(id) {
  try {
    const track = await fetchTrack(id);
    if (!track) return;

    const patternData = JSON.parse(track.pattern);
    state.currentPreset = '';
    loadState(patternData);
    refreshPresetList('');
    cacheSession();
    recordListen(id);

    // Close overlay
    closeExplore();
  } catch (e) {
    console.error('Failed to load track:', e);
  }
}

async function handleVote(trackId, direction) {
  const trackEl = document.querySelector(`.explore-track[data-id="${trackId}"]`);
  if (!trackEl) return;

  const scoreEl = trackEl.querySelector('.vote-score');
  const upBtn = trackEl.querySelector('.vote-up');
  const downBtn = trackEl.querySelector('.vote-down');
  const previous = getUserVote(trackId);

  // Optimistic UI
  const isUndo = previous === direction;
  let scoreDelta;

  if (isUndo) {
    // Toggling off: reverse the previous vote
    scoreDelta = direction === 'up' ? -1 : 1;
  } else {
    scoreDelta = direction === 'up' ? 1 : -1;
    if (previous) scoreDelta += previous === 'up' ? -1 : 1; // undo previous
  }

  const currentScore = parseInt(scoreEl.textContent, 10);
  scoreEl.textContent = currentScore + scoreDelta;
  upBtn.classList.toggle('voted', !isUndo && direction === 'up');
  downBtn.classList.toggle('voted', !isUndo && direction === 'down');

  try {
    await vote(trackId, direction);
  } catch (e) {
    // Revert on failure
    scoreEl.textContent = currentScore;
    upBtn.classList.toggle('voted', previous === 'up');
    downBtn.classList.toggle('voted', previous === 'down');
    console.error('Vote failed:', e);
  }
}

async function handlePublish() {
  const nameInput = $('publishName');
  const authorInput = $('publishAuthor');
  const publishBtn = $('publishBtn');
  const name = nameInput.value.trim();
  const author = authorInput.value.trim() || 'anonymous';

  if (!name) {
    nameInput.focus();
    nameInput.classList.add('explore-input-error');
    setTimeout(() => nameInput.classList.remove('explore-input-error'), 600);
    return;
  }

  publishBtn.disabled = true;
  publishBtn.textContent = '...';

  try {
    const snapshot = getStateSnapshot();
    await publishTrack(name, author, JSON.stringify(snapshot));
    nameInput.value = '';
    publishBtn.textContent = 'Published!';
    setTimeout(() => { publishBtn.textContent = 'Publish'; publishBtn.disabled = false; }, 1500);
    // Reload with "new" sort to show the published track
    currentSort = 'new';
    updateSortTabs();
    await loadTracks();
  } catch (e) {
    publishBtn.textContent = e.message || 'Error';
    setTimeout(() => { publishBtn.textContent = 'Publish'; publishBtn.disabled = false; }, 2000);
  }
}

function updateSortTabs() {
  document.querySelectorAll('.explore-sort-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.sort === currentSort);
  });
}

function openExplore() {
  $('exploreOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  loadTracks();
}

function closeExplore() {
  $('exploreOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

export function initExplore() {
  // Explore button
  $('exploreBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    openExplore();
  });

  // Close overlay
  $('exploreClose').addEventListener('click', closeExplore);
  $('exploreOverlay').addEventListener('click', (e) => {
    if (e.target === $('exploreOverlay')) closeExplore();
  });

  // ESC to close
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('exploreOverlay').classList.contains('open')) {
      closeExplore();
    }
  });

  // Sort tabs
  document.querySelectorAll('.explore-sort-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentSort = tab.dataset.sort;
      updateSortTabs();
      loadTracks();
    });
  });

  // Track list clicks (delegation)
  $('exploreTrackList').addEventListener('click', (e) => {
    // Vote buttons
    const voteBtn = e.target.closest('.vote-btn');
    if (voteBtn) {
      e.stopPropagation();
      handleVote(voteBtn.dataset.id, voteBtn.dataset.dir);
      return;
    }
    // Track click to load
    const trackInfo = e.target.closest('.explore-track-info');
    if (trackInfo) {
      handleTrackClick(trackInfo.dataset.id);
    }
  });

  // Publish
  $('publishBtn').addEventListener('click', handlePublish);
  $('publishName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handlePublish();
  });
}
