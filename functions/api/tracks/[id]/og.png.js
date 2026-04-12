// GET /api/tracks/:id/og.png — generate OG image as PNG
// Minimal PNG encoder for Cloudflare Workers (no Canvas needed)

function parseHex(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
  return [parseInt(hex.slice(0,2),16), parseInt(hex.slice(2,4),16), parseInt(hex.slice(4,6),16)];
}

function fillRect(pixels, W, x, y, w, h, r, g, b) {
  x = Math.round(x); y = Math.round(y);
  w = Math.round(w); h = Math.round(h);
  for (let row = y; row < y + h; row++) {
    if (row < 0 || row >= pixels.length) continue;
    for (let col = x; col < x + w; col++) {
      if (col < 0 || col >= W) continue;
      const i = col * 3;
      pixels[row][i] = r;
      pixels[row][i+1] = g;
      pixels[row][i+2] = b;
    }
  }
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ crc32Table[(c ^ buf[i]) & 0xff];
  }
  return (c ^ 0xffffffff) >>> 0;
}

const crc32Table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crc32Table[i] = c >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const buf = new Uint8Array(12 + len);
  const view = new DataView(buf.buffer);
  view.setUint32(0, len);
  buf.set(new TextEncoder().encode(type), 4);
  buf.set(data, 8);
  const crcData = buf.slice(4, 8 + len);
  view.setUint32(8 + len, crc32(crcData));
  return buf;
}

async function deflate(data) {
  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  writer.write(data);
  writer.close();
  const reader = cs.readable.getReader();
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

async function encodePNG(pixels, W, H) {
  // Build raw scanlines (filter byte 0 = None for each row)
  const rawLen = H * (1 + W * 3);
  const raw = new Uint8Array(rawLen);
  let offset = 0;
  for (let y = 0; y < H; y++) {
    raw[offset++] = 0; // filter: none
    raw.set(pixels[y], offset);
    offset += W * 3;
  }

  const compressed = await deflate(raw);

  // IHDR
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, W);
  ihdrView.setUint32(4, H);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 2;  // color type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(sig.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let pos = 0;
  png.set(sig, pos); pos += sig.length;
  png.set(ihdrChunk, pos); pos += ihdrChunk.length;
  png.set(idatChunk, pos); pos += idatChunk.length;
  png.set(iendChunk, pos);
  return png;
}

