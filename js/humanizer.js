export function humanize(params, baseVelocity) {
  const velRange = params.velocityJitter / 100;
  const velocityMod = 1 + (Math.random() - 0.5) * 2 * velRange;
  const velocity = Math.max(0.05, Math.min(1.0, baseVelocity * velocityMod));

  const timingOffset = (Math.random() - 0.5) * 2 * (params.timingJitter / 1000);

  const toneRange = params.toneJitter / 100;
  const toneOffset = (Math.random() - 0.5) * 2 * toneRange;

  return { velocity, timingOffset, toneOffset };
}

export function shouldInsertGhost(params) {
  return Math.random() * 100 < params.ghostNoteProb;
}

export function ghostVelocity() {
  return 0.15 + Math.random() * 0.1;
}
