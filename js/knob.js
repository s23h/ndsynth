export function createKnob({ label, value, min, max, step = 1, format, onChange }) {
  const el = document.createElement('div');
  el.className = 'knob';

  const size = 52;
  const cx = size / 2, cy = size / 2, r = 19;
  const minA = -135, maxA = 135;
  let cur = value;

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('width', 44);
  svg.setAttribute('height', 44);

  // Outer ring
  const ring = document.createElementNS(ns, 'circle');
  ring.setAttribute('cx', cx); ring.setAttribute('cy', cy); ring.setAttribute('r', r + 3);
  ring.setAttribute('fill', 'none'); ring.setAttribute('stroke-width', '2');
  ring.style.stroke = 'var(--knob-ring, #2a2a2a)';
  svg.appendChild(ring);

  // Body
  const body = document.createElementNS(ns, 'circle');
  body.setAttribute('cx', cx); body.setAttribute('cy', cy); body.setAttribute('r', r);
  body.setAttribute('stroke-width', '1.5');
  body.style.fill = 'var(--knob-body, #1a1a1a)';
  body.style.stroke = 'var(--knob-stroke, #333)';
  svg.appendChild(body);

  // Indicator line
  const line = document.createElementNS(ns, 'line');
  line.setAttribute('x1', cx); line.setAttribute('y1', cy - 5);
  line.setAttribute('x2', cx); line.setAttribute('y2', cy - r + 3);
  line.setAttribute('stroke-width', '2.5');
  line.setAttribute('stroke-linecap', 'round');
  line.style.stroke = 'var(--knob-indicator, #ccc)';
  svg.appendChild(line);

  const labelEl = document.createElement('div');
  labelEl.className = 'knob-label';
  labelEl.textContent = label;

  const valEl = document.createElement('div');
  valEl.className = 'knob-value';

  el.appendChild(svg);
  el.appendChild(labelEl);
  el.appendChild(valEl);

  function angle(v) { return minA + ((v - min) / (max - min)) * (maxA - minA); }

  function update() {
    line.setAttribute('transform', `rotate(${angle(cur)}, ${cx}, ${cy})`);
    valEl.textContent = format ? format(cur) : cur;
  }

  // Drag
  let dragging = false, startY, startVal;

  svg.style.cursor = 'ns-resize';
  svg.style.touchAction = 'none';
  svg.addEventListener('pointerdown', e => {
    e.preventDefault();
    dragging = true; startY = e.clientY; startVal = cur;
    svg.setPointerCapture(e.pointerId);
    svg.addEventListener('pointermove', drag);
    svg.addEventListener('pointerup', endDrag);
  });

  function drag(e) {
    const dy = startY - e.clientY;
    const range = max - min;
    let v = startVal + (dy / 150) * range;
    v = Math.round(v / step) * step;
    v = Math.max(min, Math.min(max, v));
    if (v !== cur) { cur = v; update(); if (onChange) onChange(cur); }
  }

  function endDrag(e) {
    dragging = false;
    svg.releasePointerCapture(e.pointerId);
    svg.removeEventListener('pointermove', drag);
    svg.removeEventListener('pointerup', endDrag);
  }

  // Double-click reset
  svg.addEventListener('dblclick', () => { cur = value; update(); if (onChange) onChange(cur); });

  update();

  el.setValue = v => { cur = v; update(); };
  el.getValue = () => cur;
  return el;
}
