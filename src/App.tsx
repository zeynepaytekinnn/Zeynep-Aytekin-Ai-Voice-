import {useRef, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Mail,
  MapPin,
  Menu,
  Mic,
  Phone,
  X,
} from 'lucide-react';
import {
  ADDITIONAL_EXPERIENCE,
  CV_PDF_PATH,
  EDUCATION,
  KEY_SKILLS,
  LANGUAGES,
  PROFILE,
  SOFTWARE_TOOLS,
  WORK_EXPERIENCE,
} from './data/cvData';
import {
  VoiceAssistant,
  VoiceAssistantHandle,
} from './components/VoiceAssistant';
import {ShareQrCard} from './components/ShareQrCard';

const NAV_LINKS = [
  {href: '#experience', label: 'Experience'},
  {href: '#education', label: 'Education'},
  {href: '#skills', label: 'Skills'},
  {href: '#languages', label: 'Languages'},
  {href: '#contact', label: 'Contact'},
];

export default function App() {
  const voiceRef = useRef<VoiceAssistantHandle | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  const handleStartVoiceFromHero = () => {
    const target = document.getElementById('voice-assistant');
    target?.scrollIntoView({behavior: 'smooth', block: 'center'});
    voiceRef.current?.startSession();
  };

  const handleCopyContact = async (
    value: string,
    field: 'email' | 'phone',
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1615] selection:bg-[#6B1D2F] selection:text-[#FAF7F2]">
      {/* Top Bar Contract: 3 zones (Brand wordmark | 5 single-line nav links | 1 primary CTA) */}
      <header className="sticky top-0 z-40 border-b border-[#E2DBD0] bg-[#FAF7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6 lg:px-10">
          <a
            href="#top"
            className="font-serif text-xl font-medium tracking-tight text-[#1A1615] whitespace-nowrap shrink-0"
          >
            {PROFILE.name}
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm text-[#5C534E]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-[#6B1D2F] whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={CV_PDF_PATH}
              download="Zeynep_Aytekin_CV.pdf"
              className="hidden sm:inline-flex min-h-[40px] items-center gap-2 bg-[#6B1D2F] px-4 py-2 text-xs font-medium tracking-wider uppercase text-[#FAF7F2] transition-colors hover:bg-[#521422] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download CV</span>
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label={
                mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              className="inline-flex h-10 w-10 items-center justify-center border border-[#E2DBD0] text-[#1A1615] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E2DBD0] bg-[#FAF7F2] px-6 py-5 md:hidden">
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col space-y-3"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 text-sm text-[#1A1615] transition-colors hover:text-[#6B1D2F]"
                >
                  {link.label}
                </a>
              ))}
              <a
                href={CV_PDF_PATH}
                download="Zeynep_Aytekin_CV.pdf"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#6B1D2F] px-4 py-2.5 text-xs font-medium tracking-wider uppercase text-[#FAF7F2]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download PDF CV</span>
              </a>
            </nav>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Split: Editorial Positioning + Prominent Personal AI Voice Assistant */}
        <section className="mx-auto max-w-[1200px] px-6 pt-12 pb-16 lg:px-10 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#6B1D2F]">
                  {PROFILE.kicker}
                </p>
                <h1 className="mt-4 font-serif text-5xl font-medium leading-[1.03] tracking-tight text-[#1A1615] sm:text-6xl lg:text-7xl">
                  {PROFILE.name}
                </h1>
                <p className="mt-5 font-serif text-2xl italic leading-snug text-[#5C534E] sm:text-3xl">
                  {PROFILE.positioning}
                </p>

                {/* Short Professional Introduction */}
                <p className="mt-7 max-w-xl text-base leading-relaxed text-[#5C534E]">
                  {PROFILE.heroSummary}
                </p>

                {/* Internship Availability Statement directly below Professional Introduction */}
                <p className="mt-5 max-w-xl border-t border-[#E2DBD0] pt-5 font-serif text-lg leading-relaxed text-[#6B1D2F] sm:text-xl">
                  {PROFILE.availabilityStatement}
                </p>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartVoiceFromHero}
                  className="inline-flex min-h-[48px] items-center gap-3 bg-[#6B1D2F] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#FAF7F2] transition-colors hover:bg-[#521422] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Speak with AI Assistant</span>
                </button>
                <a
                  href={CV_PDF_PATH}
                  download="Zeynep_Aytekin_CV.pdf"
                  className="inline-flex min-h-[48px] items-center gap-2.5 border border-[#1A1615] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#1A1615] transition-colors hover:bg-[#1A1615] hover:text-[#FAF7F2] whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download PDF CV</span>
                </a>
              </div>
            </div>

            {/* Prominent Voice Assistant Studio */}
            <div className="lg:col-span-6">
              <VoiceAssistant ref={voiceRef} />
            </div>
          </div>
        </section>

        {/* Work Experience */}
        <section
          id="experience"
          className="border-t border-[#E2DBD0] mx-auto max-w-[1200px] px-6 py-16 lg:px-10 lg:py-24"
        >
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#6B1D2F]">
            01. Curriculum Vitae
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium text-[#1A1615] sm:text-4xl">
            Work Experience
          </h2>

          <div className="mt-10 divide-y divide-[#E2DBD0] border-y border-[#E2DBD0]">
            {WORK_EXPERIENCE.map((item) => (
              <article
                key={item.id}
                className="grid grid-cols-1 gap-6 py-10 lg:grid-cols-12 lg:gap-10"
              >
                <div className="lg:col-span-4">
                  <h3 className="font-serif text-2xl font-medium text-[#1A1615]">
                    {item.organization}
                  </h3>
                  <p className="mt-1 font-serif text-lg italic text-[#6B1D2F]">
                    {item.role}
                  </p>
                  <p className="mt-2 text-sm text-[#5C534E] tabular-nums">
                    {item.period}
                  </p>
                </div>
                <div className="lg:col-span-8">
                  <ul className="space-y-3 text-sm leading-relaxed text-[#1A1615] sm:text-base">
                    {item.highlights.map((point) => (
                      <li key={point} className="flex gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-[#6B1D2F]"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>

          {/* Additional Experience */}
          <div className="mt-16">
            <h2 className="font-serif text-3xl font-medium text-[#1A1615] sm:text-4xl">
              Additional Experience
            </h2>
            <div className="mt-8 divide-y divide-[#E2DBD0] border-y border-[#E2DBD0]">
              {ADDITIONAL_EXPERIENCE.map((item) => (
                <article
                  key={item.id}
                  className="grid grid-cols-1 gap-6 py-10 lg:grid-cols-12 lg:gap-10"
                >
                  <div className="lg:col-span-4">
                    <h3 className="font-serif text-2xl font-medium text-[#1A1615]">
                      {item.organization}
                    </h3>
                    <p className="mt-1 font-serif text-lg italic text-[#6B1D2F]">
                      {item.role}
                    </p>
                    <p className="mt-2 text-sm text-[#5C534E] tabular-nums">
                      {item.period}
                    </p>
                  </div>
                  <div className="lg:col-span-8">
                    <ul className="space-y-3 text-sm leading-relaxed text-[#1A1615] sm:text-base">
                      {item.highlights.map((point) => (
                        <li key={point} className="flex gap-3">
                          <span
                            aria-hidden="true"
                            className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-[#6B1D2F]"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Education */}
        <section
          id="education"
          className="border-t border-[#E2DBD0] bg-[#F2ECE2]/45"
        >
          <div className="mx-auto max-w-[1200px] px-6 py-16 lg:px-10 lg:py-24">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#6B1D2F]">
              02. Academic Background
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium text-[#1A1615] sm:text-4xl">
              Education
            </h2>

            <div className="mt-10 divide-y divide-[#E2DBD0] border-y border-[#E2DBD0]">
              {EDUCATION.map((edu) => (
                <div
                  key={edu.id}
                  className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12 lg:items-baseline lg:gap-10"
                >
                  <p className="text-sm text-[#5C534E] tabular-nums lg:col-span-4">
                    {edu.period}
                  </p>
                  <div className="lg:col-span-8">
                    <h3 className="font-serif text-2xl font-medium text-[#1A1615]">
                      {edu.title}
                    </h3>
                    {(edu.institution || edu.note) && (
                      <p className="mt-1 text-sm text-[#5C534E] sm:text-base">
                        {edu.institution}
                        {edu.note && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-medium text-[#6B1D2F]">
                              {edu.note}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Skills, Software & Tools, Languages */}
        <section
          id="skills"
          className="border-t border-[#E2DBD0] mx-auto max-w-[1200px] px-6 py-16 lg:px-10 lg:py-24"
        >
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#6B1D2F]">
            03. Key Skills &amp; Languages
          </p>

          <div className="mt-6 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Skills */}
            <div className="lg:col-span-4">
              <h2 className="border-b border-[#E2DBD0] pb-4 font-serif text-3xl font-medium text-[#1A1615]">
                Skills
              </h2>
              <ul className="mt-4 divide-y divide-[#E2DBD0]">
                {KEY_SKILLS.map((skill) => (
                  <li
                    key={skill}
                    className="py-3 font-serif text-xl text-[#1A1615]"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>

            {/* Software & Tools */}
            <div className="lg:col-span-4">
              <h2 className="border-b border-[#E2DBD0] pb-4 font-serif text-3xl font-medium text-[#1A1615]">
                Software &amp; Tools
              </h2>
              <ul className="mt-4 divide-y divide-[#E2DBD0]">
                {SOFTWARE_TOOLS.map((tool) => (
                  <li
                    key={tool}
                    className="py-3.5 text-sm font-medium text-[#1A1615] sm:text-base"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </div>

            {/* Languages */}
            <div id="languages" className="lg:col-span-4">
              <h2 className="border-b border-[#E2DBD0] pb-4 font-serif text-3xl font-medium text-[#1A1615]">
                Languages
              </h2>
              <dl className="mt-4 divide-y divide-[#E2DBD0]">
                {LANGUAGES.map((entry) => (
                  <div key={entry.language} className="py-4">
                    <dt className="font-serif text-2xl font-medium text-[#1A1615]">
                      {entry.language}
                    </dt>
                    <dd className="mt-1 text-sm text-[#5C534E]">
                      {entry.level}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Professional Contact & Downloadable PDF CV */}
        <section
          id="contact"
          className="border-t border-[#E2DBD0] bg-[#F2ECE2]/45"
        >
          <div className="mx-auto max-w-[1200px] px-6 py-16 lg:px-10 lg:py-24">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#6B1D2F]">
                  04. Direct Correspondence
                </p>
                <h2 className="mt-3 font-serif text-3xl font-medium text-[#1A1615] sm:text-4xl">
                  Contact
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#5C534E] sm:text-base">
                  {PROFILE.availabilityStatement}
                </p>

                <dl className="mt-8 divide-y divide-[#E2DBD0] border-y border-[#E2DBD0]">
                  <div className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-3">
                      <MapPin
                        className="h-4 w-4 text-[#6B1D2F] shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-[#5C534E]">
                          Location
                        </dt>
                        <dd className="text-sm font-medium text-[#1A1615]">
                          {PROFILE.location}
                        </dd>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Mail
                        className="h-4 w-4 text-[#6B1D2F] shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-[#5C534E]">
                          Email
                        </dt>
                        <dd className="truncate text-sm font-medium text-[#1A1615]">
                          <a
                            href={`mailto:${PROFILE.email}`}
                            className="hover:text-[#6B1D2F]"
                          >
                            {PROFILE.email}
                          </a>
                        </dd>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyContact(PROFILE.email, 'email')
                      }
                      aria-label="Copy email address"
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#E2DBD0] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#5C534E] transition-colors hover:border-[#1A1615] hover:text-[#1A1615] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedField === 'email' ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Phone
                        className="h-4 w-4 text-[#6B1D2F] shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.14em] text-[#5C534E]">
                          Telephone
                        </dt>
                        <dd className="text-sm font-medium text-[#1A1615] tabular-nums">
                          <a
                            href={`tel:${PROFILE.phone.replace(/\s+/g, '')}`}
                            className="hover:text-[#6B1D2F]"
                          >
                            {PROFILE.phone}
                          </a>
                        </dd>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyContact(PROFILE.phone, 'phone')
                      }
                      aria-label="Copy phone number"
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#E2DBD0] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#5C534E] transition-colors hover:border-[#1A1615] hover:text-[#1A1615] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedField === 'phone' ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </dl>

                <div className="mt-7">
                  <a
                    href={CV_PDF_PATH}
                    download="Zeynep_Aytekin_CV.pdf"
                    className="inline-flex min-h-[48px] items-center gap-2.5 bg-[#6B1D2F] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#FAF7F2] transition-colors hover:bg-[#521422] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Download PDF CV</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7 lg:self-center">
                <ShareQrCard />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2DBD0] bg-[#FAF7F2]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-[#5C534E] sm:flex-row sm:items-center lg:px-10">
          <p className="font-serif text-base text-[#1A1615]">
            {PROFILE.name} — {PROFILE.location}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#voice-assistant"
              className="transition-colors hover:text-[#6B1D2F]"
            >
              Voice Assistant
            </a>
            <a
              href={CV_PDF_PATH}
              download="Zeynep_Aytekin_CV.pdf"
              className="transition-colors hover:text-[#6B1D2F]"
            >
              PDF CV
            </a>
            <a
              href={`mailto:${PROFILE.email}`}
              className="transition-colors hover:text-[#6B1D2F]"
            >
              {PROFILE.email}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
