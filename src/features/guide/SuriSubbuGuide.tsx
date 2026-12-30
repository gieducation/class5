import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useSpeechState} from '../../hooks/useSpeechState';
import {
  cycleSpeechRate,
  getSpeechSnapshot,
  isAppMuted,
  playChime,
  speakText,
  stopSpeech,
  type SpeechRate,
} from '../../lib/audio';
import {BRAND} from '../../lib/brand';

type GuidePage =
  | 'home'
  | 'books'
  | 'telugu'
  | 'english'
  | 'maths'
  | 'evs'
  | 'lesson'
  | 'front-matter'
  | 'misconceptions'
  | 'desageethalu'
  | 'profile';
type Lines = [string, string];

const guidance: Record<GuidePage, Lines> = {
  home: [
    'నమస్తే! మన డిజిటల్ మన బడి 5వ తరగతికి స్వాగతం! మంచి మాటలు, గొప్ప వ్యక్తుల జీవితాలు, దేశ భక్తి గీతాలు ఇక్కడ తెలుసుకుందాం.',
    'ముందుగా నా గురించి విభాగంలో నీ ఐడీని సృష్టించుకుని, నీ ఫొటోను జోడించు. పాఠ్య పుస్తకాలలో తెలుగు, English, Maths, EVS ఎంచుకో. చదువుదాం… నేర్చుకుందాం… ఎదుగుదాం!',
  ],
  books: [
    'ఇవి మన 5వ తరగతి పాఠ్యపుస్తకాలు! తెలుగు, English, Maths, EVS ఇక్కడ ఉన్నాయి.',
    'నీలం “చదవండి”, ఆకుపచ్చ “ఆడండి ⭐” బటన్లతో సులభంగా మొదలుపెట్టు!',
  ],
  telugu: [
    'ఇది మన 5వ తరగతి తెలుగు లోగిలి! ఇక్కడ తెలుగు పాఠాలు, వర్క్‌బుక్ ఉన్నాయి.',
    'ఒక పాఠాన్ని ఎంచుకుని చిన్న స్పీకర్ నొక్కు. 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం తో మెరుస్తున్న పంక్తిని వింటూ నేర్చుకో!',
  ],
  english: [
    'Welcome to Class 5 English! Tap Blue “Read” for stories and poems, or Green “Play ⭐” for fun games.',
    'Tap the compact speaker to follow each highlighted line, and use 🐢 Slow / ▶ Normal / 🐇 Fast anytime!',
  ],
  maths: [
    'ఇది మన 5వ తరగతి గణిత ప్రపంచం! ఇక్కడ సంఖ్యలు, లెక్కలు ఆడుతూ నేర్చుకుందాం.',
    'చిన్న స్పీకర్ నొక్కి మెరుస్తున్న వరుసను చూస్తూ వినండి! 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం తో సులభంగా అర్థం చేసుకో.',
  ],
  evs: [
    'ఇది మన పరిసరాల విజ్ఞానం (EVS) ప్రపంచం! ప్రకృతి, కుటుంబం, ఆరోగ్యం గురించి తెలుసుకుందాం.',
    'పాఠ్యపుస్తకంలో చిన్న స్పీకర్ నొక్కి 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం తో విని, వర్క్‌బుక్ ఆటలు ఆడు!',
  ],
  lesson: [
    'ఇప్పుడు మన పాఠం నేర్చుకుందాం! చిన్న స్పీకర్ నొక్కి 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం తో మెరుస్తున్న పంక్తిని వినండి.',
    'పాఠం చదివాక “ఆడండి ⭐” లో అభ్యాసం పూర్తి చేసి బంగారు నక్షత్రాలు గెలుచుకో!',
  ],
  'front-matter': [
    'ఇక్కడ పుస్తకంలోని ప్రత్యేక విభాగాలు ఉన్నాయి.',
    'విభాగాన్ని ఎంచుకొని చిన్న స్పీకర్ బటన్ నొక్కి వింటూ చదువు. వెనక్కి వెళ్లాలంటే పై బటన్ నొక్కు.',
  ],
  misconceptions: [
    'ఇక్కడ మనం సాధారణంగా చేసే పొరపాట్లను తెలుసుకుందాం.',
    'చిత్రాన్ని జాగ్రత్తగా చూసి చిన్న స్పీకర్ నొక్కి సరైన విషయాన్ని నేర్చుకో.',
  ],
  desageethalu: [
    'మన దేశ భక్తి గీతాల ప్రపంచానికి స్వాగతం! గీతాల ద్వారా మన దేశ గొప్పతనాన్ని తెలుసుకుందాం.',
    'నీకు నచ్చిన గీతాన్ని ఎంచుకుని, స్పీకర్ బటన్ నొక్కి విను. గీతంలోని భావాన్ని కూడా తెలుసుకుందాం!',
  ],
  profile: [
    'ఇది నీ గురించి విభాగం! ముందుగా నీ ఐడీని సృష్టించుకుని, నీ ఫొటోను జోడించు.',
    'నీ నక్షత్రాలు, పాఠాల ప్రగతి చూడు. చాలా బాగా నేర్చుకుంటున్నావు!',
  ],
};

