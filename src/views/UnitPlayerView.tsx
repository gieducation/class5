import {ArrowLeft, BookOpen, ChevronLeft, ChevronRight, PencilLine} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {TracingCanvas} from '../components/TracingCanvas';
import {BiSpeakButton, BiText} from '../components/BiText';
import {BooksSuriGuide} from '../components/BooksSuriGuide';
import {MediumSwitch} from '../components/MediumSwitch';
import {SpeakButton} from '../components/SpeakButton';
import {SuriCheerSticker} from '../components/SuriCheerSticker';
import {BrandCompactFooter} from '../components/brand/SignatureFooter';
import {useMedium} from '../hooks/useMedium';
import {biPlain, biSpeak} from '../lib/bilingual';
import {stripPageRefs} from '../lib/displayText';
import {
  NumberBondsGame,
  NumberStripGame,
  PatternsGame,
  ShopGame,
  TenFrameGallery,
} from '../components/games/MathsInteractive';
import {ClockPracticeGame} from '../components/games/ClockPracticeGame';
import {MatchingGame} from '../components/games/MatchingGame';
import {MazeGame} from '../components/games/MazeGame';
import {QuizActivity} from '../components/games/QuizActivity';
import {ReadingActivity} from '../components/games/ReadingActivity';
import {SelfCheckCard} from '../components/games/SelfCheckCard';
import {SortingGame} from '../components/games/SortingGame';
import {WordBuilder} from '../components/games/WordBuilder';
import {WordPairGrid} from '../components/games/WordPairGrid';
import {WordSearchGame} from '../components/games/WordSearchGame';
import {TextbookPlayer} from '../components/textbook/TextbookPlayer';
import {playChime, speakText, stopSpeech} from '../lib/audio';
import {assetUrl} from '../lib/assetUrl';
import type {SelfCheckLevel, UnitLesson} from '../types/curriculum';
import type {TextbookLesson} from '../types/textbook';

