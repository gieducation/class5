import {ChevronDown, ChevronUp} from 'lucide-react';
import React, {useId, useState} from 'react';
import {useMedium} from '../../hooks/useMedium';
import {useSpeechState} from '../../hooks/useSpeechState';
import {assetUrl} from '../../lib/assetUrl';
import {isSpeechActiveFor, playChime, speakText} from '../../lib/audio';
import {bi, biPlain, hasBi, splitBi} from '../../lib/bilingual';
import {stripPageRefs} from '../../lib/displayText';
import type {AppLang} from '../../types/curriculum';
import type {TextbookCard} from '../../types/textbook';
import {BiSpeakButton, BiText} from '../BiText';
import {KidVoiceBar} from '../KidVoiceBar';
import {SpeakButton} from '../SpeakButton';
import {SuriCheerSticker} from '../SuriCheerSticker';

function cleanVerseForSpeech(line: string): string {
  return line
    .replace(/^\s*\d+\.\s*/, '')
    .replace(/॥[^॥]*॥/g, '')
    .replace(/[।॥]/g, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

type RhymeProps = {
  card: Extract<TextbookCard, {type: 'rhyme'}>;
  lang: AppLang;
  onComplete: () => void;
  isDone: boolean;
  onToast: (msg: string) => void;
};

export const RhymeCard: React.FC<RhymeProps> = ({card, lang, onComplete, isDone, onToast}) => {
  const [showOutcomes, setShowOutcomes] = useState(false);
  const speech = useSpeechState();
  const baseId = useId();
  const poemSourceId = `${baseId}-poem`;
  const isEn = lang === 'en-IN';
  const poemLines = card.lines.map(cleanVerseForSpeech).filter(Boolean);
  const poemSpeechText = poemLines.join('\n');
  const isPoemPlaying =
    speech.status !== 'idle' && speech.sourceId === poemSourceId;
  const karaokeIdx = isPoemPlaying && speech.chunkCount > 0 ? speech.chunkIndex : -1;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#1b7a45]">
              {isEn ? 'Focus: ' : 'అక్షరాలు: '}
              {card.focusLetters.join(', ')}
            </p>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#17302b] leading-snug">
              {stripPageRefs(card.title)}
            </h3>
          </div>

          <KidVoiceBar
            text={poemSpeechText}
            lang={lang}
            sourceId={poemSourceId}
            labelTe="గేయం వినండి"
            labelEn="Listen Poem"
            onToast={onToast}
          />
        </div>

        <SuriCheerSticker
          message={
            isEn
              ? 'Follow the glowing line as I sing, or tap any line!'
              : 'మెరుస్తున్న పంక్తిని చూస్తూ వినండి! ఏ పంక్తినైనా నొక్కి మళ్ళీ వినవచ్చు.'
          }
          tone="cheer"
          compact
        />
      </div>

      {/* Collapsible Learning Outcomes (clean for kids, available for teachers/parents) */}
      <div className="rounded-2xl border border-[#d6e8dc] bg-[#f6fbf7]">
        <button
          type="button"
          onClick={() => setShowOutcomes((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-extrabold text-[#2b5240] cursor-pointer"
        >
          <span>అభ్యసన ఫలితాలు (Learning Outcomes · {card.outcomes.length})</span>
          {showOutcomes ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>
        {showOutcomes && (
          <ul className="space-y-1 border-t border-[#dcece2] px-4 py-3 text-xs leading-relaxed text-[#2f4d3f]">
            {card.outcomes.map((o, i) => (
              <li key={i}>• {o}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Rhyme verses with live karaoke highlight */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#eadfbe] bg-[#fffdf7] p-4">
        {card.lines.map((line, idx) => {
          const cleaned = cleanVerseForSpeech(line);
          const lineSourceId = `${baseId}-line-${idx}`;
          const lineActive = isSpeechActiveFor(speech, lineSourceId, cleaned, lang);
          const karaokeActive = karaokeIdx >= 0 && idx === karaokeIdx;
          const active = lineActive || karaokeActive;
          return (
            <button
              key={idx}
              type="button"
              aria-pressed={active}
              onClick={() => {
                playChime('tap');
                if (cleaned) {
                  speakText(cleaned, lang, onToast, {sourceId: lineSourceId, toggle: true});
                }
              }}
              className={`text-left rounded-xl px-2.5 py-2 text-sm sm:text-base font-bold transition cursor-pointer min-h-[42px] ${
                active
                  ? 'bg-[#ffefb3] text-[#4f3300] ring-2 ring-[#e6b422] shadow-xs'
                  : 'text-[#17302b] hover:bg-[#fff3cc] active:scale-[0.99]'
              }`}
            >
              {karaokeActive && <span aria-hidden="true" className="mr-1">🔊</span>}
              {line}
            </button>
          );
        })}
      </div>

      {card.image && (
        <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-1.5">
          <img
            src={assetUrl(card.image)}
            alt={card.imageCaption ?? card.title}
            referrerPolicy="no-referrer"
            className="mx-auto max-h-72 w-full rounded-xl object-contain"
          />
          {card.imageCaption && (
            <p className="mt-1.5 text-center text-xs font-extrabold text-[#1b7a45]">
              {card.imageCaption}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onComplete}
        className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
      >
        {isDone ? '✅ గేయం పూర్తయింది' : 'గేయం పాడాను · చదివాను ⭐'}
      </button>
    </div>
  );
};

type ListenStoryProps = {
  card: Extract<TextbookCard, {type: 'listen-story'}>;
  lang: AppLang;
  onComplete: () => void;
  isDone: boolean;
  onToast: (msg: string) => void;
};

export const ListenStoryCard: React.FC<ListenStoryProps> = ({
  card,
  lang,
  onComplete,
  isDone,
  onToast,
}) => {
  const {medium} = useMedium();
  const speech = useSpeechState();
  const baseId = useId();
  const storySourceId = `${baseId}-story`;
  const storyAltSourceId = `${baseId}-story-alt`;
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const storyLines = card.story ?? [];
  const allItems = [...card.prompts, ...storyLines];
  const anyBi = allItems.some((s) => hasBi(s));
  const combinedEn = allItems.map((s) => splitBi(s).en).filter(Boolean).join('\n');
  const combinedTe = allItems.map((s) => splitBi(s).te).filter(Boolean).join('\n');
  const combinedBi = anyBi && combinedTe ? bi(combinedEn, combinedTe) : allItems.join('\n');

  const storyEn = storyLines.map((s) => splitBi(s).en).filter(Boolean).join('\n');
  const storyTe = storyLines.map((s) => splitBi(s).te).filter(Boolean).join('\n');
  const storyBi = storyLines.some((s) => hasBi(s)) && storyTe ? bi(storyEn, storyTe) : storyLines.join('\n');

  const isStoryReading =
    speech.status !== 'idle' &&
    (speech.sourceId === storySourceId || speech.sourceId === storyAltSourceId);
  const karaokeStoryIdx =
    isStoryReading && speech.chunkCount > 0 && storyLines.length > 0
      ? Math.min(
          storyLines.length - 1,
          Math.floor((speech.chunkIndex / speech.chunkCount) * storyLines.length),
        )
      : -1;

  const handleSelect = (qId: string, idx: number, correctIdx: number) => {
    setAnswers((prev) => ({...prev, [qId]: idx}));
    if (idx === correctIdx) {
      playChime('success');
      onToast(medium === 'en' ? 'Great job! Correct answer 🌟' : 'శభాష్! సరైన సమాధానం 🌟');
    } else {
      playChime('retry');
      onToast(medium === 'en' ? 'Read again and try!' : 'మళ్ళీ కథ చదివి ప్రయత్నించండి!');
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="min-w-0 flex-1 text-lg sm:text-xl font-extrabold text-[#17302b] leading-snug">
            <BiText text={stripPageRefs(card.title)} />
          </h3>

          <KidVoiceBar
            text={storyLines.length > 0 ? storyBi : combinedBi}
            lang={lang}
            sourceId={storyLines.length > 0 ? storySourceId : `${baseId}-intro`}
            secondarySourceId={storyAltSourceId}
            labelEn={storyLines.length > 0 ? 'Listen Story' : 'Listen'}
            labelTe={storyLines.length > 0 ? 'కథ వినండి' : 'వినండి'}
            onToast={onToast}
          />
        </div>

        <SuriCheerSticker
          message={
            medium === 'en'
              ? 'Tap the speaker and follow the glowing line as you listen!'
              : 'స్పీకర్ నొక్కి మెరుస్తున్న పంక్తిని చూస్తూ వినండి!'
          }
          tone="cheer"
          compact
        />
      </div>

      <ul className="space-y-2 rounded-2xl border border-[#e3efe7] bg-[#f6fbf7] p-3.5 text-sm font-semibold text-[#234135]">
        {card.prompts.map((p, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <span>•</span>
            <span className="flex-1"><BiText text={p} /></span>
          </li>
        ))}
      </ul>

      {card.image && (
        <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-1.5">
          <img
            src={assetUrl(card.image)}
            alt={biPlain(card.imageAlt ?? card.title, medium)}
            referrerPolicy="no-referrer"
            className="mx-auto max-h-64 w-full rounded-xl object-contain"
          />
        </div>
      )}

      {storyLines.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-[#eadfbe] bg-[#fffdf7] p-4">
          <h4 className="text-sm font-extrabold text-[#7d5200]">
            {medium === 'en' ? 'Story / Reading' : medium === 'te' ? 'చిత్రకథ / పాఠం' : 'Story / చిత్రకథ'}
          </h4>
          {storyLines.map((line, i) => {
            const active = i === karaokeStoryIdx;
            return (
              <p
                key={i}
                className={`rounded-xl px-2.5 py-1.5 text-sm sm:text-base leading-relaxed transition ${
                  active
                    ? 'bg-[#ffefb3] font-bold text-[#4f3300] ring-2 ring-[#e6b422]'
                    : 'text-[#17302b]'
                }`}
              >
                {active && <span aria-hidden="true" className="mr-1">🔊</span>}
                <BiText text={line} />
              </p>
            );
          })}
        </div>
      )}

      {card.questions && card.questions.length > 0 && (
        <div className="space-y-3">
          {card.questions.map((q) => {
            const picked = answers[q.id];
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#d6e8dc] bg-white p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold text-[#17302b] flex-1">
                    <BiText text={q.prompt} />
                  </p>
                  <BiSpeakButton text={q.prompt} fallbackLang={lang} onToast={onToast} size="sm" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt, idx) => {
                    const isPicked = picked === idx;
                    const isCorrect = idx === q.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelect(q.id, idx, q.correctIndex)}
                        className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold border transition cursor-pointer min-h-[40px] ${
                          isPicked && isCorrect
                            ? 'bg-[#e6f4ea] border-[#1b7a45] text-[#11522e]'
                            : isPicked && !isCorrect
                              ? 'bg-[#fdecef] border-[#c93b63] text-[#8d1e3e]'
                              : 'bg-[#f6fbf7] border-[#cfe4d6] text-[#17302b] hover:bg-[#e6f4ea]'
                        }`}
                      >
                        {isPicked ? (isCorrect ? '✓ ' : '✗ ') : ''}
                        <BiText text={opt.label} />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={onComplete}
        className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
      >
        {isDone ? '✅ పూర్తయింది' : 'మాట్లాడాను · పూర్తి ⭐'}
      </button>
    </div>
  );
};

type ReadCircleProps = {
  card: Extract<TextbookCard, {type: 'read-circle'}>;
  lang: AppLang;
  onComplete: () => void;
  isDone: boolean;
  onToast: (msg: string) => void;
};

export const ReadCircleCard: React.FC<ReadCircleProps> = ({
  card,
  lang,
  onComplete,
  isDone,
  onToast,
}) => {
  const [found, setFound] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-[#17302b]">{stripPageRefs(card.title)}</h3>
          <p className="text-xs font-medium text-[#4f6a5c] mt-0.5">{card.instruction}</p>
        </div>
        <SpeakButton text={card.instruction} lang={lang} onToast={onToast} size="sm" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {card.sentences.map((s, si) => {
          const words = s.text.split(' ');
          return (
            <div
              key={si}
              className="rounded-2xl border border-[#d6e8dc] bg-[#fffdf7] p-3 space-y-2.5"
            >
              <img
                src={assetUrl(s.image)}
                alt={s.alt}
                referrerPolicy="no-referrer"
                className="mx-auto h-40 w-full rounded-xl object-contain bg-white border border-[#e6efe9]"
              />
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {words.map((w, wi) => {
                  const clean = w.replace(/[.,!?]/g, '');
                  const isTarget = card.targetWords.includes(clean);
                  const key = `${si}-${wi}`;
                  const circled = !!found[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        speakText(clean, lang, onToast);
                        if (isTarget) {
                          setFound((prev) => ({...prev, [key]: true}));
                          playChime('success');
                          onToast(`చక్కగా గుర్తించావు: ${clean} ⭕`);
                        } else {
                          playChime('tap');
                        }
                      }}
                      className={`px-2 py-1 text-base font-extrabold transition cursor-pointer ${
                        circled
                          ? 'rounded-full border-2 border-[#c93b63] bg-[#ffeef3] text-[#a32248]'
                          : 'rounded-lg text-[#17302b] hover:bg-[#eef7f1]'
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
      >
        {isDone ? '✅ పూర్తయింది' : 'అన్నీ గుర్తించాను ⭐'}
      </button>
    </div>
  );
};
