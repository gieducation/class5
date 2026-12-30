let audioCtx: AudioContext | null = null;
let voiceWarned = false;
const MUTE_KEY = 'dmb_global_muted_v1';
let muted = false;
try { muted = typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === 'true'; } catch {}
export function isAppMuted(): boolean { return muted; }
export function setAppMuted(value: boolean): void {
  muted = value;
  try { window.localStorage.setItem(MUTE_KEY, String(value)); } catch {}
  if (value) {
    stopSpeech();
    if (audioCtx && audioCtx.state === 'running') void audioCtx.suspend().catch(() => {});
  }
}


export type SpeechStatus = 'idle' | 'playing' | 'paused';

export const SPEECH_RATES = [0.5, 1, 1.5] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

// Calm, kid-friendly TTS speeds matching the AP TaRL reference app (0.55 slow, 0.8 normal, 1.1 fast).
// MP3 patriotic songs keep exact 0.5x / 1x / 1.5x with preservesPitch enabled.
const TTS_RATE_MAP: Record<SpeechRate, number> = {
  0.5: 0.55,
  1: 0.8,
  1.5: 1.1,
};

const VOICE_PREFS_KEY = 'dmb_voice_prefs_v1';
type VoicePrefs = {te?: string; en?: string};

function loadVoicePrefs(): VoicePrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOICE_PREFS_KEY);
    return raw ? (JSON.parse(raw) as VoicePrefs) : {};
  } catch {
    return {};
  }
}

let voicePrefs: VoicePrefs = loadVoicePrefs();

export function getPreferredVoiceURI(lang: 'te-IN' | 'en-IN'): string {
  return (lang.startsWith('te') ? voicePrefs.te : voicePrefs.en) ?? '';
}

export function setPreferredVoiceURI(lang: 'te-IN' | 'en-IN', uri: string): void {
  const key = lang.startsWith('te') ? 'te' : 'en';
  voicePrefs = {...voicePrefs, [key]: uri || undefined};
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(voicePrefs));
    }
  } catch {
    // Ignore storage errors
  }
}

export interface VoiceCheckSummary {
  supported: boolean;
  total: number;
  teCount: number;
  enCount: number;
  bestTeLabel: string;
  bestEnLabel: string;
}

const voiceListeners = new Set<() => void>();

function notifyVoicesChanged(): void {
  voiceListeners.forEach((cb) => cb());
}

export function subscribeVoices(listener: () => void): () => void {
  voiceListeners.add(listener);
  return () => {
    voiceListeners.delete(listener);
  };
}

export function getAvailableVoices(lang: 'te-IN' | 'en-IN'): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const prefix = lang.startsWith('te') ? 'te' : 'en';
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(prefix))
    .map((voice) => ({voice, score: scoreVoice(voice, lang)}))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Number(b.voice.localService) - Number(a.voice.localService);
    })
    .map((entry) => entry.voice);
}

export function refreshVoicesAndCheck(): VoiceCheckSummary {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      total: 0,
      teCount: 0,
      enCount: 0,
      bestTeLabel: '',
      bestEnLabel: '',
    };
  }
  const all = window.speechSynthesis.getVoices();
  const teVoices = getAvailableVoices('te-IN');
  const enVoices = getAvailableVoices('en-IN');
  if (teVoices.length > 0) {
    voiceWarned = false;
  }
  notifyVoicesChanged();
  return {
    supported: true,
    total: all.length,
    teCount: teVoices.length,
    enCount: enVoices.length,
    bestTeLabel: teVoices[0] ? `${teVoices[0].name} (${teVoices[0].lang})` : '',
    bestEnLabel: enVoices[0] ? `${enVoices[0].name} (${enVoices[0].lang})` : '',
  };
}

export function getTtsRateFor(rate: SpeechRate): number {
  return TTS_RATE_MAP[rate] ?? 0.8;
}

// Calm breath gap between consecutive sentence/verse chunks so poems & lessons sound natural.
const CHUNK_GAP_MS = 240;

