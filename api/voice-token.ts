import type {IncomingMessage, ServerResponse} from 'http';
import {mintEphemeralVoiceToken} from '../server/geminiConfig.js';

interface VercelRequest extends IncomingMessage {
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({error: 'Method not allowed'});
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'Voice service is not configured. Please set GEMINI_API_KEY in your deployment environment variables.',
    });
    return;
  }

  try {
    const credentials = await mintEphemeralVoiceToken();
    res.status(200).json(credentials);
  } catch (err) {
    console.error('Error minting ephemeral voice token:', err);
    res.status(500).json({
      error: 'Unable to initialize the voice service right now. Please try again.',
    });
  }
}
