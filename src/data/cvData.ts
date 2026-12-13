export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  highlights: string[];
}

export interface EducationItem {
  id: string;
  period: string;
  title: string;
  institution?: string;
  note?: string;
}

export interface LanguageProficiency {
  language: string;
  level: string;
}

export const CV_PDF_PATH = '/assets/aistudio/Zeynep_Aytekin_CV_ee2df687.pdf';

export const PROFILE = {
  name: 'Zeynep Aytekin',
  location: 'Paris, France',
  email: 'cestzaytek@gmail.com',
  phone: '+33 7 44 81 48 43',
  positioning: 'Strategic Planning, Brand Strategy & Communication',
  kicker: 'Paris, France · EFAP Paris',
  heroSummary:
    'Specialized MBA candidate in Communication & Strategic Marketing at EFAP Paris, pairing agency strategic planning experience at MullenLowe Istanbul with editorial authorship at Marie Claire Turkey and a Bachelor of Arts in Advertising from Istanbul Bilgi University.',
  availabilityStatement:
    'Seeking a six-month internship in Strategic Planning, Brand Strategy, Advertising or Marketing, with a start date between April and June 2027.',
};

export const WORK_EXPERIENCE: ExperienceItem[] = [
  {
    id: 'marie-claire',
    period: 'June 2025',
    role: 'Editorial Contributor',
    organization: 'Marie Claire Turkey',
    highlights: [
      'Authored five pages of advertorial and editorial content for the magazine’s monthly issue, covering fashion, beauty, jewellery, travel, hospitality and lifestyle.',
      'Selected and coordinated visual content for print editorial spreads.',
    ],
  },
  {
    id: 'mullenlowe',
    period: 'June – August 2025',
    role: 'Strategic Planning Intern',
    organization: 'MullenLowe Istanbul',
    highlights: [
      'Conducted market and consumer research, competitive benchmarking and advertising campaign analyses.',
      'Contributed to strategic planning projects for various brands across multiple sectors, including Bepanthen (Bayer) and Migros, assisting in the development of consumer insights and creative briefs.',
      'Supported brand naming and market entry strategy for an international FMCG brand.',
      'Prepared weekly industry bulletins covering advertising trends, industry news and competitor activities.',
    ],
  },
];

export const ADDITIONAL_EXPERIENCE: ExperienceItem[] = [
  {
    id: 'ciragan-palace',
    period: 'June – September 2021',
    role: 'Front Office Agent',
    organization: 'Çırağan Palace Kempinski Istanbul',
    highlights: [
      'Managed guest check-ins and check-outs, assisted with guest inquiries, and provided administrative support in the Business Center within a luxury hospitality environment.',
    ],
  },
];

export const EDUCATION: EducationItem[] = [
  {
    id: 'efap',
    period: '2026 - present',
    title: 'Specialized MBA in Communication & Strategic Marketing',
    institution: 'EFAP Paris',
  },
  {
    id: 'bilgi',
    period: '2022 - 2026',
    title: 'Bachelor of Arts in Advertising',
    institution: 'Istanbul Bilgi University (Faculty of Communication)',
  },
  {
    id: 'saint-joseph',
    period: '2017 - 2022',
    title: 'Lycée Français Saint Joseph d’Istanbul',
  },
];

export const KEY_SKILLS: string[] = [
  'Strategic Planning',
  'Market Research',
  'Copywriting',
  'Quantitative & Qualitative Research',
  'Media Planning',
  'Competitive Benchmarking',
  'Editorial Writing',
  'Translation',
];

export const SOFTWARE_TOOLS: string[] = [
  'Microsoft Office (Word, Excel, PowerPoint, Outlook)',
  'Keynote',
  'Pages',
  'Google Docs',
  'Canva',
];

export const LANGUAGES: LanguageProficiency[] = [
  {language: 'French', level: 'Full professional proficiency'},
  {language: 'English', level: 'Native or Bilingual proficiency'},
  {language: 'Turkish', level: 'Native or Bilingual proficiency'},
];

export const VOICE_UI_COPY = {
  eyebrow: 'Personal AI Voice Assistant',
  heading: 'Speak with Zeynep’s Assistant',
  subtitle:
    'Ask in real time about Zeynep’s strategic planning experience, academic background, skills, or 2027 internship availability.',
  openingGreeting:
    '“Hello, I’m Zeynep Aytekin’s personal AI assistant. What would you like to know about her?”',
  startBtn: 'Start Conversation',
  muteBtn: 'Mute',
  unmuteBtn: 'Unmute',
  endBtn: 'End Call',
  statusIdle: 'Press the microphone to speak',
  statusConnecting: 'Connecting voice session…',
  statusListening: 'Listening — speak naturally',
  statusSpeaking: 'Speaking',
  statusMuted: 'Microphone muted',
  statusEnded: 'Conversation ended',
  promptTitle: 'Suggested questions',
  prompts: [
    'Tell me about her strategic planning work at MullenLowe Istanbul.',
    'What did she write for Marie Claire Turkey?',
    'What is her educational background and internship availability?',
  ],
  textPlaceholder: 'Or type a question if you prefer text…',
  sendLabel: 'Ask',
  transcriptEmpty:
    'Your live voice conversation transcript will appear here.',
  visitorLabel: 'You',
  assistantLabel: 'Zeynep’s AI Assistant',
};
