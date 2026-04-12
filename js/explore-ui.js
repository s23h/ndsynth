import { fetchTracks, fetchTrack, publishTrack, recordListen, vote, getUserVote } from './community-api.js';
import { loadState, getStateSnapshot, refreshPresetList, cacheSession, saveToPreset } from './presets.js';
import { state } from './state.js';
import { togglePlay } from './sequencer.js';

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
          <div class="explore-track-name">${escapeHtml(t.name)}</div>
          <div class="explore-track-meta">
            <span class="explore-author">${escapeHtml(t.author)}</span>
            <span class="explore-sep">&middot;</span>
            <span class="explore-listens">${t.listens || 0} plays</span>
            <span class="explore-sep">&middot;</span>
            <span class="explore-time">${timeAgo(t.created_at)}</span>
          </div>
        </div>
        <div class="explore-track-actions">
          <button class="track-action-btn track-play" data-id="${t.id}" title="Play"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg></button>
          <button class="track-action-btn track-dupe" data-id="${t.id}" title="Duplicate to my tracks"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
          <button class="track-action-btn track-share" data-id="${t.id}" title="Copy link"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/></svg></button>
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
  // Only show loading spinner on first load (no cached tracks)
  if (!tracks.length) {
    loading = true;
    renderTrackList();
  }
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
    state.currentPreset = track.name;
    loadState(patternData);
    refreshPresetList(track.name);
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
  const author = authorInput.value.trim();

  if (!name) {
    nameInput.focus();
    nameInput.classList.add('share-input-error');
    setTimeout(() => nameInput.classList.remove('share-input-error'), 600);
    return;
  }
  if (!author) {
    authorInput.focus();
    authorInput.classList.add('share-input-error');
    setTimeout(() => authorInput.classList.remove('share-input-error'), 600);
    return;
  }

  publishBtn.disabled = true;
  publishBtn.textContent = '...';

  try {
    const snapshot = getStateSnapshot();
    const result = await publishTrack(name, author, JSON.stringify(snapshot));
    localStorage.setItem('ndsynth:author', author);
    const trackUrl = `${window.location.origin}/?t=${result.id}`;
    $('shareLink').value = trackUrl;
    $('shareLinkRow').style.display = 'flex';
    publishBtn.style.display = 'none';
    navigator.clipboard.writeText(trackUrl).catch(() => {});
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

function renderBeatPreview() {
  const canvas = $('sharePreview');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const rows = state.drums.length;
  const cols = state.barLength;
  if (!rows || !cols) return;

  const pad = 12;
  const gap = 2;
  const cellW = (w - pad * 2 - gap * (cols - 1)) / cols;
  const cellH = (h - pad * 2 - gap * (rows - 1)) / rows;

  ctx.clearRect(0, 0, w, h);

  for (let r = 0; r < rows; r++) {
    const color = state.drums[r].color || '#888';
    for (let c = 0; c < cols; c++) {
      const x = Math.round(pad + c * (cellW + gap));
      const y = Math.round(pad + r * (cellH + gap));
      const cw = Math.round(cellW);
      const ch = Math.round(cellH);
      const active = state.pattern[r] && state.pattern[r][c];
      ctx.fillStyle = active ? color : 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, y, cw, ch);
    }
  }
}

function openShare() {
  // Reset state
  $('publishName').value = state.currentPreset || '';
  $('publishAuthor').value = localStorage.getItem('ndsynth:author') || '';
  $('publishBtn').textContent = 'Publish and copy link';
  $('publishBtn').disabled = false;
  $('publishBtn').style.display = '';
  $('shareLinkRow').style.display = 'none';

  $('shareOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => renderBeatPreview());
  setTimeout(() => $('publishName').focus(), 100);
}

function closeShare() {
  $('shareOverlay').classList.remove('open');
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

  // Share button
  $('shareBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    openShare();
  });

  // Shuffle — load a random track from the community
  $('shuffleBtn').addEventListener('click', async (e) => {
    e.stopPropagation();
    const btn = $('shuffleBtn');
    btn.classList.add('active');
    try {
      const allTracks = await fetchTracks('new', 50);
      if (!allTracks.length) return;
      const pick = allTracks[Math.floor(Math.random() * allTracks.length)];
      const track = await fetchTrack(pick.id);
      if (!track) return;
      const patternData = JSON.parse(track.pattern);
      state.currentPreset = track.name;
      loadState(patternData);
      refreshPresetList(track.name);
      cacheSession();
      recordListen(pick.id);
      if (window._syncKnobs) window._syncKnobs();
      if (state.rebuildUI) state.rebuildUI();
    } catch (err) {
      console.error('Shuffle failed:', err);
    } finally {
      setTimeout(() => btn.classList.remove('active'), 300);
    }
  });

  // Share overlay close
  $('shareClose').addEventListener('click', closeShare);
  $('shareOverlay').addEventListener('click', (e) => {
    if (e.target === $('shareOverlay')) closeShare();
  });

  // ESC to close
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('shareOverlay').classList.contains('open')) closeShare();
      else if ($('exploreOverlay').classList.contains('open')) closeExplore();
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

    // Action buttons
    const playBtn = e.target.closest('.track-play');
    if (playBtn) {
      e.stopPropagation();
      handleTrackClick(playBtn.dataset.id).then(() => {
        if (!state.playing) togglePlay();
      });
      return;
    }

    const dupeBtn = e.target.closest('.track-dupe');
    if (dupeBtn) {
      e.stopPropagation();
      const id = dupeBtn.dataset.id;
      fetchTrack(id).then(track => {
        if (!track) return;
        const patternData = JSON.parse(track.pattern);
        state.currentPreset = '';
        loadState(patternData);
        saveToPreset(track.name + ' (copy)');
        cacheSession();
        recordListen(id);
        closeExplore();
      });
      return;
    }

    const shareBtn = e.target.closest('.track-share');
    if (shareBtn) {
      e.stopPropagation();
      const url = `${window.location.origin}/?t=${shareBtn.dataset.id}`;
      navigator.clipboard.writeText(url).then(() => {
        const btn = shareBtn.closest('.track-action-btn') || shareBtn;
        btn.classList.add('copied');
        setTimeout(() => btn.classList.remove('copied'), 1200);
      });
      return;
    }

    // Track info click to load
    const trackInfo = e.target.closest('.explore-track-info');
    if (trackInfo) {
      handleTrackClick(trackInfo.dataset.id);
    }
  });

  // Publish
  $('publishBtn').addEventListener('click', handlePublish);
  $('publishName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('publishAuthor').focus();
  });
  $('publishAuthor').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handlePublish();
  });

  // Click link input to re-copy
  $('shareLink').addEventListener('click', () => {
    const linkInput = $('shareLink');
    linkInput.select();
    navigator.clipboard.writeText(linkInput.value).catch(() => {});
  });

  // Deep link: load track from ?t=id
  const params = new URLSearchParams(window.location.search);
  const trackId = params.get('t');
  if (trackId) {
    handleTrackClick(trackId);
    // Clean URL
    window.history.replaceState({}, '', window.location.pathname);
  }
}
