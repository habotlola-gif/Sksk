const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const FPS = 25;
(async () => {
  const dir = __dirname;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const TLJ = require('fs').readFileSync(path.join(dir, 'timeline.json'), 'utf8');
  await p.addInitScript(j => { window.TL = JSON.parse(j); }, TLJ);
  await p.goto('file://' + path.join(dir, 'v2.html'));
  const total = await p.evaluate(() => window.TOTAL);
  const frames = Math.round(total * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', path.join(dir, 'audio_vo.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', path.join(dir, 'pravila-zimney-derevni-ozvuchka.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const BATCH = 25;
  for (let i = 0; i < frames; i += BATCH) {
    const urls = await p.evaluate(([i0, n, fps]) => {
      const r = [];
      for (let k = i0; k < i0 + n; k++) r.push(window.grab(k / fps, 0.93).split(',')[1]);
      return r;
    }, [i, Math.min(BATCH, frames - i), FPS]);
    for (const u of urls) {
      if (!ff.stdin.write(Buffer.from(u, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    }
    if (i % 500 === 0) console.log('frame', i, '/', frames);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('done');
})();
