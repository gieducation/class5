import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useSpeechState} from '../hooks/useSpeechState';
import {
  getSpeechSnapshot,
  isAppMuted,
  playChime,
  speakText,
  stopSpeech,
} from '../lib/audio';
import {BRAND} from '../lib/brand';
import type {SubjectId} from '../types/curriculum';

export type BooksGuidePage = 'shelf' | SubjectId | 'lesson';

const GUIDE_LINES: Record<BooksGuidePage, {lang: 'te-IN' | 'en-IN'; suri: string; subbu: string}> = {
  shelf: {
    lang: 'te-IN',
    suri: 'ఇవి మన 5వ తరగతి పాఠ్య పుస్తకాలు! తెలుగు, English, Maths, EVS లో నీకు ఇష్టమైన పుస్తకాన్ని ఎంచుకుని తెరవండి.',
    subbu: 'ప్రతి పాఠంలో నీలం “చదవండి” మరియు ఆకుపచ్చ “ఆడండి ⭐” బటన్లు ఉంటాయి. 🔍 తో ఏ పాఠాన్నైనా త్వరగా వెతకవచ్చు!',
  },
  telugu: {
    lang: 'te-IN',
    suri: 'ఇది మన 5వ తరగతి తెలుగు లోగిలి! కథలు, గేయాల కోసం నీలం “చదవండి”, ఆటల కోసం ఆకుపచ్చ “ఆడండి ⭐” నొక్కండి.',
    subbu: 'స్పీకర్ నొక్కి పంక్తి మెరుస్తూ చదువుతుండగా వినండి! వేగం బటన్‌తో 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం మార్చుకోవచ్చు.',
  },
  english: {
    lang: 'en-IN',
    suri: 'Welcome to Class 5 English! Tap Blue “Read” for stories and poems, or Green “Play ⭐” for fun games.',
    subbu: 'Tap the speaker to hear and follow each glowing line, and tap the speed chip for 🐢 Slow / ▶ Normal / 🐇 Fast!',
  },
  maths: {
    lang: 'te-IN',
    suri: 'ఇది మన 5వ తరగతి గణిత ప్రపంచం! నీలం “చదవండి” తో లెక్కలు చదివి, ఆకుపచ్చ “ఆడండి ⭐” తో ప్రాక్టీస్ చేయి.',
    subbu: 'స్పీకర్ నొక్కి మెరుస్తున్న వరుసను చూస్తూ వినండి! పక్కనున్న వేగం బటన్‌తో 🐢 / ▶ / 🐇 మార్చుకోవచ్చు.',
  },
  evs: {
    lang: 'te-IN',
    suri: 'ఇది మన పరిసరాల విజ్ఞానం ప్రపంచం! ప్రకృతి, ఆరోగ్యం గురించి నీలం “చదవండి” మరియు ఆకుపచ్చ “ఆడండి ⭐” తో నేర్చుకో.',
    subbu: 'వాయిస్ బార్‌లో 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం ఎంచుకో. పై Sem బటన్‌లో పోస్టర్లు కూడా ఉన్నాయి!',
  },
  lesson: {
    lang: 'te-IN',
    suri: 'చదవడానికి చిన్న స్పీకర్ బటన్ నొక్కండి! 🐢 నెమ్మది, ▶ సాధారణం, 🐇 వేగం మార్చుకుని స్పష్టంగా వినండి.',
    subbu: 'స్పీకర్ నొక్కితే పంక్తులు మెరుస్తూ చదువుతుంది! అయ్యాక “ఆడండి ⭐” లో ఆటలు ఆడి బంగారు నక్షత్రాలు గెలుచుకో.',
  },
};

type Point = {x: number; y: number};
const SIZE = 52;
const clamp = (p: Point): Point => ({
  x: Math.max(6, Math.min(window.innerWidth - SIZE - 6, p.x)),
  y: Math.max(58, Math.min(window.innerHeight - SIZE - 58, p.y)),
});
const initialPos = (): Point =>
  clamp({
    x: window.innerWidth - SIZE - 12,
    y: window.innerHeight - SIZE - 62,
  });

