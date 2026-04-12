const ctx = new (window.AudioContext || window.webkitAudioContext)();

// iOS silent-mode workaround: playing an HTML <audio> element forces the audio
// session into "playback" category, which ignores the mute switch.
let iosUnlocked = false;
function unlockIOSAudio() {
  if (iosUnlocked) return;
  iosUnlocked = true;
  // Tiny silent WAV (44 bytes)
  const silentDataURI = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  const audio = new Audio(silentDataURI);
  audio.setAttribute('playsinline', '');
  audio.play().catch(() => {});
}

function warmUpAudio() {
  if (ctx.state === 'suspended') ctx.resume();
  unlockIOSAudio();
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
