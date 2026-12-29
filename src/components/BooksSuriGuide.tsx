import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useSpeechState} from '../hooks/useSpeechState';
import {playChime, speakText, stopSpeech} from '../lib/audio';
import {BRAND} from '../lib/brand';
import type {SubjectId} from '../types/curriculum';

export type BooksGuidePage = 'shelf' | SubjectId | 'lesson';

const GUIDE_LINES: Record<BooksGuidePage, {lang: 'te-IN' | 'en-IN'; suri: string; subbu: string}> = {
  shelf: {
    lang: 'te-IN',
    suri: 'ఇవి మన 5వ తరగతి పాఠ్య పుస్తకాలు! తెలుగు, English, Maths, EVS లో నీకు ఇష్టమైన పుస్తకాన్ని ఎంచుకో.',
    subbu: 'పైనున్న 🔍 బటన్ నొక్కి ఏ పాఠాన్నైనా తక్షణమే వెతికి Text Book లేదా Work Book నేరుగా తెరవవచ్చు!',
  },
  telugu: {
    lang: 'te-IN',
    suri: 'ఇది మన 5వ తరగతి తెలుగు లోగిలి! ప్రతి పాఠానికి Text Book మరియు Work Book బటన్లు ఉన్నాయి.',
    subbu: 'పైనున్న Sem బటన్ నొక్కి ముఖచిత్రం, విషయసూచిక, గీతాలు, అపోహల పోస్టర్లు కూడా చూడవచ్చు!',
  },
  english: {
    lang: 'en-IN',
    suri: 'Welcome to Class 5 English! Tap Text Book to read and listen, or Work Book to play and practice.',
    subbu: 'Tap the Sem button at the top for Contents, Mind Map, Duties & RTE, Anthem, and Posters!',
  },
  maths: {
    lang: 'te-IN',
    suri: 'ఇది మన 5వ తరగతి గణిత ప్రపంచం! పై మీడియం స్విచ్‌తో తెలుగు లేదా English లో నేర్చుకో.',
    subbu: 'Text Book లో లెక్కలు చదివి, Work Book లో ఆడుతూ అభ్యాసాలు పూర్తి చేయి!',
  },
  evs: {
    lang: 'te-IN',
    suri: 'ఇది మన పరిసరాల విజ్ఞానం (EVS) ప్రపంచం! ప్రకృతి, కుటుంబం, ఆరోగ్యం గురించి తెలుసుకుందాం.',
    subbu: 'మీకు కావాల్సిన భాషలో చదువుకుని, Text Book మరియు Work Book లో నక్షత్రాలు గెలుచుకో!',
  },
  lesson: {
    lang: 'te-IN',
    suri: 'ఇప్పుడు మన పాఠం నేర్చుకుందాం! Text Book లో చదివి, వింటూ సులభంగా అర్థం చేసుకో.',
    subbu: 'Work Book ట్యాబ్ నొక్కి ఆటలు, క్విజ్‌లు ఆడి బంగారు నక్షత్రాలు సంపాదించు!',
  },
};

interface BooksSuriGuideProps {
  page: BooksGuidePage;
  onToast?: (msg: string) => void;
}

export const BooksSuriGuide: React.FC<BooksSuriGuideProps> = ({page, onToast}) => {
  const [open, setOpen] = useState(false);
  const speech = useSpeechState();
  const sourceId = `books-suri-guide-${page}`;
  const isActive = speech.sourceId === sourceId && speech.status !== 'idle';
  const tip = GUIDE_LINES[page];

  useEffect(() => {
    setOpen(false);
    return () => {
      stopSpeech();
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        stopSpeech();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleClose = () => {
    if (isActive) stopSpeech();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          playChime('tap');
          setOpen(true);
        }}
        aria-label="సూరి సుబ్బు సహాయం"
        title="సూరి సుబ్బు సహాయం"
        className="fixed right-3 bottom-[calc(env(safe-area-inset-bottom)+58px)] z-40 h-[52px] w-[52px] overflow-hidden rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] shadow-[0_4px_14px_rgba(25,76,48,0.32)] hover:scale-105 active:scale-95 transition cursor-pointer"
      >
        <img
          src={BRAND.suriSubbuImg}
          alt="సూరి మరియు సుబ్బు"
          draggable={false}
          className="h-full w-full object-cover"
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
            className="max-h-[85dvh] w-full max-w-[360px] overflow-y-auto rounded-[28px] border-2 border-[#d9b363] bg-gradient-to-b from-[#fff7df] to-white p-4 text-[#17302b] shadow-2xl animate-pop-in"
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

            <img
              src={BRAND.suriSubbuImg}
              alt="సూరి మరియు సుబ్బు"
              className="mx-auto my-2 h-24 w-32 object-contain"
            />

            <div className="space-y-2">
              <div className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <p className="text-xs font-extrabold text-[#1b7a45]">సూరి</p>
                <p className="mt-1 text-sm font-semibold leading-relaxed">{tip.suri}</p>
              </div>
              <div className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <p className="text-xs font-extrabold text-[#1b7a45]">సుబ్బు</p>
                <p className="mt-1 text-sm font-semibold leading-relaxed">{tip.subbu}</p>
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  isActive
                    ? stopSpeech()
                    : speakText(`${tip.suri}\n\n${tip.subbu}`, tip.lang, onToast, {
                        sourceId,
                        toggle: true,
                      })
                }
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#11522e] active:translate-y-0.5 transition cursor-pointer"
              >
                {isActive ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-4 w-4" />}
                <span>{isActive ? 'ఆపండి' : 'వినండి'}</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-[#d9b363] bg-white px-4 py-2.5 text-sm font-extrabold text-[#795719] hover:bg-[#fff6dc] transition cursor-pointer"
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