function normalizeSpeechText(text: string, lang: 'te-IN' | 'en-IN'): string {
  const isTe = lang.startsWith('te');
  const isMathDateQuestion =
    /leap|birthday|born|passed away|lived|years?|లీపు|పుట్టినరోజు|జీవితకాలం/i.test(text);

  let cleaned = text
    // Strip decorative emojis & pictographs so TTS never reads emoji names.
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    // Strip poetic section markers and dandas.
    .replace(/॥[^॥]*॥/g, '. ')
    .replace(/[।॥]/g, '. ')
    // Strip parenthesized page references (TB/WB/Page/Pages/p./pp./పేజీ/పేజీలు/పే.).
    .replace(
      /\(\s*(?:(?:TB|WB)\s*)?(?:pages?|pp?\.?|పేజీలు|పేజీ|పే\.?)\s*\d[\d\s–—,-]*(?:(?:[·,;]|and)\s*(?:(?:TB|WB)\s*)?(?:pages?|pp?\.?|పేజీలు|పేజీ|పే\.?)?\s*\d[\d\s–—,-]*)*\s*\)/gi,
      ''
    )
    // Strip parenthesized bare TB/WB ranges like (TB 2–39 · WB 2–18).
    .replace(
      /\(\s*(?:TB|WB)\s+\d[\d\s–—,-]*(?:·\s*(?:TB|WB)\s+\d[\d\s–—,-]*)?\s*\)/gi,
      ''
    )
    // Strip bare page refs like "WB p. 85", "TB 186–207 · WB 68–85", "pp. 98–99".
    .replace(
      /(?:^|[\s·—–-])(?:TB|WB)\s*(?:pages?|pp?\.?|పేజీలు|పేజీ|పే\.?)?\s*\d+(?:\s*[–—-]\s*\d+)?/gi,
      ' '
    )
    .replace(/\b(?:pages?|pp\.)\s*\d+(?:\s*[–—-]\s*\d+)?/gi, '')
    .replace(/(?:పేజీలు|పేజీ)\s*\d+(?:\s*[–—-]\s*\d+)?/g, '')
    // Strip AP SCERT outcome codes & Roman sub-part tags like (CG1), (LO2), (II).
    .replace(/\(\s*(?:CG|LO)\s*\d+[a-z]?\s*\)/gi, '')
    .replace(
      /\(\s*(?:I|II|III|IV|V|VI|VII|VIII|IX|X)(?:\s*&\s*(?:I|II|III|IV|V|VI|VII|VIII|IX|X))?\s*\)/g,
      ''
    )
    // Strip worksheet / check point / exercise code prefixes while keeping the topic title.
    .replace(
      /^\s*(?:Worksheet\s+\d+(?:\.\d+)?|సాధనపత్రం\s*\d+|Check\s*Point\s*[–—-]\s*\d+)\s*(?:[·:—–-]\s*)?/i,
      ''
    )
    .replace(/^\s*Ex-\d+\s*Q\d+\s*[:.)-]?\s*/i, '')
    .replace(/^\s*Q\s*\d+\s*[:.)]\s*/i, '')
    .replace(/\bActivity\s+\d+\s*[:·—–-]\s*/gi, '')
    .replace(/\s*&\s*Activity\s+\d+/gi, '');

  // Strip parenthesized lifespan dates (e.g. poet/author bios) while keeping Maths leap-year question dates.
  if (!isMathDateQuestion) {
    cleaned = cleaned
      .replace(/\(\s*\d{1,2}[-/]\d{1,2}[-/]\d{4}\s*[–—-]\s*\d{1,2}[-/]\d{1,2}[-/]\d{4}\s*\)/g, '')
      .replace(
        /\(\s*\d{1,2}\s+[A-Za-z]+\s+\d{4}\s*[–—-]\s*\d{1,2}\s+[A-Za-z]+\s+\d{4}\s*\)/g,
        ''
      )
      .replace(/\(\s*\d{4}\s*[–—-]\s*\d{4}\s*\)/g, '');
  }

  // Fill-in-the-blanks: read aloud clearly as "blank" / "ఖాళీ"; ellipses become a calm pause.
  cleaned = cleaned
    .replace(/_{2,}/g, isTe ? ' ఖాళీ ' : ' blank ')
    .replace(/…|\.{3,}/g, ', ');

  // Clean arrows, bullets, pipes, slashes, and spaced title dashes into natural pauses.
  cleaned = cleaned
    .replace(/\s*[/|·•→←↔⇒]\s*/g, ', ')
    .replace(/\s+[–—]\s+/g, ', ')
    .replace(/\s+&\s+/g, isTe ? ' మరియు ' : ' and ');

  // Verbalize math symbols cleanly (true minus sign U+2212 only so Telugu titles aren't read as "minus").
  if (isTe) {
    cleaned = cleaned
      .replace(/\+/g, ' ప్లస్ ')
      .replace(/−/g, ' మైనస్ ')
      .replace(/×/g, ' ఇంటూ ')
      .replace(/÷/g, ' భాగించు ')
      .replace(/=/g, ' సమానం ');
  } else {
    cleaned = cleaned
      .replace(/\+/g, ' plus ')
      .replace(/−/g, ' minus ')
      .replace(/×/g, ' times ')
      .replace(/÷/g, ' divided by ')
      .replace(/=/g, ' equals ');
  }

  return cleaned
    .replace(/\(\s*\)|\[\s*\]/g, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*([,;:])+/g, '$1')
    .replace(/,\s*\./g, '.')
    .replace(/^\s*[,;:.·—–-]+\s*/, '')
    .replace(/\s*[·—–-]+\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SpeechSnapshot {
  status: SpeechStatus;
  sourceId: string | null;
  text: string;
  lang: 'te-IN' | 'en-IN';
  chunkIndex: number;
  chunkCount: number;
  /** Exact 0-based index into options.items for the chunk currently being spoken (or -1 when unused). */
  itemIndex: number;
  rate: SpeechRate;
}

export interface SpeakOptions {
  /** Stable identifier so a specific button/card can toggle Play → Stop cleanly. */
  sourceId?: string;
  /** If true (default false), tapping the same active source stops playback instead of restarting. */
  toggle?: boolean;
  /** If false, skip speaking when another voice clip is already playing or paused. */
  interrupt?: boolean;
  /** Optional local MP3 URL; falls back cleanly to speech synthesis if missing or unplayable. */
  audioSrc?: string;
  /** Optional ordered items (rows, lines, words) so itemIndex stays 100% synced even if items split into multiple chunks or are empty. */
  items?: string[];
}

const RATE_STORAGE_KEY = 'dmb_speech_rate_v1';

function loadSavedRate(): SpeechRate {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(RATE_STORAGE_KEY);
    const num = Number(raw);
    if (SPEECH_RATES.includes(num as SpeechRate)) {
      return num as SpeechRate;
    }
  } catch {
    // Ignore storage errors
  }
  return 1;
}

