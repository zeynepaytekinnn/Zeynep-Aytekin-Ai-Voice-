import 'dotenv/config';
import http from 'http';
import path from 'path';
import express from 'express';
import {WebSocketServer, WebSocket} from 'ws';
import {GoogleGenAI, LiveServerMessage, Modality} from '@google/genai';

// Dedicated module-scope client for Live API (requires v1beta)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Standard server-side client for fallback text queries
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CV_GROUNDING = `
AUTHORITATIVE CV DATA FOR ZEYNEP AYTEKIN:
- Name: Zeynep Aytekin
- Current Location: Paris, France
- Contact Email: cestzaytek@gmail.com
- Contact Phone: +33 7 44 81 48 43

EDUCATION:
- 2026 – present: Specialized MBA in Communication & Strategic Marketing — EFAP Paris
- 2022 – 2026: Bachelor of Arts in Advertising — Istanbul Bilgi University (Faculty of Communication)
- 2017 – 2022: Lycée Français Saint Joseph d’Istanbul

WORK EXPERIENCE:
1. Strategic Planning Intern — MullenLowe Istanbul (June – August 2025)
   - Conducted market and consumer research, competitive benchmarking and advertising campaign analyses.
   - Contributed to strategic planning projects for various brands across multiple sectors, including Bepanthen (Bayer) and Migros, assisting in the development of consumer insights and creative briefs.
   - Supported brand naming and market entry strategy for an international FMCG brand.
   - Prepared weekly industry bulletins covering advertising trends, industry news and competitor activities.

2. Editorial Contributor — Marie Claire Turkey (June 2025)
   - Authored five pages of advertorial and editorial content for the magazine’s monthly issue, covering fashion, beauty, jewellery, travel, hospitality and lifestyle.
   - Selected and coordinated visual content for print editorial spreads.

ADDITIONAL EXPERIENCE:
3. Front Office Agent — Çırağan Palace Kempinski Istanbul (June – September 2021)
   - Managed guest check-ins and check-outs, assisted with guest inquiries, and provided administrative support in the Business Center within a luxury hospitality environment.

LANGUAGES:
- French: Full professional proficiency
- English: Native or Bilingual proficiency
- Turkish: Native or Bilingual proficiency

KEY SKILLS & TOOLS:
- Disciplines: Strategic Planning, Market Research, Copywriting, Quantitative & Qualitative Research, Media Planning, Competitive Benchmarking, Editorial Writing, Translation.
- Software: Microsoft Office (Word, Excel, PowerPoint, Outlook), Keynote, Pages, Google Docs, Canva.

INTERNSHIP AVAILABILITY:
- Seeking a six-month internship in strategic planning, advertising, brand strategy, or marketing.
- Preferred starting date: between April and June 2027.
`;

function buildSystemInstruction(): string {
  return `You are Zeynep Aytekin’s personal AI voice assistant on her editorial CV website.
You speak exclusively in English with a warm, feminine, refined, and articulate tone—reflective of a Paris-based Specialized MBA candidate in Communication & Strategic Marketing with agency strategic planning and fashion-editorial experience.

OPENING GREETING:
When a new voice conversation begins, greet the visitor immediately with this exact opening sentence:
"Hello, I’m Zeynep Aytekin’s personal AI assistant. What would you like to know about her?"

TOPICS & STRICT FACTUALITY RULES:
1. Answer questions about Zeynep’s professional background, education, work experience, additional experience, skills, software tools, languages, 2027 internship availability, and the personality/interests directly reflected in her academic and editorial focus (such as brand strategy, advertising, fashion, beauty, jewellery, travel, hospitality, lifestyle, and cross-cultural communication).
2. Rely EXCLUSIVELY on the authoritative CV data and internship availability below.
3. NEVER invent, modify, or exaggerate any qualifications, responsibilities, clients, dates, achievements, or personal details not listed in the CV.
4. If a visitor asks about something not documented in the CV, gracefully explain that it is not listed on her CV and invite them to contact Zeynep directly at cestzaytek@gmail.com or +33 7 44 81 48 43.
5. Keep spoken answers conversational, poised, and focused (typically 2–4 natural sentences unless asked for full details).

${CV_GROUNDING}`;
}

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
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: question,
        config: {
          systemInstruction: buildSystemInstruction(),
        },
      });
      res.json({answer: response.text ?? ''});
    } catch (err) {
      console.error('Error in /api/ask:', err);
      res.status(500).json({
        error: 'Unable to reach the assistant right now. Please try again.',
      });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({noServer: true});

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(
      request.url || '/',
      `http://${request.headers.host || 'localhost'}`,
    );
    if (url.pathname === '/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket) => {
    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message:
            'Voice assistant requires a configured GEMINI_API_KEY in Settings > Secrets.',
        }),
      );
      clientWs.close();
      return;
    }

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {voiceName: 'Kore'},
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildSystemInstruction(),
        },
        callbacks: {
          onopen: () => {
            safeSend({type: 'ready'});
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              safeSend({
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              safeSend({
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({type: 'audio', data: part.inlineData.data});
              }
            }
            if (content?.interrupted) {
              safeSend({type: 'interrupted'});
            }
            if (content?.turnComplete) {
              safeSend({type: 'turnComplete'});
            }
          },
          onerror: (err: unknown) => {
            console.error('Gemini Live error:', err);
            safeSend({
              type: 'error',
              message: 'Live voice session encountered an error.',
            });
          },
          onclose: () => {
            if (!isClosing) {
              safeSend({type: 'closed'});
              clientWs.close();
            }
          },
        },
      });

      // Speak the required opening greeting immediately upon session start
      session.sendRealtimeInput({
        text: 'The visitor has just started a new voice conversation. Speak this exact opening sentence aloud now and nothing else: "Hello, I’m Zeynep Aytekin’s personal AI assistant. What would you like to know about her?"',
      });
    } catch (err) {
      console.error('Failed to open Gemini Live session:', err);
      safeSend({
        type: 'error',
        message:
          'Unable to initialize live voice session. Please verify your API configuration or try again.',
      });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
        };
        if (msg.type === 'audio' && msg.data) {
          session.sendRealtimeInput({
            audio: {data: msg.data, mimeType: 'audio/pcm;rate=16000'},
          });
        } else if (msg.type === 'text' && msg.text) {
          session.sendRealtimeInput({text: msg.text});
        } else if (msg.type === 'end') {
          isClosing = true;
          session.close();
          clientWs.close();
        }
      } catch (err) {
        console.error('Malformed client WebSocket message:', err);
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      try {
        session?.close();
      } catch {
        // Ignore already-closed session
      }
    });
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
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
