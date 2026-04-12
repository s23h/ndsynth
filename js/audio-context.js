const ctx = new (window.AudioContext || window.webkitAudioContext)();

function warmUpAudio() {
  if (ctx.state === 'suspended') ctx.resume();
  document.removeEventListener('mousedown', warmUpAudio);
  document.removeEventListener('keydown', warmUpAudio);
  document.removeEventListener('touchstart', warmUpAudio);
}
document.addEventListener('mousedown', warmUpAudio);
document.addEventListener('keydown', warmUpAudio);
document.addEventListener('touchstart', warmUpAudio);

// Pre-generate reusable noise buffer
const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
const noiseData = noiseBuffer.getChannelData(0);
for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

export { ctx, noiseBuffer };
