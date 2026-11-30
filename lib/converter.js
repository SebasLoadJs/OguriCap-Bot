import {promises} from 'fs';
import {join} from 'path';
import {spawn} from 'child_process';
import {randomUUID} from 'crypto';

function safeMediaExt(value) {
  const clean = String(value || '').trim().toLowerCase();
  if (!/^[a-z0-9]{1,10}$/.test(clean)) {
    throw new Error('Invalid media extension');
  }
  return clean;
}

function ffmpeg(buffer, args = [], ext = '', ext2 = '') {
  return new Promise(async (resolve, reject) => {
    try {
      const safeInExt = safeMediaExt(ext);
      const safeOutExt = safeMediaExt(ext2);
      const baseDir = globalThis.__dirname ? globalThis.__dirname(import.meta.url) : process.cwd();
      const tmpDir = join(baseDir, './tmp');
      await promises.mkdir(tmpDir, { recursive: true });
      const id = randomUUID();
      const tmp = join(tmpDir, `${id}.${safeInExt}`);
      const out = join(tmpDir, `${id}.${safeOutExt}`);
      await promises.writeFile(tmp, buffer);
      const child = spawn('ffmpeg', [
        '-hide_banner',
        '-loglevel', 'error',
        '-nostdin',
        '-protocol_whitelist', 'file,pipe',
        '-y',
        '-i', tmp,
        ...args,
        out,
      ]);
      const timer = setTimeout(() => {
        try { child.kill('SIGKILL'); } catch {}
      }, 60000);
      timer.unref?.();
      child
          .on('error', async (err) => {
            clearTimeout(timer);
            await promises.unlink(tmp).catch(() => {});
            reject(err);
          })
          .on('close', async (code) => {
            clearTimeout(timer);
            try {
              await promises.unlink(tmp).catch(() => {});
              if (code !== 0) {
                await promises.unlink(out).catch(() => {});
                return reject(code);
              }
              resolve({
                data: await promises.readFile(out),
                filename: out,
                delete() {
                  return promises.unlink(out);
                },
              });
            } catch (e) {
              reject(e);
            }
          });
    } catch (e) {
      reject(e);
    }
  });
}

function toPTT(buffer, ext) {
  return ffmpeg(buffer, [
    '-vn',
    '-c:a', 'libopus',
    '-b:a', '128k',
    '-vbr', 'on',
  ], ext, 'ogg');
}

function toAudio(buffer, ext) {
  return ffmpeg(buffer, [
    '-vn',
    '-c:a', 'libopus',
    '-b:a', '128k',
    '-vbr', 'on',
    '-compression_level', '10',
  ], ext, 'opus');
}

function toVideo(buffer, ext) {
  return ffmpeg(buffer, [
    '-c:v', 'libx264',
    '-c:a', 'aac',
    '-ab', '128k',
    '-ar', '44100',
    '-crf', '32',
    '-preset', 'slow',
  ], ext, 'mp4');
}

export {
  toAudio,
  toPTT,
  toVideo,
  ffmpeg,
};