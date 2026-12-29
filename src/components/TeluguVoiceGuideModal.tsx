import {CheckCircle2, RefreshCw, Volume2, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {refreshVoicesAndCheck, speakText, stopSpeech} from '../lib/audio';

interface TeluguVoiceGuideModalProps {
  open: boolean;
  onClose: () => void;
  onResolved?: (bestTeLabel: string) => void;
  onToast?: (msg: string) => void;
}

const SETUP_STEPS = [
  {
    num: 1,
    title: 'ఫోన్ సెట్టింగ్స్ తెరవండి',
    detail: 'Settings → Accessibility / System → Text-to-speech output',
  },
  {
    num: 2,
    title: 'Google వాయిస్ ఎంచుకోండి',
    detail: 'Preferred engine → Speech Services by Google',
  },
  {
    num: 3,
    title: 'తెలుగు డౌన్‌లోడ్ చేయండి',
    detail: '⚙️ Settings → Install voice data → తెలుగు (India)',
  },
];

export const TeluguVoiceGuideModal: React.FC<TeluguVoiceGuideModalProps> = ({
  open,
  onClose,
  onResolved,
  onToast,
}) => {
  const [status, setStatus] = useState<'idle' | 'ready' | 'missing' | 'unsupported'>('idle');
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (!open) return;
    setStatus('idle');
    setLabel('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeech();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCheckAndTest = () => {
    const summary = refreshVoicesAndCheck();
    if (!summary.supported) {
      setStatus('unsupported');
      setLabel('');
      return;
    }

    if (summary.teCount > 0) {
      setStatus('ready');
      setLabel(summary.bestTeLabel);
      speakText(
        'నమస్తే పిల్లలు! తెలుగు వాయిస్ ఇప్పుడు చక్కగా పనిచేస్తోంది.',
        'te-IN',
        onToast,
        {sourceId: 'voice-setup-test-te', toggle: false},
      );
      onResolved?.(summary.bestTeLabel);
      return;
    }

    setStatus('missing');
    setLabel('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17302b]/45 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="te-voice-guide-title"
      onClick={() => {
        stopSpeech();
        onClose();
      }}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[88dvh] overflow-y-auto rounded-[28px] border-2 border-[#f0c766] bg-white p-5 text-[#17302b] shadow-2xl space-y-4 animate-pop-in"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="te-voice-guide-title"
              className="flex items-center gap-2 text-lg font-extrabold leading-snug text-[#17302b]"
            >
              <Volume2 className="h-5 w-5 shrink-0 text-[#1b7a45]" />
              <span>తెలుగు వాయిస్ సెటప్</span>
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#4a6658]">
              ఒక్కసారి ఇన్‌స్టాల్ చేస్తే ఆఫ్‌లైన్‌లో కూడా పనిచేస్తుంది
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="మూసివేయి"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef5f0] text-[#2b5240] hover:bg-[#d8ece0] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="rounded-2xl border border-[#f0c766]/70 bg-[#fffaf0] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#6b4700]">
          భద్రతా కారణాల వల్ల బ్రౌజర్లు ఫోన్‌లోకి వాయిస్ ప్యాక్‌లను స్వయంచాలకంగా డౌన్‌లోడ్ చేయలేవు. ఈ 3 చిన్న స్టెప్పులతో ఒక్కసారి ఆన్ చేసుకోండి:
        </p>

        <ol className="space-y-2.5">
          {SETUP_STEPS.map((step) => (
            <li
              key={step.num}
              className="flex items-start gap-3 rounded-2xl border border-[#d6e8dc] bg-[#f6fbf7] p-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1b7a45] text-xs font-extrabold text-white tabular-nums">
                {step.num}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#17302b]">{step.title}</p>
                <p className="mt-0.5 text-xs font-semibold text-[#3f5d4e] break-words">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {status === 'ready' && (
          <div className="flex items-start gap-2 rounded-2xl border border-[#9fd3b3] bg-[#e6f7ec] px-3.5 py-2.5 text-xs font-bold text-[#145a32]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              తెలుగు వాయిస్ సిద్ధంగా ఉంది!{label ? ` (${label})` : ''}
            </span>
          </div>
        )}

        {status === 'missing' && (
          <div className="rounded-2xl border border-[#f0c766] bg-[#fff8dc] px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#6b4700]">
            ఇంకా తెలుగు వాయిస్ కనిపించలేదు. డౌన్‌లోడ్ పూర్తయ్యాక Chrome ను మూసివేసి మళ్ళీ తెరిచి చెక్ చేయండి.
          </div>
        )}

        {status === 'unsupported' && (
          <div className="rounded-2xl border border-[#f0c766] bg-[#fff8dc] px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#6b4700]">
            ఈ బ్రౌజర్‌లో ఆడియో వాయిస్ సదుపాయం లేదు. దయచేసి Google Chrome లో తెరవండి.
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleCheckAndTest}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] hover:bg-[#156337] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 shrink-0" />
            <span>మళ్ళీ చెక్ చేసి టెస్ట్ చెయ్యి</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            className="flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-[#cde3d5] bg-white px-4 py-2.5 text-sm font-extrabold text-[#2b5240] hover:bg-[#f4fbf6] transition cursor-pointer"
          >
            {status === 'ready' ? 'పూర్తయింది' : 'సరే, తర్వాత చేస్తాను'}
          </button>
        </div>
      </section>
    </div>
  );
};
