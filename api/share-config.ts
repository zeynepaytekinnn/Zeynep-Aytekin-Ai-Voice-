import type {IncomingMessage, ServerResponse} from 'http';

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

export default function handler(req: IncomingMessage, res: VercelResponse) {
  const appUrl = process.env.APP_URL?.trim();
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  const host = req.headers.host;
  const protoHeader = req.headers['x-forwarded-proto'];
  const protocol = Array.isArray(protoHeader)
    ? protoHeader[0]
    : protoHeader || 'https';

  let shareUrl = '';
  if (appUrl && appUrl !== 'MY_APP_URL') {
    shareUrl = appUrl;
  } else if (host) {
    shareUrl = `${protocol}://${host}`;
  } else if (vercelUrl) {
    shareUrl = vercelUrl.startsWith('http') ? vercelUrl : `https://${vercelUrl}`;
  }

  res.status(200).json({shareUrl});
}