interface UnitPlayerViewProps {
  lesson: UnitLesson;
  textbookLesson?: TextbookLesson;
  initialMode?: 'tb' | 'wb';
  completedMap: Record<string, boolean>;
  level?: SelfCheckLevel;
  onMarkStepDone: (stepKey: string) => void;
  onSetLevel: (lessonId: string, level: SelfCheckLevel) => void;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export const UnitPlayerView: React.FC<UnitPlayerViewProps> = ({
  lesson,
  textbookLesson,
  initialMode = 'wb',
  completedMap,
  level,
  onMarkStepDone,
  onSetLevel,
  onBack,
  onToast,
}) => {
  const {medium} = useMedium();
  const isBilingualSubject = lesson.subject === 'maths' || lesson.subject === 'evs';
  const [mode, setMode] = useState<'tb' | 'wb'>(
    initialMode === 'tb' && textbookLesson ? 'tb' : 'wb',
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [traceWordIdx, setTraceWordIdx] = useState(0);

  useEffect(() => {
    stopSpeech();
  }, [mode, stepIdx, lesson.id]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const step = lesson.steps[stepIdx] ?? lesson.steps[0];
  const stepKey = `${lesson.id}:${step.id}`;
  const isDone = !!completedMap[stepKey];
  const lessonWbDone = lesson.steps.filter((s) => completedMap[`${lesson.id}:${s.id}`]).length;
  const lessonTbDone = textbookLesson
    ? textbookLesson.steps.filter(
        (s) => s.card.type !== 'continued' && completedMap[`tb:${lesson.id}:${s.id}`],
      ).length
    : 0;
  const lessonStars = lessonTbDone + lessonWbDone;
  const allWbDone = lesson.steps.length > 0 && lessonWbDone >= lesson.steps.length;

  const completeCurrent = () => {
    const firstTime = !isDone;
    onMarkStepDone(stepKey);
    const useTe = isBilingualSubject ? medium === 'te' : lesson.lang === 'te-IN';
    if (firstTime) {
      playChime('star');
      onToast(useTe ? 'శభాష్! ⭐ నక్షత్రం గెలిచావు!' : 'Great job! ⭐ Star earned!');
    } else {
      playChime('tap');
    }
  };

  const goBack = () => {
    if (stepIdx > 0) {
      setStepIdx((i) => i - 1);
      setTraceWordIdx(0);
      window.scrollTo({top: 0, behavior: 'smooth'});
      playChime('tap');
    }
  };

  const goNext = () => {
    if (stepIdx < lesson.steps.length - 1) {
      setStepIdx((i) => i + 1);
      setTraceWordIdx(0);
      window.scrollTo({top: 0, behavior: 'smooth'});
      playChime('tap');
    } else {
      onBack();
    }
  };

  const renderBlock = () => {
    const b = step.block;
    switch (b.type) {
      case 'info-cards':
        return (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-[#17302b]">
                  <BiText text={stripPageRefs(b.title)} />
                </h3>
                {b.subtitle && (
                  <p className="text-xs font-medium text-[#4f6a5c] mt-0.5">
                    <BiText text={b.subtitle} />
                  </p>
                )}
              </div>
              <BiSpeakButton text={b.title} fallbackLang={lesson.lang} onToast={onToast} size="sm" />
            </div>
            {b.image && (
              <img
                src={assetUrl(b.image)}
                alt={biPlain(b.title, medium)}
                className="mx-auto max-h-56 rounded-2xl border border-[#d6e8dc] object-contain"
              />
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {b.cards.map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playChime('tap');
                    if (c.speak) {
                      const sp = biSpeak(c.speak, medium, lesson.lang);
                      speakText(sp.text, sp.lang, onToast, {
                        sourceId: `unit-card-${lesson.id}-${stepIdx}-${idx}`,
                        toggle: true,
                      });
                    }
                  }}
                  className="rounded-2xl border-2 border-[#d4e8db] bg-[#f6fbf7] p-3 text-center hover:border-[#1b7a45] hover:bg-[#e6f4ea] active:scale-[0.98] transition cursor-pointer"
                >
                  {c.emoji && <div className="text-2xl mb-1">{c.emoji}</div>}
                  <p className="text-sm font-extrabold text-[#17302b]">
                    <BiText text={c.title} />
                  </p>
                  {c.subtitle && (
                    <p className="text-[11px] font-medium text-[#4a6658] mt-0.5">
                      <BiText text={c.subtitle} />
                    </p>
                  )}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={completeCurrent}
              className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
            >
              {isDone
                ? isBilingualSubject && medium === 'en'
                  ? '✅ Completed'
                  : '✅ పూర్తయింది'
                : isBilingualSubject && medium === 'en'
                  ? 'I read everything ⭐'
                  : isBilingualSubject && medium === 'both'
                    ? 'I read all · అన్నీ చదివాను ⭐'
                    : 'అన్నీ చదివాను ⭐'}
            </button>
          </div>
        );

      case 'color-trace':
        return (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-[#17302b]">
                  <BiText text={stripPageRefs(b.title)} />
                </h3>
                <p className="text-xs font-medium text-[#4f6a5c] mt-0.5">
                  <BiText text={b.instruction} />
                </p>
              </div>
              <BiSpeakButton text={b.instruction} fallbackLang={lesson.lang} onToast={onToast} size="sm" />
            </div>
            {b.image && (
              <div className="overflow-hidden rounded-2xl border-2 border-[#d4e8db] bg-white p-2">
                <img
                  src={assetUrl(b.image)}
                  alt={biPlain(b.title, medium)}
                  className="mx-auto max-h-56 w-full object-contain rounded-xl"
                />
              </div>
            )}
            {b.dotWords && b.dotWords.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {b.dotWords.map((w, i) => (
                  <span
                    key={i}
                    className="rounded-xl border border-[#b9dfc6] bg-[#e6f4ea] px-3 py-1 text-base font-extrabold text-[#1b7a45]"
                  >
                    <BiText text={w} inline />
                  </span>
                ))}
              </div>
            )}
            <TracingCanvas
              height={210}
              freeDraw
              showRuledLines={false}
              label={
                isBilingualSubject && medium === 'en'
                  ? '🎨 Draw / write with colours here:'
                  : '🎨 ఇక్కడ రంగులతో గీయండి / రాయండి:'
              }
              onComplete={completeCurrent}
            />
          </div>
        );

      case 'sort':
        return (
          <div className="space-y-3">
            {b.image && (
              <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-2">
                <img
                  src={assetUrl(b.image)}
                  alt={biPlain(b.title, medium)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-64 w-full rounded-xl object-contain"
                />
              </div>
            )}
            <SortingGame
              title={b.title}
              instruction={b.instruction}
              buckets={b.buckets}
              items={b.items}
              lang={lesson.lang}
              onComplete={completeCurrent}
              onToast={onToast}
            />
          </div>
        );

      case 'match':
        return (
          <div className="space-y-3">
            {b.image && (
              <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-2">
                <img
                  src={assetUrl(b.image)}
                  alt={biPlain(b.title, medium)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-64 w-full rounded-xl object-contain"
                />
              </div>
            )}
            <MatchingGame
              title={b.title}
              instruction={b.instruction}
              pairs={b.pairs}
              lang={lesson.lang}
              onComplete={completeCurrent}
              onToast={onToast}
            />
          </div>
        );

      case 'pair-grids':
        return (
          <WordPairGrid
            title={b.title}
            instruction={b.instruction}
            gridA={b.gridA}
            gridB={b.gridB}
            lang={lesson.lang}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'maze':
        return (
          <MazeGame
            title={b.title}
            instruction={b.instruction}
            startLabel={b.startLabel}
            endLabel={b.endLabel}
            endEmoji={b.endEmoji}
            targetRule={b.targetRule}
            steps={b.steps}
            lang={lesson.lang}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'word-builder':
        return (
          <WordBuilder
            title={b.title}
            instruction={b.instruction}
            branches={b.branches}
            unscramble={b.unscramble}
            lang={lesson.lang}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'reading':
        return (
          <ReadingActivity
            title={b.title}
            passage={b.passage}
            lang={lesson.lang}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'quiz':
        return (
          <div className="space-y-3">
            {b.image && (
              <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-2">
                <img
                  src={assetUrl(b.image)}
                  alt={biPlain(b.title, medium)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-64 w-full rounded-xl object-contain"
                />
              </div>
            )}
            <QuizActivity
              title={b.title}
              instruction={b.instruction}
              questions={b.questions}
              lang={lesson.lang}
              onComplete={completeCurrent}
              onToast={onToast}
            />
          </div>
        );

      case 'word-search':
        return (
          <div className="space-y-3">
            {b.image && (
              <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-2">
                <img
                  src={assetUrl(b.image)}
                  alt={b.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-64 w-full rounded-xl object-contain"
                />
              </div>
            )}
            <WordSearchGame
              title={b.title}
              spec={b.spec}
              lang={lesson.lang}
              onComplete={completeCurrent}
              onToast={onToast}
            />
          </div>
        );

      case 'trace': {
        const currentWord = b.words[traceWordIdx] ?? b.words[0];
        return (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-[#17302b]">{stripPageRefs(b.title)}</h3>
                <p className="text-xs font-medium text-[#4f6a5c] mt-0.5">{b.instruction}</p>
              </div>
              <SpeakButton text={currentWord.text} lang={lesson.lang} size="sm" onToast={onToast} />
            </div>

            <div className="flex flex-wrap gap-2">
              {b.words.map((w, i) => (
                <button
                  key={w.text}
                  type="button"
                  onClick={() => setTraceWordIdx(i)}
                  className={`rounded-xl px-3.5 py-2 text-sm font-extrabold transition cursor-pointer ${
                    i === traceWordIdx
                      ? 'bg-[#1b7a45] text-white shadow-sm'
                      : 'border border-[#cbe4d4] bg-white text-[#17302b] hover:bg-[#e6f4ea]'
                  }`}
                >
                  {w.text}
                </button>
              ))}
            </div>

            <TracingCanvas
              key={`${stepKey}-${traceWordIdx}`}
              guideText={currentWord.text}
              label={currentWord.hint ? `సూచన: ${currentWord.hint}` : undefined}
              height={210}
              requireCoverage={0.2}
              onComplete={() => {
                if (traceWordIdx < b.words.length - 1) {
                  setTraceWordIdx((i) => i + 1);
                  onToast('చక్కగా రాశావు! తర్వాతి పదం దిద్దండి.');
                } else {
                  completeCurrent();
                }
              }}
            />
          </div>
        );
      }

      case 'number-bonds':
        return (
          <NumberBondsGame
            title={b.title}
            instruction={b.instruction}
            rows={b.rows}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'number-strip':
        return (
          <NumberStripGame
            title={b.title}
            instruction={b.instruction}
            max={b.max}
            tasks={b.tasks}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'ten-frame':
        return (
          <TenFrameGallery
            title={b.title}
            instruction={b.instruction}
            items={b.items}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'shop':
        return (
          <ShopGame
            title={b.title}
            instruction={b.instruction}
            image={b.image}
            catalog={b.catalog}
            questions={b.questions}
            onComplete={completeCurrent}
            onToast={onToast}
          />
        );

      case 'patterns':
        return (
          <PatternsGame
            title={b.title}
            instruction={b.instruction}
            items={b.items}
            lang={lesson.lang}
            onComplete={completeCurrent}
          />
        );

      case 'clock-practice':
        return (
          <div className="space-y-3">
            {b.image && (
              <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-2">
                <img
                  src={assetUrl(b.image)}
                  alt={biPlain(b.title, medium)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-64 w-full rounded-xl object-contain"
                />
              </div>
            )}
            <ClockPracticeGame
              title={b.title}
              instruction={b.instruction}
              tasks={b.tasks}
              lang={lesson.lang}
              onComplete={completeCurrent}
              onToast={onToast}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f9f5] text-[#17302b] flex flex-col">
      {/* Locked 52px Top Ribbon */}
      <header className="fixed top-0 inset-x-0 z-30 h-[52px] border-b border-[#cde3d5] bg-white/95 backdrop-blur-sm shadow-[0_2px_8px_rgba(19,136,8,0.06)]">
        <div className="mx-auto flex h-full max-w-[720px] items-center justify-between gap-2 px-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#c6e0cf] bg-[#f4fbf6] px-2.5 text-xs sm:text-sm font-extrabold text-[#1b7a45] hover:bg-[#e6f4ea] whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>{isBilingualSubject && medium === 'en' ? 'Lessons' : 'పాఠాలు'}</span>
          </button>

          <h2 className="min-w-0 flex-1 truncate text-center text-sm sm:text-base font-extrabold text-[#17302b]">
            <BiText text={stripPageRefs(lesson.title)} inline />
          </h2>

          <span
            className="inline-flex h-[36px] shrink-0 items-center gap-1 rounded-full border border-[#f0c64d] bg-[#fff5d6] px-2.5 text-xs font-extrabold text-[#5c3e00] tabular-nums whitespace-nowrap"
            aria-label={`Lesson stars ${lessonStars}`}
          >
            <span>⭐</span>
            <span>{lessonStars}</span>
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[720px] flex-1 px-3 pt-[68px] pb-[92px] space-y-4">
        {/* Lesson number/pages + optional compact MediumSwitch */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <p className="text-xs font-extrabold text-[#1b7a45]">
            {lesson.number} · {mode === 'tb' && textbookLesson ? textbookLesson.pages : lesson.pages}
          </p>
          {isBilingualSubject && <MediumSwitch compact />}
        </div>

        {/* Unified Text Book / Work Book Switch inside every lesson */}
        {textbookLesson && (
          <div
            role="tablist"
            aria-label="Text Book / Work Book"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#cde3d5] bg-[#eef6f1] p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'tb'}
              onClick={() => {
                setMode('tb');
                playChime('tap');
              }}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap ${
                mode === 'tb'
                  ? 'bg-[#2466a8] text-white shadow-sm'
                  : 'text-[#2c4f6e] hover:bg-white/70'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>Text Book</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'wb'}
              onClick={() => {
                setMode('wb');
                playChime('tap');
              }}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap ${
                mode === 'wb'
                  ? 'bg-[#1b7a45] text-white shadow-sm'
                  : 'text-[#2b5240] hover:bg-white/70'
              }`}
            >
              <PencilLine className="h-4 w-4 shrink-0" />
              <span>Work Book</span>
            </button>
          </div>
        )}

      {mode === 'tb' && textbookLesson ? (
        <TextbookPlayer
          lesson={textbookLesson}
          completedMap={completedMap}
          onMarkStepDone={onMarkStepDone}
          onSwitchToWorkbook={() => {
            setMode('wb');
            window.scrollTo({top: 0, behavior: 'smooth'});
            playChime('tap');
          }}
          onToast={onToast}
        />
      ) : (
        <>
          {/* Horizontal Step Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {lesson.steps.map((s, i) => {
              const active = i === stepIdx;
              const done = !!completedMap[`${lesson.id}:${s.id}`];
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setStepIdx(i);
                    setTraceWordIdx(0);
                    playChime('tap');
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1b7a45] text-white shadow-sm'
                      : done
                        ? 'border-2 border-[#7ac796] bg-[#e6f4ea] text-[#1b7a45]'
                        : 'border border-[#cbe4d4] bg-white text-[#2f4d3f] hover:bg-[#f1faf4]'
                  }`}
                >
                  <span>{done ? '⭐' : s.emoji}</span>
                  <span>
                    <BiText text={stripPageRefs(s.label)} inline />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Joyful Completion Banner when all Work Book steps are finished */}
          {allWbDone && (
            <SuriCheerSticker
              message={
                isBilingualSubject && medium === 'en'
                  ? 'Hooray! You completed every game in this Work Book!'
                  : 'అద్భుతం! ఈ వర్క్‌బుక్‌లోని అన్ని ఆటలు పూర్తి చేసి నక్షత్రాలు గెలిచావు!'
              }
              tone="celebrate"
            />
          )}

          {/* Active Game Card */}
          <section className="rounded-[26px] border-2 border-[#cbe4d4] bg-white p-4 sm:p-5 shadow-[0_4px_0_#bcdbc7]">
            {renderBlock()}

            <div className="mt-5 space-y-2.5 border-t border-[#e6f0ea] pt-3.5">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#4f6a5c] tabular-nums">
                <span>
                  {stepIdx + 1} / {lesson.steps.length} {isDone ? '· ⭐ పూర్తి' : ''}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={goBack}
                  disabled={stepIdx === 0}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-extrabold text-white transition whitespace-nowrap ${
                    stepIdx === 0
                      ? 'bg-[#94b8db] cursor-not-allowed opacity-70'
                      : 'bg-[#2466a8] shadow-[0_4px_0_#164473] hover:bg-[#1e5791] active:translate-y-0.5 active:shadow-none cursor-pointer'
                  }`}
                >
                  <ChevronLeft className="h-4 w-4 shrink-0" />
                  <span>{isBilingualSubject && medium === 'en' ? 'Back' : 'వెనక్కి'}</span>
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#1b7a45] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] hover:bg-[#156337] active:translate-y-0.5 active:shadow-none transition cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {stepIdx < lesson.steps.length - 1
                      ? isBilingualSubject && medium === 'en'
                        ? 'Next Game'
                        : 'తర్వాతి ఆట'
                      : isBilingualSubject && medium === 'en'
                        ? 'All Lessons'
                        : 'పాఠాల జాబితాకు'}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          </section>

          {/* AP SCERT Self-Check Card */}
          <SelfCheckCard lessonId={lesson.id} value={level} onChange={onSetLevel} />
        </>
      )}
      </main>

      <BooksSuriGuide page="lesson" onToast={onToast} />
      <BrandCompactFooter />
    </div>
  );
};
