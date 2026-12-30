import {Pause, Play, Volume2} from 'lucide-react';
import React, {useId} from 'react';
import {useMedium} from '../hooks/useMedium';
import {useSpeechState} from '../hooks/useSpeechState';
import {
  cycleSpeechRate,
  isAppMuted,
  isSpeechActiveFor,
  playChime,
  speakText,
  type SpeechRate,
} from '../lib/audio';
import {hasBi, splitBi} from '../lib/bilingual';
import type {AppLang} from '../types/curriculum';

interface KidVoiceBarProps {
  /** Single-language or bilingual (bi()) text to read aloud (fallback when items isn't provided). */
  text?: string;
  /** Ordered items (rows, lines, words) so live highlighting maps 1:1 with the spoken voice. */
  items?: string[];
  /** Default voice language when text/items are single-language. */
  lang?: AppLang;
  /** Optional stable sourceId for karaoke highlighting inside the parent card. */
  sourceId?: string;
  /** Separate sourceId for the second language button when in 'both' mode. */
  secondarySourceId?: string;
  /** Optional accessible label (Telugu). */
  labelTe?: string;
  /** Optional accessible label (English). */
  labelEn?: string;
  onToast?: (msg: string) => void;
}

const SPEED_META: Record<
  SpeechRate,
  {emoji: string; te: string; en: string; toastTe: string; toastEn: string; cls: string}
> = {
  0.5: {
    emoji: '🐢',
    te: 'నెమ్మది',
    en: 'Slow',
    toastTe: '🐢 నెమ్మది వేగం',
    toastEn: '🐢 Slow reading',
    cls: 'border-[#9ec8eb] bg-[#edf6ff] text-[#184f80] hover:bg-[#dceeff]',
  },
  1: {
    emoji: '▶',
    te: 'సాధారణం',
    en: 'Normal',
    toastTe: '▶ సాధారణ వేగం',
    toastEn: '▶ Normal reading',
    cls: 'border-[#f0c64d] bg-[#fff9e6] text-[#5c3e00] hover:bg-[#ffefc2]',
  },
  1.5: {
    emoji: '🐇',
    te: 'వేగం',
    en: 'Fast',
    toastTe: '🐇 కొంచెం వేగం',
    toastEn: '🐇 Fast reading',
    cls: 'border-[#b9dfc6] bg-[#eefaf2] text-[#145a32] hover:bg-[#ddf3e5]',
  },
};