let currentRate: SpeechRate = loadSavedRate();

const IDLE_SNAPSHOT: SpeechSnapshot = {
  status: 'idle',
  sourceId: null,
  text: '',
  lang: 'te-IN',
  chunkIndex: 0,
  chunkCount: 0,
  itemIndex: -1,
  rate: currentRate,
};

let snapshot: SpeechSnapshot = IDLE_SNAPSHOT;
const listeners = new Set<() => void>();

// Internal playback queue & generation guard so cancel() callbacks never leak into the next session.
let sessionId = 0;
let chunks: string[] = [];
let chunkToItem: number[] = [];
let currentChunk = 0;
let currentLang: 'te-IN' | 'en-IN' = 'te-IN';
let currentText = '';
let currentSourceId: string | null = null;
let activeFallback: ((message: string) => void) | undefined;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioSrc: string | null = null;
let pauseKeepAliveTimer: number | null = null;
let listenersAttached = false;

function disposeActiveAudio(): void {
  if (!activeAudio) return;
  const el = activeAudio;
  activeAudio = null;
  activeAudioSrc = null;
  try {
    el.onended = null;
    el.onerror = null;
    el.pause();
    el.currentTime = 0;
    el.removeAttribute('src');
    el.load();
  } catch {
    // Ignore media teardown quirks
  }
}

function emit(): void {
  listeners.forEach((cb) => cb());
}

function setSnapshot(next: SpeechSnapshot): void {
  snapshot = next;
  emit();
}

