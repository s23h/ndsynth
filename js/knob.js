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
  const cs = getComputedStyle(document.documentElement);
  const knobRing = cs.getPropertyValue('--knob-ring').trim() || '#2a2a2a';
  const knobBody = cs.getPropertyValue('--knob-body').trim() || '#1a1a1a';
  const knobStroke = cs.getPropertyValue('--knob-stroke').trim() || '#333';
  const knobIndicator = cs.getPropertyValue('--knob-indicator').trim() || '#ccc';

  ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', knobRing); ring.setAttribute('stroke-width', '2');
  svg.appendChild(ring);

  // Body
  const body = document.createElementNS(ns, 'circle');
  body.setAttribute('cx', cx); body.setAttribute('cy', cy); body.setAttribute('r', r);
  body.setAttribute('fill', knobBody); body.setAttribute('stroke', knobStroke); body.setAttribute('stroke-width', '1.5');
  svg.appendChild(body);

  // Indicator line
  const line = document.createElementNS(ns, 'line');
  line.setAttribute('x1', cx); line.setAttribute('y1', cy - 5);
  line.setAttribute('x2', cx); line.setAttribute('y2', cy - r + 3);
  line.setAttribute('stroke', knobIndicator); line.setAttribute('stroke-width', '2.5');
  line.setAttribute('stroke-linecap', 'round');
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
  svg.addEventListener('mousedown', e => {
    e.preventDefault();
    dragging = true; startY = e.clientY; startVal = cur;
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);
  });

  function drag(e) {
    const dy = startY - e.clientY;
    const range = max - min;
    let v = startVal + (dy / 150) * range;
    v = Math.round(v / step) * step;
    v = Math.max(min, Math.min(max, v));
    if (v !== cur) { cur = v; update(); if (onChange) onChange(cur); }
  }

  function endDrag() {
    dragging = false;
    document.removeEventListener('mousemove', drag);
    document.removeEventListener('mouseup', endDrag);
  }

  // Double-click reset
  svg.addEventListener('dblclick', () => { cur = value; update(); if (onChange) onChange(cur); });

  update();

  el.setValue = v => { cur = v; update(); };
  el.getValue = () => cur;
  return el;
}