const emitGlobalToast = (msg: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
  }
};

interface BooksSuriGuideProps {
  page: BooksGuidePage;
  onToast?: (msg: string) => void;
}

export const BooksSuriGuide: React.FC<BooksSuriGuideProps> = ({page, onToast}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Point>(initialPos);
  const moved = useRef(false);
  const drag = useRef<{start: Point; origin: Point; didMove: boolean} | null>(null);
  const suppressClick = useRef(false);

  const speech = useSpeechState();
  const sourceId = `books-suri-guide-${page}`;
  const isActive = speech.sourceId === sourceId && speech.status !== 'idle';
  const tip = GUIDE_LINES[page];
  const notify = onToast ?? emitGlobalToast;

  useEffect(() => {
    setOpen(false);
    if (!moved.current) setPos(initialPos());
    return () => {
      if (getSpeechSnapshot().sourceId === sourceId) {
        stopSpeech();
      }
    };
  }, [page, sourceId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        if (getSpeechSnapshot().sourceId === sourceId) stopSpeech();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, sourceId]);

  useEffect(() => {
    const onResize = () => setPos((p) => (moved.current ? clamp(p) : initialPos()));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleClose = () => {
    if (getSpeechSnapshot().sourceId === sourceId) stopSpeech();
    setOpen(false);
  };

  const handleSpeak = () => {
    if (isActive) {
      stopSpeech();
      return;
    }
    if (isAppMuted()) {
      notify(tip.lang === 'en-IN' ? '🔇 Turn on the speaker button first!' : '🔇 ముందుగా పైనున్న స్పీకర్ ఆన్ చేయండి!');
      emitGlobalToast('🔇 స్పీకర్ ఆన్ చేయండి');
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('dmb-sound-muted'));
      return;
    }
    speakText(`${tip.suri}\n\n${tip.subbu}`, tip.lang, notify, {
      sourceId,
      toggle: true,
    });
  };

  return (
    <>
      <button
        type="button"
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
                x: p.x + SIZE / 2 < window.innerWidth / 2 ? 8 : window.innerWidth - SIZE - 8,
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
        aria-label="సూరి సుబ్బు సహాయం — నొక్కండి లేదా జరపండి"
        title="సూరి సుబ్బు సహాయం (జరపవచ్చు)"
        className="fixed z-40 cursor-grab overflow-hidden rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] shadow-[0_4px_14px_rgba(25,76,48,0.32)] hover:scale-105 active:scale-95 active:cursor-grabbing transition-transform"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-[1px]"
          onClick={handleClose}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="సూరి సుబ్బు సహాయం"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-[380px] overflow-y-auto rounded-[28px] border-2 border-[#d9b363] bg-gradient-to-b from-[#fff7df] to-white p-4 text-[#17302b] shadow-2xl animate-pop-in space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#1b7a45]">సూరి · సుబ్బు సహాయం</h2>
              <button
                type="button"
                autoFocus
                onClick={handleClose}
                aria-label="మూసివేయి"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#2b5240] hover:bg-[#e6f4ea] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <img
                  src={BRAND.suriImg}
                  alt="సూరి"
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-full border-2 border-[#7ac796] bg-white object-cover"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#1b7a45]">సూరి</p>
                  <p className="mt-0.5 text-sm font-semibold leading-relaxed">{tip.suri}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#f0d89a] bg-[#fffaf0] p-3">
                <img
                  src={BRAND.subbuImg}
                  alt="సుబ్బు"
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-full border-2 border-[#e6b422] bg-white object-cover"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#8a5b00]">సుబ్బు</p>
                  <p className="mt-0.5 text-sm font-semibold leading-relaxed">{tip.subbu}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSpeak}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
              >
                {isActive ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-4 w-4" />}
                <span>{isActive ? 'ఆపండి' : 'వినండి'}</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border-2 border-[#d9b363] bg-white px-4 py-2.5 text-sm font-extrabold text-[#795719] hover:bg-[#fff6dc] transition cursor-pointer"
              >
                మూసివేయి
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};
