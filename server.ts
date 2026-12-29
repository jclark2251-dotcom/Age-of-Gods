import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSpeechWav, getVoiceErrorResponse, TtsQuotaError } from './server/tts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

process.on('unhandledRejection', (reason) => {
  console.error('[Server unhandledRejection]', reason);
});

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/tts', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Voice service is not configured yet.',
        code: 'MISSING_KEY',
      });
      return;
    }

    const body = req.body as { speaker?: unknown; sprite?: unknown; text?: unknown } | undefined;
    const speaker = typeof body?.speaker === 'string' ? body.speaker.trim() : '';
    const sprite = typeof body?.sprite === 'string' ? body.sprite.trim() : undefined;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!speaker || speaker.length > 80) {
      res.status(400).json({ error: 'A valid speaker name is required.', code: 'INVALID_INPUT' });
      return;
    }
    if (!text || text.length > 1200) {
      res.status(400).json({
        error: 'Dialogue text must be between 1 and 1200 characters.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    try {
      const { buffer, voiceUsed, cached } = await generateSpeechWav(speaker, text, sprite);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'private, max-age=604800');
      res.setHeader('X-Voice-Name', voiceUsed);
      res.setHeader('X-Voice-Cache', cached ? 'HIT' : 'MISS');
      res.status(200).send(buffer);
    } catch (err) {
      const mapped = getVoiceErrorResponse(err);
      if (err instanceof TtsQuotaError || mapped.status === 429) {
        console.warn(`[TTS quota] ${mapped.code}: ${mapped.message}`);
      } else {
        console.error('[TTS error]', err);
      }
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // Serve pre-recorded voice clips with aggressive browser caching so repeat plays are instant.
  const voicesDir = isProd
    ? path.resolve(__dirname, 'dist', 'voices')
    : path.resolve(__dirname, 'public', 'voices');
  if (fs.existsSync(voicesDir)) {
    app.use(
      '/voices',
      express.static(voicesDir, {
        maxAge: '365d',
        immutable: true,
        etag: true,
      })
    );
  }

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Age of Gods server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