export const KidVoiceBar: React.FC<KidVoiceBarProps> = ({
  text = '',
  items,
  lang = 'te-IN',
  sourceId,
  secondarySourceId,
  labelTe = 'వినండి',
  labelEn = 'Listen',
  onToast,
}) => {
  const autoId = useId();
  const {medium} = useMedium();
  const speech = useSpeechState();

  const hasItems = Boolean(items && items.length > 0);
  const isBi = hasItems
    ? items!.some((it) => hasBi(it))
    : hasBi(text);

  // Preserve original array index for every item even when one language is blank.
  const enItems = hasItems
    ? items!.map((it) => (hasBi(it) ? splitBi(it).en : lang === 'en-IN' ? it : ''))
    : undefined;
  const teItems = hasItems
    ? items!.map((it) => (hasBi(it) ? splitBi(it).te : lang === 'te-IN' ? it : ''))
    : undefined;

  const enText = enItems ? enItems.filter(Boolean).join('\n') : isBi ? splitBi(text).en : lang === 'en-IN' ? text : '';
  const teText = teItems ? teItems.filter(Boolean).join('\n') : isBi ? splitBi(text).te : lang === 'te-IN' ? text : '';

  const primarySourceId = sourceId ?? `${autoId}-primary`;
  const altSourceId = secondarySourceId ?? `${primarySourceId}-alt`;

  const useEnOnly = isBi && medium === 'en';
  const useTeOnly = isBi && medium === 'te';
  const showDual = isBi && medium === 'both' && Boolean(enText.trim()) && Boolean(teText.trim());
  const uiEn = useEnOnly || (!isBi && lang === 'en-IN');

  const emitToast = (msg: string) => {
    if (onToast) onToast(msg);
    else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
    }
  };

  const notifyMuted = () => {
    emitToast(uiEn ? '🔇 Turn on the speaker button at the top!' : '🔇 పైనున్న స్పీకర్ బటన్ ఆన్ చేయండి!');
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dmb-sound-muted'));
  };

  const handlePlay = (
    spokenText: string,
    spokenLang: AppLang,
    id: string,
    spokenItems?: string[],
  ) => {
    const clean = spokenText.trim();
    if (!clean) return;
    if (isAppMuted()) {
      notifyMuted();
      return;
    }
    speakText(clean, spokenLang, emitToast, {
      sourceId: id,
      toggle: true,
      items: spokenItems,
    });
  };

  const handleSpeedCycle = () => {
    const next = cycleSpeechRate();
    playChime('tap');
    const meta = SPEED_META[next] ?? SPEED_META[1];
    emitToast(uiEn ? meta.toastEn : meta.toastTe);
  };

  const primaryText = isBi
    ? useTeOnly
      ? teText || enText
      : enText || teText
    : hasItems
      ? items!.join('\n')
      : text;

  const primaryItems = hasItems
    ? isBi
      ? useTeOnly
        ? teItems!.some((x) => x.trim())
          ? teItems
          : enItems
        : enItems!.some((x) => x.trim())
          ? enItems
          : teItems
      : items
    : undefined;

  const primaryLang: AppLang = isBi
    ? useTeOnly
      ? teText.trim()
        ? 'te-IN'
        : 'en-IN'
      : enText.trim()
        ? 'en-IN'
        : 'te-IN'
    : lang;

  const isPrimaryActive = isSpeechActiveFor(speech, primarySourceId, primaryText.trim(), primaryLang);
  const isPrimaryPlaying = isPrimaryActive && speech.status === 'playing';
  const isPrimaryPaused = isPrimaryActive && speech.status === 'paused';

  const isAltActive = showDual && isSpeechActiveFor(speech, altSourceId, teText.trim(), 'te-IN');
  const isAltPlaying = isAltActive && speech.status === 'playing';
  const isAltPaused = isAltActive && speech.status === 'paused';

  const speedMeta = SPEED_META[speech.rate] ?? SPEED_META[1];

  return (
    <div className="inline-flex shrink-0 flex-wrap items-center gap-1.5">
      {showDual ? (
        <>
          <button
            type="button"
            onClick={() => handlePlay(enText, 'en-IN', primarySourceId, enItems)}
            aria-pressed={isPrimaryActive}
            aria-label={isPrimaryPlaying ? 'Pause English' : isPrimaryPaused ? 'Resume English' : `${labelEn} (EN)`}
            title={isPrimaryPlaying ? 'Pause EN' : isPrimaryPaused ? 'Resume EN' : `${labelEn} (EN)`}
            className={`inline-flex h-10 items-center justify-center gap-1 rounded-full px-3 text-xs font-extrabold text-white active:scale-95 transition cursor-pointer whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,0.18)] ${
              isPrimaryPlaying
                ? 'bg-[#c97a16] ring-2 ring-[#f0c64d]'
                : isPrimaryPaused
                  ? 'bg-[#1b7a45] ring-2 ring-[#9bdcb5]'
                  : 'bg-[#2466a8] hover:bg-[#1e5791]'
            }`}
          >
            {isPrimaryPlaying ? (
              <Pause className="h-3.5 w-3.5 shrink-0 fill-current" />
            ) : isPrimaryPaused ? (
              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>EN</span>
          </button>

          <button
            type="button"
            onClick={() => handlePlay(teText, 'te-IN', altSourceId, teItems)}
            aria-pressed={isAltActive}
            aria-label={isAltPlaying ? 'పాజ్ (TE)' : isAltPaused ? 'కొనసాగించు (TE)' : `${labelTe} (TE)`}
            title={isAltPlaying ? 'పాజ్ (TE)' : isAltPaused ? 'కొనసాగించు (TE)' : `${labelTe} (TE)`}
            className={`inline-flex h-10 items-center justify-center gap-1 rounded-full px-3 text-xs font-extrabold text-white active:scale-95 transition cursor-pointer whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,0.18)] ${
              isAltPlaying
                ? 'bg-[#c97a16] ring-2 ring-[#f0c64d]'
                : isAltPaused
                  ? 'bg-[#2466a8] ring-2 ring-[#9ec8eb]'
                  : 'bg-[#1b7a45] hover:bg-[#156337]'
            }`}
          >
            {isAltPlaying ? (
              <Pause className="h-3.5 w-3.5 shrink-0 fill-current" />
            ) : isAltPaused ? (
              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>TE</span>
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => handlePlay(primaryText, primaryLang, primarySourceId, primaryItems)}
          aria-pressed={isPrimaryActive}
          aria-label={
            isPrimaryPlaying
              ? uiEn
                ? 'Pause'
                : 'పాజ్'
              : isPrimaryPaused
                ? uiEn
                  ? 'Resume'
                  : 'కొనసాగించు'
                : uiEn
                  ? labelEn
                  : labelTe
          }
          title={
            isPrimaryPlaying
              ? uiEn
                ? 'Pause'
                : 'పాజ్'
              : isPrimaryPaused
                ? uiEn
                  ? 'Resume'
                  : 'కొనసాగించు'
                : uiEn
                  ? labelEn
                  : labelTe
          }
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-white active:scale-95 transition cursor-pointer shadow-[0_2px_0_rgba(0,0,0,0.18)] ${
            isPrimaryPlaying
              ? 'bg-[#c97a16] ring-2 ring-[#f0c64d]'
              : isPrimaryPaused
                ? 'bg-[#2466a8] ring-2 ring-[#9ec8eb]'
                : 'bg-[#1b7a45] hover:bg-[#156337]'
          }`}
        >
          {isPrimaryPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : isPrimaryPaused ? (
            <Play className="h-4 w-4 fill-current ml-0.5" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      )}

      {/* Compact 1-tap cycling speed pill */}
      <button
        type="button"
        onClick={handleSpeedCycle}
        aria-label={uiEn ? `Speed ${speedMeta.en} — tap to change` : `వేగం ${speedMeta.te} — మార్చడానికి నొక్కండి`}
        title={uiEn ? `Speed: ${speedMeta.en} (tap to change)` : `వేగం: ${speedMeta.te} (మార్చడానికి నొక్కండి)`}
        className={`inline-flex h-10 items-center justify-center gap-1 rounded-full border-2 px-2.5 text-[11px] font-extrabold active:scale-95 transition cursor-pointer whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,0.06)] ${speedMeta.cls}`}
      >
        <span aria-hidden="true">{speedMeta.emoji}</span>
        <span>{uiEn ? speedMeta.en : speedMeta.te}</span>
      </button>
    </div>
  );
};
