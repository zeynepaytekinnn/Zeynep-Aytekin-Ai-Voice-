import 'dotenv/config';
import path from 'path';
import express from 'express';
import {
  answerTextQuestion,
  mintEphemeralVoiceToken,
} from './server/geminiConfig.ts';

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/share-config', (req, res) => {
    const appUrl = process.env.APP_URL?.trim();
    const host = req.get('host');
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const fallbackUrl = host ? `${protocol}://${host}` : '';
    res.json({
      shareUrl: appUrl && appUrl !== 'MY_APP_URL' ? appUrl : fallbackUrl,
    });
  });

  // Ephemeral token endpoint for direct browser-to-Gemini Live API connection
  app.post('/api/voice-token', async (_req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Voice service is not configured. Please set GEMINI_API_KEY in your environment variables.',
      });
      return;
    }

    try {
      const credentials = await mintEphemeralVoiceToken();
      res.json(credentials);
    } catch (err) {
      console.error('Error minting ephemeral voice token:', err);
      res.status(500).json({
        error:
          'Unable to initialize the voice service right now. Please try again.',
      });
    }
  });

  // Text fallback endpoint for visitors who type a question without microphone access
  app.post('/api/ask', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }
    const question =
      typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question) {
      res.status(400).json({error: 'Please enter a question.'});
      return;
    }

    try {
      const answer = await answerTextQuestion(question);
      res.json({answer});
    } catch (err) {
      console.error('Error in /api/ask:', err);
      res.status(500).json({
        error: 'Unable to reach the assistant right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