const SPEED_CHIPS: Record<SpeechRate, {label: string; cls: string}> = {
  0.5: {
    label: '🐢 నెమ్మది',
    cls: 'border-[#9ec8eb] bg-[#edf6ff] text-[#184f80]',
  },
  1: {
    label: '▶ సాధారణం',
    cls: 'border-[#d9b363] bg-[#fff9e6] text-[#5c3e00]',
  },
  1.5: {
    label: '🐇 వేగం',
    cls: 'border-[#b9dfc6] bg-[#eefaf2] text-[#145a32]',
  },
};

type Point = {x: number; y: number};
const SIZE = 52;
const clamp = (p: Point): Point => ({
  x: Math.max(6, Math.min(window.innerWidth - SIZE - 6, p.x)),
  y: Math.max(58, Math.min(window.innerHeight - SIZE - 58, p.y)),
});
const initial = (): Point => {
  const rect = document.getElementById('suri-signature-strip')?.getBoundingClientRect();
  return clamp({
    x: window.innerWidth - SIZE - 8,
    y: rect ? rect.top + (rect.height - SIZE) / 2 : window.innerHeight - SIZE - 62,
  });
};
const emitToast = (msg: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
  }
};
const GUIDE_SOURCE_ID = 'suri-subbu-guide';

export function SuriSubbuGuide({page, onHide}: {page: GuidePage; onHide: () => void}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Point>(initial);
  const moved = useRef(false);
  const drag = useRef<{start: Point; origin: Point; didMove: boolean} | null>(null);
  const suppressClick = useRef(false);
  const speech = useSpeechState();
  const active = speech.sourceId === GUIDE_SOURCE_ID && speech.status !== 'idle';
  const lines = guidance[page];
  const speedChip = SPEED_CHIPS[speech.rate] ?? SPEED_CHIPS[1];

  useEffect(() => {
    setOpen(false);
    if (!moved.current) setPos(initial());
    return () => {
      if (getSpeechSnapshot()?.sourceId === GUIDE_SOURCE_ID) stopSpeech();
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        if (getSpeechSnapshot()?.sourceId === GUIDE_SOURCE_ID) stopSpeech();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  useEffect(() => {
    const resize = () => setPos((p) => (moved.current ? clamp(p) : initial()));
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const close = () => {
    if (getSpeechSnapshot()?.sourceId === GUIDE_SOURCE_ID) stopSpeech();
    setOpen(false);
  };

  const handleSpeak = () => {
    if (active) {
      stopSpeech();
      return;
    }
    if (isAppMuted()) {
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('dmb-sound-muted'));
      emitToast('🔇 శబ్దం ఆఫ్‌లో ఉంది. పైన ఉన్న స్పీకర్ ఆన్ చేయండి.');
      return;
    }
    speakText(lines.join('\n\n'), page === 'english' ? 'en-IN' : 'te-IN', emitToast, {
      sourceId: GUIDE_SOURCE_ID,
      toggle: true,
    });
  };

  const handleSpeedCycle = () => {
    const next = cycleSpeechRate();
    playChime('tap');
    emitToast(SPEED_CHIPS[next].label);
  };

  return (
    <>
      <button
        type="button"
        aria-label="సూరి సుబ్బు సహాయం — నొక్కండి లేదా జరపండి"
        title="సూరి సుబ్బు సహాయం — నొక్కండి లేదా జరపండి"
        style={{left: pos.x, top: pos.y, width: SIZE, height: SIZE, touchAction: 'none'}}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          suppressClick.current = false;
          drag.current = {start: {x: e.clientX, y: e.clientY}, origin: pos, didMove: false};
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          const dx = e.clientX - d.start.x;
          const dy = e.clientY - d.start.y;
          if (!d.didMove && Math.hypot(dx, dy) < 6) return;
          d.didMove = true;
          moved.current = true;
          setPos(clamp({x: d.origin.x + dx, y: d.origin.y + dy}));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          if (d.didMove) {
            suppressClick.current = true;
            setPos((p) =>
              clamp({
                ...p,
                x: p.x + SIZE / 2 < window.innerWidth / 2 ? 6 : window.innerWidth - SIZE - 6,
              }),
            );
          }
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
          suppressClick.current = true;
        }}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          playChime('tap');
          setOpen(true);
        }}
        className="fixed z-40 cursor-grab overflow-hidden rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] shadow-[0_4px_14px_rgba(25,76,48,0.3)] active:cursor-grabbing"
      >
        <img
          src={BRAND.suriSubbuImg}
          alt="సూరి మరియు సుబ్బు"
          draggable={false}
          referrerPolicy="no-referrer"
          className="pointer-events-none h-full w-full object-cover"
        />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"
          onClick={close}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="సూరి సుబ్బు సహాయం"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-[360px] overflow-y-auto rounded-[28px] border-2 border-[#d9b363] bg-gradient-to-b from-[#fff7df] to-white p-4 text-[#17302b] shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#1b7a45]">సూరి · సుబ్బు సహాయం</h2>
              <button
                type="button"
                autoFocus
                aria-label="మూసివేయి"
                onClick={close}
                className="rounded-full bg-white p-2 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <img
              src={BRAND.suriSubbuImg}
              alt="సూరి మరియు సుబ్బు"
              referrerPolicy="no-referrer"
              className="mx-auto my-2 h-24 w-32 object-contain"
            />

            <div className="space-y-2">
              {lines.map((line, i) => (
                <div key={i} className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                  <p className="text-xs font-extrabold text-[#1b7a45]">
                    {i === 0 ? 'సూరి' : 'సుబ్బు'}
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed">{line}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                close();
                onHide();
              }}
              className="mt-3 w-full rounded-xl border border-[#d9b363] bg-white px-3 py-2 text-sm font-bold text-[#795719] cursor-pointer"
            >
              సహాయ చిహ్నాన్ని దాచు
            </button>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleSpeedCycle}
                aria-label={`వేగం ${speedChip.label} — మార్చడానికి నొక్కండి`}
                title={`వేగం: ${speedChip.label}`}
                className={`inline-flex shrink-0 items-center justify-center rounded-2xl border-2 px-3 py-3 text-xs font-extrabold whitespace-nowrap active:scale-95 transition cursor-pointer ${speedChip.cls}`}
              >
                {speedChip.label}
              </button>
              <button
                type="button"
                onClick={handleSpeak}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-3 font-bold text-white cursor-pointer"
              >
                {active ? <Square size={18} className="fill-current" /> : <Volume2 size={20} />}
                <span>{active ? 'ఆపండి' : 'విని తెలుసుకోండి'}</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
