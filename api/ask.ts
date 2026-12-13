import type {IncomingMessage, ServerResponse} from 'http';
import {answerTextQuestion} from '../server/geminiConfig.js';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: {question?: unknown};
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
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const parsedBody =
    typeof req.body === 'string'
      ? (JSON.parse(req.body) as {question?: unknown})
      : req.body;
  const question =
    typeof parsedBody?.question === 'string' ? parsedBody.question.trim() : '';
  if (!question) {
    res.status(400).json({error: 'Please enter a question.'});
    return;
  }

  try {
    const answer = await answerTextQuestion(question);
    res.status(200).json({answer});
  } catch (err) {
    console.error('Error in /api/ask:', err);
    res.status(500).json({
      error: 'Unable to reach the assistant right now. Please try again.',
    });
  }
}
