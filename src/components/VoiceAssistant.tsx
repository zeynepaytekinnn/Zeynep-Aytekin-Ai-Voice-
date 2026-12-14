import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {GoogleGenAI, LiveServerMessage, Session} from '@google/genai';
import {
  AudioLines,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
} from 'lucide-react';
import {VOICE_UI_COPY} from '../data/cvData';
import {
  base64Pcm24ToAudioBuffer,
  downsampleBuffer,
  float32ToPcm16Base64,
} from '../utils/audioPcm';

export type VoiceStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'muted'
  | 'ended';

export interface TranscriptEntry {
  id: string;
  speaker: 'visitor' | 'assistant';
  text: string;
}

export interface VoiceAssistantHandle {
  startSession: () => void;
}

interface VoiceTokenResponse {
  token: string;
  model: string;
  apiVersion: string;
  error?: string;
}

export const VoiceAssistant = forwardRef<VoiceAssistantHandle>(
  function VoiceAssistant(_props, ref) {
    const [status, setStatus] = useState<VoiceStatus>('idle');
    const [isMuted, setIsMuted] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
    const [textInput, setTextInput] = useState('');
    const [isSendingText, setIsSendingText] = useState(false);

    const sessionRef = useRef<Session | null>(null);
    const isClosingRef = useRef(false);
    const inputCtxRef = useRef<AudioContext | null>(null);
    const outputCtxRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const isMutedRef = useRef(false);
    const nextStartTimeRef = useRef(0);
    const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const speakingResetTimerRef = useRef<number | null>(null);
    const transcriptEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      transcriptEndRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, [transcript]);

    const clearPlaybackQueue = useCallback(() => {
      for (const src of activeSourcesRef.current) {
        try {
          src.stop();
        } catch {
          // Ignore already stopped sources
        }
      }
      activeSourcesRef.current.clear();
      nextStartTimeRef.current = 0;
      if (speakingResetTimerRef.current !== null) {
        window.clearTimeout(speakingResetTimerRef.current);
        speakingResetTimerRef.current = null;
      }
    }, []);

    const teardownAudioAndSession = useCallback(() => {
      clearPlaybackQueue();

      if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
        processorRef.current = null;
      }
      if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (inputCtxRef.current) {
        inputCtxRef.current.close().catch(() => {});
        inputCtxRef.current = null;
      }
      if (outputCtxRef.current) {
        outputCtxRef.current.close().catch(() => {});
        outputCtxRef.current = null;
      }
      if (sessionRef.current) {
        isClosingRef.current = true;
        try {
          sessionRef.current.close();
        } catch {
          // Ignore already-closed session
        }
        sessionRef.current = null;
      }
    }, [clearPlaybackQueue]);

    useEffect(() => {
      return () => {
        teardownAudioAndSession();
      };
    }, [teardownAudioAndSession]);

    const appendTranscript = useCallback(
      (speaker: 'visitor' | 'assistant', chunk: string) => {
        const cleaned = chunk.trim();
        if (!cleaned) return;
        setTranscript((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.speaker === speaker) {
            const separator =
              last.text.endsWith(' ') || cleaned.startsWith(' ') ? '' : ' ';
            return [
              ...prev.slice(0, -1),
              {...last, text: `${last.text}${separator}${cleaned}`},
            ];
          }
          return [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              speaker,
              text: cleaned,
            },
          ];
        });
      },
      [],
    );

    const scheduleOutputAudio = useCallback((base64Audio: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx) return;

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      const audioBuffer = base64Pcm24ToAudioBuffer(ctx, base64Audio);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      const startAt = Math.max(now, nextStartTimeRef.current);
      source.start(startAt);
      nextStartTimeRef.current = startAt + audioBuffer.duration;
      activeSourcesRef.current.add(source);

      setStatus('speaking');

      if (speakingResetTimerRef.current !== null) {
        window.clearTimeout(speakingResetTimerRef.current);
      }

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          speakingResetTimerRef.current = window.setTimeout(() => {
            setStatus((current) => {
              if (current === 'ended' || current === 'idle') return current;
              return isMutedRef.current ? 'muted' : 'listening';
            });
          }, 180);
        }
      };
    }, []);

    const startSession = useCallback(async () => {
      if (
        status === 'connecting' ||
        status === 'listening' ||
        status === 'speaking' ||
        status === 'muted'
      ) {
        return;
      }

      setErrorMessage(null);
      setIsMuted(false);
      isMutedRef.current = false;
      isClosingRef.current = false;
      setStatus('connecting');

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            'Microphone capture is not supported in this browser. You can still ask a question below.',
          );
        }

        // Create and unlock AudioContexts synchronously inside the tap gesture for iPhone Safari
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext: typeof AudioContext})
            .webkitAudioContext;

        const createSafeContext = (preferredRate: number): AudioContext => {
          try {
            return new AudioContextCtor({sampleRate: preferredRate});
          } catch {
            return new AudioContextCtor();
          }
        };

        const inputCtx = createSafeContext(16000);
        const outputCtx = createSafeContext(24000);
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;

        void inputCtx.resume().catch(() => {});
        void outputCtx.resume().catch(() => {});

        // Play a 1-sample silent buffer on outputCtx to unlock iOS Safari audio playback
        try {
          const silentBuffer = outputCtx.createBuffer(1, 1, outputCtx.sampleRate);
          const silentSource = outputCtx.createBufferSource();
          silentSource.buffer = silentBuffer;
          silentSource.connect(outputCtx.destination);
          silentSource.start(0);
        } catch {
          // Ignore if not required
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        if (inputCtx.state === 'suspended') {
          await inputCtx.resume();
        }
        if (outputCtx.state === 'suspended') {
          await outputCtx.resume();
        }

        // Fetch server-issued ephemeral token (works on Vercel serverless & Node)
        const tokenRes = await fetch('/api/voice-token', {
          method: 'POST',
        });
        const tokenData = (await tokenRes.json()) as VoiceTokenResponse;
        if (!tokenRes.ok || !tokenData.token) {
          throw new Error(
            tokenData.error ||
              'Unable to obtain voice session credentials. Please try again.',
          );
        }

        const clientAi = new GoogleGenAI({
          apiKey: tokenData.token,
          apiVersion: tokenData.apiVersion || 'v1alpha',
        });

        const session = await clientAi.live.connect({
          model: tokenData.model || 'gemini-4-live',
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                appendTranscript('visitor', content.inputTranscription.text);
              }
              if (content?.outputTranscription?.text) {
                appendTranscript('assistant', content.outputTranscription.text);
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  scheduleOutputAudio(part.inlineData.data);
                }
              }
              if (content?.interrupted) {
                clearPlaybackQueue();
                setStatus(isMutedRef.current ? 'muted' : 'listening');
              }
            },
            onerror: () => {
              if (!isClosingRef.current) {
                setErrorMessage(
                  'Unable to connect to the voice service. Please try again or type your question below.',
                );
                teardownAudioAndSession();
                setStatus('idle');
              }
            },
            onclose: () => {
              if (!isClosingRef.current) {
                teardownAudioAndSession();
                setStatus('ended');
              }
            },
          },
        });

        sessionRef.current = session;
        setStatus(isMutedRef.current ? 'muted' : 'listening');

        const sourceNode = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        const silentSink = inputCtx.createGain();
        silentSink.gain.value = 0;
        sourceNodeRef.current = sourceNode;
        processorRef.current = processor;

        processor.onaudioprocess = (audioEvent) => {
          if (isMutedRef.current || !sessionRef.current) {
            return;
          }
          const rawChannel = audioEvent.inputBuffer.getChannelData(0);
          const pcm16k = downsampleBuffer(
            rawChannel,
            inputCtx.sampleRate,
            16000,
          );
          const base64 = float32ToPcm16Base64(pcm16k);
          try {
            sessionRef.current.sendRealtimeInput({
              audio: {data: base64, mimeType: 'audio/pcm;rate=16000'},
            });
          } catch {
            // Ignore send errors if session just closed
          }
        };

        sourceNode.connect(processor);
        processor.connect(silentSink);
        silentSink.connect(inputCtx.destination);

        // Speak the required opening greeting immediately upon session start
        session.sendRealtimeInput({
          text: 'The visitor has just started a new voice conversation. Speak this exact opening sentence aloud now and nothing else: "Hello, I’m Zeynep Aytekin’s personal AI assistant. What would you like to know about her?"',
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to connect to the voice service. You can type a question below instead.';
        setErrorMessage(message);
        teardownAudioAndSession();
        setStatus('idle');
      }
    }, [
      appendTranscript,
      clearPlaybackQueue,
      scheduleOutputAudio,
      status,
      teardownAudioAndSession,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        startSession: () => {
          void startSession();
        },
      }),
      [startSession],
    );

    const toggleMute = () => {
      if (
        status !== 'listening' &&
        status !== 'speaking' &&
        status !== 'muted'
      ) {
        return;
      }
      const nextMuted = !isMuted;
      setIsMuted(nextMuted);
      isMutedRef.current = nextMuted;
      if (streamRef.current) {
        streamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !nextMuted;
        });
      }
      if (nextMuted) {
        setStatus('muted');
      } else {
        setStatus(
          activeSourcesRef.current.size > 0 ? 'speaking' : 'listening',
        );
      }
    };

    const endConversation = () => {
      teardownAudioAndSession();
      setIsMuted(false);
      isMutedRef.current = false;
      setStatus('ended');
    };

    const askQuestion = async (rawQuestion: string) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed || isSendingText) return;

      setErrorMessage(null);
      setTextInput('');

      if (sessionRef.current) {
        appendTranscript('visitor', trimmed);
        try {
          sessionRef.current.sendRealtimeInput({text: trimmed});
          return;
        } catch {
          // Fall through to HTTP text endpoint if live session closed
        }
      }

      setIsSendingText(true);
      appendTranscript('visitor', trimmed);
      try {
        const res = await fetch('/api/ask', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({question: trimmed}),
        });
        const data = (await res.json()) as {answer?: string; error?: string};
        if (!res.ok) {
          throw new Error(data.error || 'Could not reach the assistant.');
        }
        if (data.answer) {
          appendTranscript('assistant', data.answer);
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to send your question right now.',
        );
      } finally {
        setIsSendingText(false);
      }
    };

    const isSessionActive =
      status === 'connecting' ||
      status === 'listening' ||
      status === 'speaking' ||
      status === 'muted';

    const statusMeta: Record<
      VoiceStatus,
      {label: string; icon: typeof Mic; toneClass: string}
    > = {
      idle: {
        label: VOICE_UI_COPY.statusIdle,
        icon: Mic,
        toneClass: 'text-[#5C534E]',
      },
      connecting: {
        label: VOICE_UI_COPY.statusConnecting,
        icon: Loader2,
        toneClass: 'text-[#6B1D2F]',
      },
      listening: {
        label: VOICE_UI_COPY.statusListening,
        icon: AudioLines,
        toneClass: 'text-[#6B1D2F]',
      },
      speaking: {
        label: VOICE_UI_COPY.statusSpeaking,
        icon: Volume2,
        toneClass: 'text-[#6B1D2F]',
      },
      muted: {
        label: VOICE_UI_COPY.statusMuted,
        icon: MicOff,
        toneClass: 'text-[#5C534E]',
      },
      ended: {
        label: VOICE_UI_COPY.statusEnded,
        icon: PhoneOff,
        toneClass: 'text-[#5C534E]',
      },
    };

    const CurrentStatusIcon = statusMeta[status].icon;

    return (
      <div
        id="voice-assistant"
        aria-labelledby="voice-assistant-heading"
        className="flex h-full flex-col justify-between border border-[#E2DBD0] bg-[#F2ECE2]/70 p-6 sm:p-8"
      >
        {/* Top Stage: Title & Large Circular Microphone */}
        <div>
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#6B1D2F]">
            {VOICE_UI_COPY.eyebrow}
          </p>
          <h2
            id="voice-assistant-heading"
            className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1A1615]"
          >
            {VOICE_UI_COPY.heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5C534E]">
            {VOICE_UI_COPY.subtitle}
          </p>

          {/* Prominent Circular Microphone Centerpiece */}
          <div className="mt-6 flex flex-col items-center border border-[#E2DBD0] bg-[#FAF7F2] px-6 py-7 text-center">
            <div className="relative flex items-center justify-center">
              {status === 'listening' && (
                <span
                  aria-hidden="true"
                  className="voice-ripple pointer-events-none absolute inset-0 rounded-full border border-[#6B1D2F]"
                />
              )}
              {status === 'speaking' && (
                <>
                  <span
                    aria-hidden="true"
                    className="voice-ripple-speaking pointer-events-none absolute inset-0 rounded-full border border-[#6B1D2F]"
                  />
                  <span
                    aria-hidden="true"
                    className="voice-ripple-speaking-delay pointer-events-none absolute inset-0 rounded-full border border-[#6B1D2F]/60"
                  />
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!isSessionActive) {
                    void startSession();
                  } else {
                    toggleMute();
                  }
                }}
                aria-label={
                  !isSessionActive
                    ? VOICE_UI_COPY.startBtn
                    : isMuted
                      ? VOICE_UI_COPY.unmuteBtn
                      : VOICE_UI_COPY.muteBtn
                }
                className={`relative flex h-24 w-24 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  status === 'muted'
                    ? 'bg-[#5C534E] text-[#FAF7F2] hover:bg-[#1A1615]'
                    : 'bg-[#6B1D2F] text-[#FAF7F2] hover:bg-[#521422]'
                }`}
              >
                {status === 'connecting' ? (
                  <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                ) : status === 'muted' ? (
                  <MicOff className="h-8 w-8" aria-hidden="true" />
                ) : status === 'speaking' ? (
                  <Volume2 className="h-8 w-8" aria-hidden="true" />
                ) : (
                  <Mic className="h-8 w-8" aria-hidden="true" />
                )}
              </button>
            </div>

            <div
              className={`mt-4 inline-flex items-center gap-2 text-sm font-medium ${statusMeta[status].toneClass}`}
              role="status"
              aria-live="polite"
            >
              <CurrentStatusIcon
                className={`h-4 w-4 shrink-0 ${
                  status === 'connecting' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>{statusMeta[status].label}</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {!isSessionActive ? (
                <button
                  type="button"
                  onClick={() => void startSession()}
                  className="min-h-[42px] bg-[#6B1D2F] px-5 py-2 text-xs font-medium tracking-[0.14em] uppercase text-[#FAF7F2] transition-colors hover:bg-[#521422] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {VOICE_UI_COPY.startBtn}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="inline-flex min-h-[42px] items-center gap-2 border border-[#1A1615] px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase text-[#1A1615] transition-colors hover:bg-[#1A1615] hover:text-[#FAF7F2] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isMuted ? (
                      <>
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{VOICE_UI_COPY.unmuteBtn}</span>
                      </>
                    ) : (
                      <>
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{VOICE_UI_COPY.muteBtn}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={endConversation}
                    className="inline-flex min-h-[42px] items-center gap-2 border border-[#6B1D2F] px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase text-[#6B1D2F] transition-colors hover:bg-[#6B1D2F] hover:text-[#FAF7F2] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{VOICE_UI_COPY.endBtn}</span>
                  </button>
                </>
              )}
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="mt-4 border-t border-[#E2DBD0] pt-3 text-xs text-[#6B1D2F]"
              >
                {errorMessage}
              </p>
            )}
          </div>
        </div>

        {/* Live Transcript & Suggested Prompts */}
        <div className="mt-5 flex flex-1 flex-col justify-between border border-[#E2DBD0] bg-[#FAF7F2] p-5">
          <div className="h-32 overflow-y-auto pr-1 space-y-3">
            {transcript.length === 0 ? (
              <p className="font-serif text-base italic leading-relaxed text-[#5C534E]">
                {VOICE_UI_COPY.openingGreeting}
              </p>
            ) : (
              transcript.map((entry) => (
                <div key={entry.id} className="space-y-0.5">
                  <p
                    className={`text-[11px] font-medium tracking-[0.14em] uppercase ${
                      entry.speaker === 'assistant'
                        ? 'text-[#6B1D2F]'
                        : 'text-[#5C534E]'
                    }`}
                  >
                    {entry.speaker === 'assistant'
                      ? VOICE_UI_COPY.assistantLabel
                      : VOICE_UI_COPY.visitorLabel}
                  </p>
                  <p className="text-sm leading-relaxed text-[#1A1615]">
                    {entry.text}
                  </p>
                </div>
              ))
            )}
            {isSendingText && (
              <p className="text-xs italic text-[#5C534E]">
                {VOICE_UI_COPY.statusConnecting}
              </p>
            )}
            <div ref={transcriptEndRef} />
          </div>

          <div className="mt-4 border-t border-[#E2DBD0] pt-3">
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#5C534E]">
              {VOICE_UI_COPY.promptTitle}
            </p>
            <div className="mt-2 divide-y divide-[#E2DBD0]">
              {VOICE_UI_COPY.prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void askQuestion(prompt)}
                  className="flex w-full items-center justify-between gap-3 py-2 text-left text-xs text-[#1A1615] transition-colors hover:text-[#6B1D2F] cursor-pointer"
                >
                  <span>{prompt}</span>
                  <span className="text-[11px] tracking-wider uppercase text-[#6B1D2F] shrink-0">
                    {VOICE_UI_COPY.sendLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askQuestion(textInput);
            }}
            className="mt-3 flex items-center gap-2 border-t border-[#E2DBD0] pt-3"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={VOICE_UI_COPY.textPlaceholder}
              aria-label={VOICE_UI_COPY.textPlaceholder}
              className="min-h-[40px] flex-1 border border-[#E2DBD0] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#1A1615] placeholder:text-[#5C534E]/70"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || isSendingText}
              aria-label={VOICE_UI_COPY.sendLabel}
              className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#1A1615] px-3.5 py-1.5 text-xs font-medium tracking-wider uppercase text-[#FAF7F2] transition-colors hover:bg-[#6B1D2F] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{VOICE_UI_COPY.sendLabel}</span>
            </button>
          </form>
        </div>
      </div>
    );
  },
);