export function getSpeechSnapshot(): SpeechSnapshot {
  return snapshot;
}

export function getSpeechRate(): SpeechRate {
  return currentRate;
}

export function setSpeechRate(rate: SpeechRate): void {
  if (!SPEECH_RATES.includes(rate)) return;
  currentRate = rate;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(rate));
    }
  } catch {
    // Ignore storage errors
  }

  if (activeAudio) {
    try {
      activeAudio.playbackRate = currentRate;
    } catch {
      // Ignore
    }
    setSnapshot({
      ...snapshot,
      rate: currentRate,
    });
    return;
  }

  if (snapshot.status === 'playing' && chunks.length > 0) {
    // Smoothly restart the current sentence chunk at the new speed without losing place.
    sessionId += 1;
    const activeSession = sessionId;
    clearPauseTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    speakChunkAt(currentChunk, activeSession);
    return;
  }

  setSnapshot({
    ...snapshot,
    rate: currentRate,
  });
}

export function cycleSpeechRate(): SpeechRate {
  const idx = SPEECH_RATES.indexOf(currentRate);
  const next = SPEECH_RATES[(idx + 1) % SPEECH_RATES.length];
  setSpeechRate(next);
  return next;
}

export function subscribeSpeech(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isSpeechActiveFor(
  state: SpeechSnapshot,
  sourceId: string,
  text: string,
  lang: 'te-IN' | 'en-IN'
): boolean {
  if (state.status === 'idle') return false;
  if (state.sourceId && sourceId) {
    return state.sourceId === sourceId;
  }
  return state.text === text && state.lang === lang;
}

function clearPauseTimer(): void {
  if (pauseKeepAliveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pauseKeepAliveTimer);
    pauseKeepAliveTimer = null;
  }
}

function scoreVoice(voice: SpeechSynthesisVoice, lang: 'te-IN' | 'en-IN'): number {
  const vLang = voice.lang.toLowerCase();
  const targetLang = lang.toLowerCase();
  const targetPrefix = lang.startsWith('te') ? 'te' : 'en';
  const vName = voice.name.toLowerCase();

  let score = 0;
  // Strong preference for Indian Telugu (te-IN) and Indian English (en-IN) — matching Andhra classroom accents.
  if (vLang === targetLang || (targetPrefix === 'te' && /^te[-_]in/.test(vLang)) || (targetPrefix === 'en' && /^en[-_]in/.test(vLang))) {
    score += 100;
  } else if (targetPrefix === 'en' && (vLang === 'en-gb' || vLang === 'en-us')) {
    score += 45;
  } else if (vLang.startsWith(targetPrefix)) {
    score += 40;
  } else {
    return -1;
  }

  // Prefer Google's natural Indian/Telugu voices when available on Android Chrome & desktop.
  if (vName.includes('google')) {
    score += 30;
  } else if (vName.includes('natural') || vName.includes('neural') || vName.includes('enhanced')) {
    score += 20;
  }
  return score;
}

function getBestVoice(lang: 'te-IN' | 'en-IN'): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const preferredUri = getPreferredVoiceURI(lang);
  if (preferredUri) {
    const manual = window.speechSynthesis.getVoices().find((v) => v.voiceURI === preferredUri);
    if (manual) return manual;
  }
  return getAvailableVoices(lang)[0];
}

export function getBestVoiceLabel(lang: 'te-IN' | 'en-IN'): string {
  const best = getBestVoice(lang);
  return best ? `${best.name} (${best.lang})` : '';
}

function applyPreservesPitch(el: HTMLAudioElement): void {
  const media = el as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  try {
    if ('preservesPitch' in media) media.preservesPitch = true;
    if ('mozPreservesPitch' in media) media.mozPreservesPitch = true;
    if ('webkitPreservesPitch' in media) media.webkitPreservesPitch = true;
  } catch {
    // Ignore browser quirks
  }
}

function attachGlobalLifecycleListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  if ('speechSynthesis' in window) {
    // Pre-warm voices on Android Chrome so the first tap finds Telugu voices reliably.
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      const teVoices = getAvailableVoices('te-IN');
      if (teVoices.length > 0) {
        voiceWarned = false;
      }
      notifyVoicesChanged();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (snapshot.status !== 'idle') {
        stopSpeech();
      }
    } else {
      refreshVoicesAndCheck();
    }
  });
  window.addEventListener('focus', () => {
    refreshVoicesAndCheck();
  });
  window.addEventListener('pagehide', () => stopSpeech());
  window.addEventListener('beforeunload', () => stopSpeech());
}

/**
 * Splits longer passages into short sentence chunks so Android Chrome never drops
 * long utterances after ~15s and Pause / Resume / Replay respond cleanly.
 */
function splitIntoChunks(rawText: string): string[] {
  const normalized = rawText.replace(/[^\S\r\n]+/g, ' ').trim();
  if (!normalized) return [];

  const parts = normalized
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const part of parts) {
    if (part.length <= 150) {
      result.push(part);
      continue;
    }
    // Further split very long sentences on commas/semicolons so each utterance stays responsive.
    const subParts = part.split(/(?<=[,;:])\s+/);
    let buffer = '';
    for (const sub of subParts) {
      if (buffer && buffer.length + sub.length + 1 > 150) {
        result.push(buffer.trim());
        buffer = sub;
      } else {
        buffer = buffer ? `${buffer} ${sub}` : sub;
      }
    }
    if (buffer.trim()) result.push(buffer.trim());
  }

  return result.length > 0 ? result : [normalized];
}

function speakChunkAt(index: number, activeSession: number): void {
  if (activeSession !== sessionId) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    stopSpeech();
    return;
  }

  if (index >= chunks.length) {
    // Finished reading cleanly.
    clearPauseTimer();
    chunks = [];
    chunkToItem = [];
    currentChunk = 0;
    setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    return;
  }

  const spoken = normalizeSpeechText(chunks[index], currentLang);
  if (!spoken) {
    speakChunkAt(index + 1, activeSession);
    return;
  }

  const synth = window.speechSynthesis;
  const match = getBestVoice(currentLang);
  currentChunk = index;
  const activeItemIdx = index < chunkToItem.length ? chunkToItem[index] : index;

  setSnapshot({
    status: 'playing',
    sourceId: currentSourceId,
    text: currentText,
    lang: currentLang,
    chunkIndex: index,
    chunkCount: chunks.length,
    itemIndex: activeItemIdx,
    rate: currentRate,
  });

  try {
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = match ? match.lang : currentLang;
    if (match) utter.voice = match;
    utter.rate = getTtsRateFor(currentRate);
    // Natural default pitch (1.0), matching the kid-friendly reference app.
    utter.pitch = 1;

    utter.onend = () => {
      if (activeSession !== sessionId) return;
      if (snapshot.status === 'paused') return;
      if (index + 1 < chunks.length) {
        clearPauseTimer();
        pauseKeepAliveTimer = window.setTimeout(() => {
          pauseKeepAliveTimer = null;
          speakChunkAt(index + 1, activeSession);
        }, CHUNK_GAP_MS);
      } else {
        speakChunkAt(index + 1, activeSession);
      }
    };

    utter.onerror = (event) => {
      if (activeSession !== sessionId) return;
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      // Skip a problematic chunk gracefully or end if last.
      if (index + 1 < chunks.length) {
        clearPauseTimer();
        pauseKeepAliveTimer = window.setTimeout(() => {
          pauseKeepAliveTimer = null;
          speakChunkAt(index + 1, activeSession);
        }, CHUNK_GAP_MS);
      } else {
        stopSpeech();
      }
    };

    synth.speak(utter);
  } catch {
    playChime('tap');
    stopSpeech();
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChime(type: 'tap' | 'success' | 'retry' | 'star' = 'tap'): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playNote = (
    freq: number,
    start: number,
    duration: number,
    gainVal: number,
    wave: OscillatorType
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'tap') {
    playNote(520, now, 0.08, 0.05, 'sine');
  } else if (type === 'success') {
    playNote(523.25, now, 0.14, 0.08, 'triangle');
    playNote(659.25, now + 0.08, 0.16, 0.08, 'triangle');
    playNote(783.99, now + 0.16, 0.24, 0.09, 'triangle');
  } else if (type === 'star') {
    playNote(587.33, now, 0.12, 0.08, 'triangle');
    playNote(739.99, now + 0.07, 0.14, 0.08, 'triangle');
    playNote(880, now + 0.14, 0.16, 0.08, 'triangle');
    playNote(1174.66, now + 0.22, 0.3, 0.09, 'sine');
  } else if (type === 'retry') {
    playNote(280, now, 0.14, 0.06, 'sine');
    playNote(230, now + 0.1, 0.18, 0.06, 'sine');
  }
}