// Simple bitmap font for text rendering (uppercase + digits + common punctuation)
const GLYPHS = {};
const G = (ch, rows) => { GLYPHS[ch] = rows; };
// 5x7 pixel font — each row is a 5-bit number
G('A',[0b01110,0b10001,0b10001,0b11111,0b10001,0b10001,0b10001]);
G('B',[0b11110,0b10001,0b10001,0b11110,0b10001,0b10001,0b11110]);
G('C',[0b01110,0b10001,0b10000,0b10000,0b10000,0b10001,0b01110]);
G('D',[0b11110,0b10001,0b10001,0b10001,0b10001,0b10001,0b11110]);
G('E',[0b11111,0b10000,0b10000,0b11110,0b10000,0b10000,0b11111]);
G('F',[0b11111,0b10000,0b10000,0b11110,0b10000,0b10000,0b10000]);
G('G',[0b01110,0b10001,0b10000,0b10111,0b10001,0b10001,0b01110]);
G('H',[0b10001,0b10001,0b10001,0b11111,0b10001,0b10001,0b10001]);
G('I',[0b01110,0b00100,0b00100,0b00100,0b00100,0b00100,0b01110]);
G('J',[0b00111,0b00010,0b00010,0b00010,0b00010,0b10010,0b01100]);
G('K',[0b10001,0b10010,0b10100,0b11000,0b10100,0b10010,0b10001]);
G('L',[0b10000,0b10000,0b10000,0b10000,0b10000,0b10000,0b11111]);
G('M',[0b10001,0b11011,0b10101,0b10101,0b10001,0b10001,0b10001]);
G('N',[0b10001,0b11001,0b10101,0b10011,0b10001,0b10001,0b10001]);
G('O',[0b01110,0b10001,0b10001,0b10001,0b10001,0b10001,0b01110]);
G('P',[0b11110,0b10001,0b10001,0b11110,0b10000,0b10000,0b10000]);
G('Q',[0b01110,0b10001,0b10001,0b10001,0b10101,0b10010,0b01101]);
G('R',[0b11110,0b10001,0b10001,0b11110,0b10100,0b10010,0b10001]);
G('S',[0b01110,0b10001,0b10000,0b01110,0b00001,0b10001,0b01110]);
G('T',[0b11111,0b00100,0b00100,0b00100,0b00100,0b00100,0b00100]);
G('U',[0b10001,0b10001,0b10001,0b10001,0b10001,0b10001,0b01110]);
G('V',[0b10001,0b10001,0b10001,0b10001,0b10001,0b01010,0b00100]);
G('W',[0b10001,0b10001,0b10001,0b10101,0b10101,0b11011,0b10001]);
G('X',[0b10001,0b10001,0b01010,0b00100,0b01010,0b10001,0b10001]);
G('Y',[0b10001,0b10001,0b01010,0b00100,0b00100,0b00100,0b00100]);
G('Z',[0b11111,0b00001,0b00010,0b00100,0b01000,0b10000,0b11111]);
G('0',[0b01110,0b10001,0b10011,0b10101,0b11001,0b10001,0b01110]);
G('1',[0b00100,0b01100,0b00100,0b00100,0b00100,0b00100,0b01110]);
G('2',[0b01110,0b10001,0b00001,0b00110,0b01000,0b10000,0b11111]);
G('3',[0b01110,0b10001,0b00001,0b00110,0b00001,0b10001,0b01110]);
G('4',[0b00010,0b00110,0b01010,0b10010,0b11111,0b00010,0b00010]);
G('5',[0b11111,0b10000,0b11110,0b00001,0b00001,0b10001,0b01110]);
G('6',[0b01110,0b10000,0b11110,0b10001,0b10001,0b10001,0b01110]);
G('7',[0b11111,0b00001,0b00010,0b00100,0b01000,0b01000,0b01000]);
G('8',[0b01110,0b10001,0b10001,0b01110,0b10001,0b10001,0b01110]);
G('9',[0b01110,0b10001,0b10001,0b01111,0b00001,0b00001,0b01110]);
G(' ',[0,0,0,0,0,0,0]);
G('.',[0,0,0,0,0,0,0b00100]);
G('-',[0,0,0,0b01110,0,0,0]);
G('\'',[0b00100,0b00100,0,0,0,0,0]);

function drawText(pixels, W, text, startX, startY, scale, r, g, b) {
  const chars = text.toUpperCase().split('');
  let cx = startX;
  for (const ch of chars) {
    const glyph = GLYPHS[ch];
    if (!glyph) { cx += 4 * scale; continue; }
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row] & (1 << (4 - col))) {
          fillRect(pixels, W, cx + col * scale, startY + row * scale, scale, scale, r, g, b);
        }
      }
    }
    cx += 6 * scale;
  }
}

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

  // Image dimensions (standard OG: 1200x630)
  const W = 600;
  const H = 315;
  const pad = 20;
  const headerH = 60;
  const gridTop = headerH;
  const gridH = H - gridTop - pad;
  const gap = 2;
  const cellW = rows && cols ? (W - pad * 2 - gap * (cols - 1)) / cols : 10;
  const cellH = rows ? (gridH - gap * (rows - 1)) / rows : 10;

  // Create pixel buffer (array of rows, each row is W*3 bytes RGB)
  const pixels = [];
  const bg = [14, 14, 14]; // #0e0e0e
  for (let y = 0; y < H; y++) {
    const row = new Uint8Array(W * 3);
    for (let x = 0; x < W; x++) {
      row[x*3] = bg[0]; row[x*3+1] = bg[1]; row[x*3+2] = bg[2];
    }
    pixels.push(row);
  }

  // Draw title text
  drawText(pixels, W, track.name, pad, 14, 3, 220, 220, 220);
  // Draw author
  drawText(pixels, W, 'by ' + track.author, pad, 40, 2, 100, 100, 100);

  // Draw grid
  const inactiveColor = [22, 22, 22];
  for (let r = 0; r < rows; r++) {
    const color = parseHex(drums[r]?.color || '#888');
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (cellW + gap);
      const y = gridTop + r * (cellH + gap);
      const active = pattern[r] && pattern[r][c];
      const [cr, cg, cb] = active ? color : inactiveColor;
      fillRect(pixels, W, x, y, cellW, cellH, cr, cg, cb);
    }
  }

  const png = await encodePNG(pixels, W, H);

  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
