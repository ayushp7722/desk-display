const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const senses = { cam: 'off', mic: 'off', face: null, seenAt: 0, present: false, arrived: 0, left: Date.now(), sat: 0, level: 0, groove: 0, loudAt: 0, deaf: 0, look: { x: 0, y: 0 } };
const eye = document.getElementById('eye');
let camStream, camRun = 0, detector, micStream, micRun = 0, audio, analyser, wave, hush = 0.01;
let rest = { x: 0.5, y: 0.5 }, drift = { x: 0, y: 0, at: 0 };

const failed = e => e.name === 'NotAllowedError' ? 'blocked' : 'failed';
const here = () => senses.cam !== 'on' || senses.present;

async function startCamera() {
  if (senses.cam === 'on' || senses.cam === 'starting') return;
  senses.cam = 'starting';
  const run = ++camRun;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15 } } });
    if (run !== camRun) return stream.getTracks().forEach(t => t.stop());
    camStream = stream;
    stream.getVideoTracks()[0].onended = () => run === camRun && stopCamera('failed');
    eye.srcObject = stream;
    await eye.play();
    if (!detector) {
      const vision = await import(`${VISION}/vision_bundle.mjs`);
      detector = await vision.FaceDetector.createFromOptions(await vision.FilesetResolver.forVisionTasks(`${VISION}/wasm`), { baseOptions: { modelAssetPath: FACE_MODEL }, runningMode: 'VIDEO' });
    }
    if (run !== camRun) return;
    senses.cam = 'on';
    watch(run);
  } catch (e) {
    console.warn('camera', e);
    if (run === camRun) stopCamera(failed(e));
  }
}

function stopCamera(state = 'off') {
  camRun++;
  camStream?.getTracks().forEach(t => t.stop());
  camStream = null;
  senses.cam = state;
}

function watch(run) {
  if (run !== camRun) return;
  setTimeout(watch, senses.present ? 150 : 400, run);
  if (document.hidden || eye.readyState < 2) return;
  let best;
  try {
    for (const d of detector.detectForVideo(eye, performance.now()).detections) {
      if (!best || d.boundingBox.width > best.boundingBox.width) best = d;
    }
  } catch (e) {
    console.warn('face', e);
    return stopCamera('failed');
  }
  if (!best) return;
  const b = best.boundingBox;
  senses.face = { x: 1 - (b.originX + b.width / 2) / eye.videoWidth, y: (b.originY + b.height / 2) / eye.videoHeight, size: b.width / eye.videoWidth };
  senses.seenAt = Date.now();
}

async function startMic() {
  if (senses.mic === 'on' || senses.mic === 'starting') return;
  senses.mic = 'starting';
  const run = ++micRun;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (run !== micRun) return stream.getTracks().forEach(t => t.stop());
    micStream = stream;
    audio ||= new AudioContext();
    analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    wave = new Float32Array(analyser.fftSize);
    audio.createMediaStreamSource(stream).connect(analyser);
    senses.mic = 'on';
  } catch (e) {
    console.warn('microphone', e);
    if (run === micRun) stopMic(failed(e));
  }
}

function stopMic(state = 'off') {
  micRun++;
  micStream?.getTracks().forEach(t => t.stop());
  micStream = analyser = null;
  senses.mic = state;
  senses.level = senses.groove = 0;
}

function openSenses() {
  if (settings.cam) startCamera();
  if (settings.mic) startMic();
}

function sense(now, dt) {
  const seen = senses.cam === 'on' && now - senses.seenAt < 5000;
  if (seen !== senses.present) {
    senses.present = seen;
    senses[seen ? 'arrived' : 'left'] = now;
  }
  if (seen) senses.sat += dt;
  else if (now - senses.left > 3 * MINUTE) senses.sat = 0;

  let aim = drift;
  if (seen) {
    const f = senses.face;
    rest.x += (f.x - rest.x) * dt / 90000;
    rest.y += (f.y - rest.y) * dt / 90000;
    aim = { x: clamp((f.x - rest.x) * 3.2, -1, 1), y: clamp((f.y - rest.y) * 3.2, -1, 1) };
  } else if (now > drift.at) {
    drift = { x: Math.random() * 1.4 - 0.7, y: Math.random() * 0.8 - 0.4, at: now + 1500 + Math.random() * 3500 };
  }
  const k = 1 - Math.exp(-dt / (seen ? 90 : 260));
  senses.look.x += (aim.x - senses.look.x) * k;
  senses.look.y += (aim.y - senses.look.y) * k;

  if (!analyser || audio.state !== 'running') return;
  analyser.getFloatTimeDomainData(wave);
  let sum = 0;
  for (const v of wave) sum += v * v;
  const rms = Math.sqrt(sum / wave.length) + 1e-6;
  hush = Math.max(4e-4, hush + (rms - hush) * (1 - Math.exp(-dt / (rms < hush ? 800 : 120000))));
  const raw = now < senses.deaf ? 0 : clamp((20 * Math.log10(rms / hush) - 6) / 28);
  if (raw > 0.7 && rms > 0.05 && senses.level < 0.3 && now - senses.loudAt > 3000) senses.loudAt = now;
  senses.level += (raw - senses.level) * (1 - Math.exp(-dt / (raw > senses.level ? 40 : 320)));
  senses.groove += (raw - senses.groove) * (1 - Math.exp(-dt / 5000));
}

function chime(notes = [659, 880]) {
  if (!settings.sound) return;
  audio ||= new AudioContext();
  if (audio.state !== 'running') return void audio.resume().catch(() => {});
  senses.deaf = Date.now() + 170 * notes.length + 900;
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.17;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.65);
  });
}