export function stopSpeech(): void {
  sessionId += 1;
  clearPauseTimer();
  chunks = [];
  chunkToItem = [];
  currentChunk = 0;
  disposeActiveAudio();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser quirks
    }
  }

  if (snapshot.status !== 'idle') {
    setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
  }
}

export function pauseSpeech(): void {
  if (snapshot.status !== 'playing') return;

  if (activeAudio) {
    try {
      activeAudio.pause();
    } catch {
      // Ignore
    }
    setSnapshot({
      ...snapshot,
      status: 'paused',
      rate: currentRate,
    });
    return;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  // Bump session and cancel active utterance so Pause works identically on Android Chrome & desktop.
  // Resume will cleanly restart from currentChunk.
  sessionId += 1;
  clearPauseTimer();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
  setSnapshot({
    ...snapshot,
    status: 'paused',
    chunkIndex: currentChunk,
    itemIndex: currentChunk < chunkToItem.length ? chunkToItem[currentChunk] : currentChunk,
    rate: currentRate,
  });
}

export function resumeSpeech(): void {
  if (snapshot.status !== 'paused') return;

  if (activeAudio) {
    const el = activeAudio;
    const activeSession = sessionId;
    try {
      el.playbackRate = currentRate;
    } catch {
      // Ignore
    }
    setSnapshot({
      ...snapshot,
      status: 'playing',
      rate: currentRate,
    });
    el.play().catch(() => {
      if (activeSession !== sessionId) return;
      disposeActiveAudio();
      startSpeechSynthesis(currentText, currentLang, currentSourceId, activeFallback);
    });
    return;
  }

  if (chunks.length === 0) return;
  sessionId += 1;
  const activeSession = sessionId;
  speakChunkAt(currentChunk, activeSession);
}

export function replaySpeech(): void {
  if (!currentText || snapshot.status === 'idle') return;

  if (activeAudio && activeAudioSrc) {
    try {
      activeAudio.currentTime = 0;
      activeAudio.playbackRate = currentRate;
      activeAudio.play().catch(() => {
        disposeActiveAudio();
        startSpeechSynthesis(currentText, currentLang, currentSourceId, activeFallback);
      });
      setSnapshot({
        ...snapshot,
        status: 'playing',
        rate: currentRate,
      });
      return;
    } catch {
      disposeActiveAudio();
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  sessionId += 1;
  clearPauseTimer();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
  if (chunks.length === 0) {
    chunks = splitIntoChunks(currentText);
  }
  currentChunk = 0;
  speakChunkAt(0, sessionId);
}

function startSpeechSynthesis(
  clean: string,
  lang: 'te-IN' | 'en-IN',
  sourceId: string | null,
  onFallback?: (message: string) => void,
  items?: string[]
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    playChime('tap');
    if (onFallback) {
      onFallback('ఈ పరికరంలో వాయిస్ సదుపాయం అందుబాటులో లేదు.');
    }
    if (snapshot.status !== 'idle') {
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    }
    return;
  }

  const synth = window.speechSynthesis;
  const match = getBestVoice(lang);
  if (!match && lang.startsWith('te')) {
    playChime('tap');
    if (!voiceWarned && onFallback) {
      voiceWarned = true;
      onFallback(
        'తెలుగు వాయిస్ కోసం: ఫోన్ సెట్టింగ్స్ → Text-to-speech లో Telugu ప్యాక్ డౌన్‌లోడ్ చేయండి.'
      );
    }
    if (snapshot.status !== 'idle') {
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    }
    return;
  }

  sessionId += 1;
  const activeSession = sessionId;
  clearPauseTimer();
  try {
    synth.cancel();
  } catch {
    // Ignore
  }

  currentText = clean;
  currentLang = lang;
  currentSourceId = sourceId;
  activeFallback = onFallback;

  if (items && items.length > 0) {
    const nextChunks: string[] = [];
    const nextMap: number[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const subChunks = splitIntoChunks(items[i]);
      for (const sc of subChunks) {
        if (normalizeSpeechText(sc, lang)) {
          nextChunks.push(sc);
          nextMap.push(i);
        }
      }
    }
    chunks = nextChunks;
    chunkToItem = nextMap;
  } else {
    chunks = splitIntoChunks(clean);
    chunkToItem = chunks.map((_, idx) => idx);
  }
  currentChunk = 0;

  if (chunks.length === 0) {
    setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    return;
  }

  speakChunkAt(0, activeSession);
}

function startAudioFile(
  audioSrc: string,
  clean: string,
  lang: 'te-IN' | 'en-IN',
  sourceId: string | null,
  onFallback?: (message: string) => void
): void {
  sessionId += 1;
  const activeSession = sessionId;
  clearPauseTimer();
  disposeActiveAudio();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  currentText = clean;
  currentLang = lang;
  currentSourceId = sourceId;
  activeFallback = onFallback;
  chunks = [];
  currentChunk = 0;

  try {
    const audio = new Audio(audioSrc);
    audio.preload = 'auto';
    audio.playbackRate = currentRate;
    applyPreservesPitch(audio);
    activeAudio = audio;
    activeAudioSrc = audioSrc;

    let fellBack = false;
    const fallbackToTts = () => {
      if (fellBack || activeSession !== sessionId) return;
      fellBack = true;
      disposeActiveAudio();
      startSpeechSynthesis(clean, lang, sourceId, onFallback);
    };

    audio.onended = () => {
      if (activeSession !== sessionId) return;
      disposeActiveAudio();
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    };

    audio.onerror = () => {
      fallbackToTts();
    };

    setSnapshot({
      status: 'playing',
      sourceId,
      text: clean,
      lang,
      chunkIndex: 0,
      chunkCount: 1,
      itemIndex: 0,
      rate: currentRate,
    });

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (activeSession !== sessionId) return;
        // AbortError happens if user quickly paused/navigated away — ignore it.
        if ((err as DOMException)?.name === 'AbortError') return;
        fallbackToTts();
      });
    }
  } catch {
    disposeActiveAudio();
    startSpeechSynthesis(clean, lang, sourceId, onFallback);
  }
}

