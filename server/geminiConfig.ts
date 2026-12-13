import {GoogleGenAI, Modality} from '@google/genai';

export const LIVE_VOICE_MODEL = 'gemini-4-live';
export const TEXT_FALLBACK_MODEL = 'gemini-4-hydrogen';

export const CV_GROUNDING = `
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
- Seeking a six-month internship in Strategic Planning, Brand Strategy, Advertising or Marketing, with a start date between April and June 2027.
`;

export function buildSystemInstruction(): string {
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

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return apiKey;
}

export async function mintEphemeralVoiceToken() {
  const apiKey = getApiKey();
  // Ephemeral tokens for Live API require v1alpha
  const tokenAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1alpha',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const now = Date.now();
  const token = await tokenAi.authTokens.create({
    config: {
      uses: 1,
      newSessionExpireTime: new Date(now + 2 * 60 * 1000).toISOString(),
      expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
      liveConnectConstraints: {
        model: LIVE_VOICE_MODEL,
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
      },
    },
  });

  if (!token.name) {
    throw new Error('Failed to create ephemeral voice token.');
  }

  return {
    token: token.name,
    model: LIVE_VOICE_MODEL,
    apiVersion: 'v1alpha' as const,
  };
}

export async function answerTextQuestion(question: string): Promise<string> {
  const apiKey = getApiKey();
  const textAi = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const response = await textAi.models.generateContent({
    model: TEXT_FALLBACK_MODEL,
    contents: question,
    config: {
      systemInstruction: buildSystemInstruction(),
    },
  });

  return response.text ?? '';
}
