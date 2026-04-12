// GET /api/tracks/:id/og.svg — generate OG image as SVG
export async function onRequestGet({ env, params }) {
  const { id } = params;

  const { results } = await env.DB.prepare(
    'SELECT name, author, pattern FROM tracks WHERE id = ?'
  ).bind(id).all();

  if (!results.length) {
    return new Response('Not found', { status: 404 });
  }

  const track = results[0];
  let patternData;
  try {
    patternData = JSON.parse(track.pattern);
  } catch {
    return new Response('Invalid pattern', { status: 500 });
  }

  const drums = patternData.drums || [];
  const pattern = patternData.pattern || [];
  const rows = drums.length;
  const cols = patternData.barLength || (pattern[0] ? pattern[0].length : 16);

  // SVG dimensions (OG image standard: 1200x630)
  const W = 1200;
  const H = 630;
  const pad = 40;
  const headerH = 100;
  const gridTop = headerH + 20;
  const gridH = H - gridTop - pad;
  const gap = 3;
  const cellW = rows && cols ? (W - pad * 2 - gap * (cols - 1)) / cols : 10;
  const cellH = rows ? (gridH - gap * (rows - 1)) / rows : 10;

  let rects = '';
  for (let r = 0; r < rows; r++) {
    const color = drums[r]?.color || '#888';
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (cellW + gap);
      const y = gridTop + r * (cellH + gap);
      const active = pattern[r] && pattern[r][c];
      const fill = active ? color : 'rgba(255,255,255,0.06)';
      rects += `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="3" fill="${fill}"/>`;
    }
  }

  const escapeSvg = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#0a0a0a" rx="0"/>
  <text x="${pad}" y="60" fill="#e0e0e0" font-family="system-ui, sans-serif" font-size="36" font-weight="600">${escapeSvg(track.name)}</text>
  <text x="${pad}" y="${headerH}" fill="#666" font-family="system-ui, sans-serif" font-size="20">by ${escapeSvg(track.author)} · stochastic.fm</text>
  ${rects}
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