export function speakText(
  text: string,
  lang: 'te-IN' | 'en-IN' = 'te-IN',
  onFallback?: (message: string) => void,
  options?: SpeakOptions
): void {
  attachGlobalLifecycleListeners();
  if (muted) {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dmb-sound-muted'));
    return;
  }
  const clean = text.trim();
  if (!clean) return;

  const sourceId = options?.sourceId ?? null;

  // Universal audio control across every page:
  // 1st tap -> Play, 2nd tap -> Pause, 3rd tap -> Resume/Repeat (and Stop happens on page exit).
  const isSameActive =
    snapshot.status !== 'idle' && isSpeechActiveFor(snapshot, sourceId ?? '', clean, lang);

  if (options?.toggle !== false && isSameActive) {
    if (snapshot.status === 'playing') {
      pauseSpeech();
      return;
    }
    if (snapshot.status === 'paused') {
      resumeSpeech();
      return;
    }
  }

  // Allow short praise cues to skip interrupting an active reading session.
  if (options?.interrupt === false && snapshot.status !== 'idle') {
    return;
  }

  if (options?.audioSrc) {
    startAudioFile(options.audioSrc, clean, lang, sourceId, onFallback);
    return;
  }

  disposeActiveAudio();
  startSpeechSynthesis(clean, lang, sourceId, onFallback, options?.items);
}

export function splitTeluguGraphemes(word: string): string[] {
  if (!word) return [];
  const clean = word.trim();
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('te', {granularity: 'grapheme'});
    return [...seg.segment(clean)].map((part) => part.segment);
  }
  return Array.from(clean);
}

attachGlobalLifecycleListeners();
