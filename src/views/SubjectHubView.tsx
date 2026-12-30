import {ArrowLeft, BookOpen, Calendar, FileUp, PencilLine, X} from 'lucide-react';
import React, {useState} from 'react';
import {BiText} from '../components/BiText';
import {BooksSuriGuide} from '../components/BooksSuriGuide';
import {MediumSwitch} from '../components/MediumSwitch';
import {SpeakButton} from '../components/SpeakButton';
import {SuriCheerSticker} from '../components/SuriCheerSticker';
import {BrandCompactFooter} from '../components/brand/SignatureFooter';
import {getTextbookLesson, getTextbookStepCount} from '../data/textbookIndex';
import {bi} from '../lib/bilingual';
import {stripPageRefs} from '../lib/displayText';
import {getLessonCoverUrl} from '../lib/lessonCovers';
import {SUBJECT_COVERS} from '../lib/subjectCovers';
import type {SelfCheckLevel, SemesterId, SubjectId, UnitLesson} from '../types/curriculum';

interface SubjectHubViewProps {
  subject: SubjectId;
  lessons: UnitLesson[];
  misconceptionCount?: number;
  completedMap: Record<string, boolean>;
  levels: Record<string, SelfCheckLevel>;
  totalStars: number;
  onBackToBooks: () => void;
  onSelectLesson: (lesson: UnitLesson, mode: 'tb' | 'wb') => void;
  onOpenFrontMatter?: (sectionId: string) => void;
  onOpenMisconceptions: (subject: SubjectId) => void;
  onToast?: (msg: string) => void;
}

const META: Record<
  SubjectId,
  {
    ribbonTitle: string;
    title: string;
    subtitle: string;
    welcomeSpeech: string;
    welcomeLang: 'te-IN' | 'en-IN';
    emoji: string;
    accent: string;
    cardStrip: string;
    tbBar: string;
    wbBar: string;
    batchHint: string;
    sourceBook: string;
    cheer: string;
  }
> = {
  telugu: {
    ribbonTitle: 'తెలుగు',
    title: 'తెలుగు — 5వ తరగతి',
    subtitle: 'తెలుగు · పాఠ్యపుస్తకం & వర్క్‌బుక్',
    welcomeSpeech: '5వ తరగతి తెలుగు లోగిలికి స్వాగతం! ప్రతి పాఠానికి Text Book మరియు Work Book బటన్లు ఉన్నాయి.',
    welcomeLang: 'te-IN',
    emoji: '📖',
    accent: 'from-[#7a410b]/90 via-[#b06512]/80 to-[#d98c2b]/75',
    cardStrip: 'from-[#fff3e0] to-[#fffaf2]',
    tbBar: 'bg-[#ffe082]',
    wbBar: 'bg-[#9df0be]',
    batchHint: 'Class 5 Sem-2 Telugu TB & WB',
    sourceBook: 'AP SCERT Class 5 Sem-2 Telugu TB & WB PDFs',
    cheer: 'కథలు వినడానికి నీలం “చదవండి”, ఆటల కోసం ఆకుపచ్చ “ఆడండి ⭐” నొక్కండి!',
  },
  english: {
    ribbonTitle: 'English',
    title: 'English — Class 5',
    subtitle: 'Textbook & Workbook',
    welcomeSpeech: 'Welcome to Class 5 English! Tap Text Book to read and listen, or Work Book to practice and earn stars.',
    welcomeLang: 'en-IN',
    emoji: '🔤',
    accent: 'from-[#163f6d]/90 via-[#1f5997]/80 to-[#3480cb]/75',
    cardStrip: 'from-[#e8f1fc] to-[#f7fbff]',
    tbBar: 'bg-[#9ad0ff]',
    wbBar: 'bg-[#ffc83d]',
    batchHint: 'Class 5 Sem-2 English TB & WB',
    sourceBook: 'AP SCERT Class 5 Sem-2 English TB & WB PDFs',
    cheer: 'Tap Blue “Read” for stories & poems, or Green “Play ⭐” for games!',
  },
  maths: {
    ribbonTitle: 'Maths · గణితం',
    title: 'Maths — 5వ తరగతి',
    subtitle: 'గణితం · Bilingual (TB & WB)',
    welcomeSpeech: '5వ తరగతి గణితం ప్రపంచానికి స్వాగతం! తెలుగు లేదా English లో లెక్కలు ఆడుతూ నేర్చుకుందాం.',
    welcomeLang: 'te-IN',
    emoji: '🔢',
    accent: 'from-[#7c163a]/90 via-[#b32859]/80 to-[#e45c8a]/75',
    cardStrip: 'from-[#fdebf2] to-[#fff7fa]',
    tbBar: 'bg-[#ffc4da]',
    wbBar: 'bg-[#ffe082]',
    batchHint: 'Class 5 Sem-2 Maths TB & WB',
    sourceBook: 'AP SCERT Class 5 Sem-2 Maths TB & WB PDFs',
    cheer: 'లెక్కలు చదవడానికి “చదవండి”, ఆటలతో ప్రాక్టీస్ చేయడానికి “ఆడండి ⭐” నొక్కండి!',
  },
  evs: {
    ribbonTitle: 'EVS',
    title: 'EVS — పరిసరాల విజ్ఞానం',
    subtitle: 'Bilingual (TB & WB)',
    welcomeSpeech: '5వ తరగతి పరిసరాల విజ్ఞానం ప్రపంచానికి స్వాగతం! ప్రకృతి, సైన్స్, ఆరోగ్యం గురించి తెలుసుకుందాం.',
    welcomeLang: 'te-IN',
    emoji: '🌿',
    accent: 'from-[#0b4f4a]/90 via-[#0f766e]/80 to-[#14b8a6]/75',
    cardStrip: 'from-[#e4f7f4] to-[#f4fcfb]',
    tbBar: 'bg-[#9ef0e7]',
    wbBar: 'bg-[#ffe082]',
    batchHint: 'Class 5 Sem-2 EVS TB & WB',
    sourceBook: 'AP SCERT Class 5 Sem-2 EVS TB & WB PDFs',
    cheer: 'ప్రకృతి గురించి తెలుసుకోవడానికి “చదవండి”, క్విజ్‌లకు “ఆడండి ⭐” నొక్కండి!',
  },
};

const LEVEL_EMOJI: Record<SelfCheckLevel, string> = {
  stream: '🌊',
  mountain: '⛰️',
  sky: '☁️',
};

const FlagIcon: React.FC = () => (
  <svg viewBox="0 0 30 20" className="h-3 w-[18px] rounded-[2px] shrink-0" aria-hidden="true">
    <rect width="30" height="6.6667" fill="#FF9933" />
    <rect y="6.6667" width="30" height="6.6666" fill="#FFFFFF" />
    <rect y="13.3333" width="30" height="6.6667" fill="#138808" />
    <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.6" />
  </svg>
);

export const SubjectHubView: React.FC<SubjectHubViewProps> = ({
  subject,
  lessons,
  misconceptionCount = 0,
  completedMap,
  levels,
  totalStars,
  onBackToBooks,
  onSelectLesson,
  onOpenFrontMatter,
  onOpenMisconceptions,
  onToast,
}) => {
  const [semester, setSemester] = useState<SemesterId>('sem2');
  const [sheetOpen, setSheetOpen] = useState(false);

  const m = META[subject];
  const semLessons = lessons.filter((l) => (l.semester ?? 'sem2') === semester);
  const sem2Count = lessons.filter((l) => (l.semester ?? 'sem2') === 'sem2').length;
  const sem1Count = lessons.filter((l) => l.semester === 'sem1').length;

  const totalTbSteps = semLessons.reduce((acc, l) => {
    const tb = getTextbookLesson(l.id);
    return acc + (tb ? getTextbookStepCount(l.id) : 0);
  }, 0);
  const doneTbSteps = semLessons.reduce((acc, l) => {
    const tb = getTextbookLesson(l.id);
    if (!tb) return acc;
    return (
      acc +
      tb.steps.filter((s) => s.card.type !== 'continued' && completedMap[`tb:${l.id}:${s.id}`]).length
    );
  }, 0);
  const tbPct = totalTbSteps > 0 ? Math.round((doneTbSteps / totalTbSteps) * 100) : 0;

  const totalSteps = semLessons.reduce((acc, l) => acc + l.steps.length, 0);
  const doneSteps = semLessons.reduce(
    (acc, l) => acc + l.steps.filter((s) => completedMap[`${l.id}:${s.id}`]).length,
    0,
  );
  const wbPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

  const semChipLabel =
    subject === 'english'
      ? semester === 'sem2'
        ? 'Sem 2'
        : 'Sem 1'
      : semester === 'sem2'
        ? 'సెం 2'
        : 'సెం 1';

  const openFrontMatterAndClose = (sectionId: string) => {
    setSheetOpen(false);
    onOpenFrontMatter?.(sectionId);
  };

  return (
    <div className="min-h-screen bg-[#f4f9f5] text-[#17302b] flex flex-col">
      {/* Locked 52px Top Ribbon */}
      <header className="fixed top-0 inset-x-0 z-30 h-[52px] border-b border-[#cde3d5] bg-white/95 backdrop-blur-sm shadow-[0_2px_8px_rgba(19,136,8,0.06)]">
        <div className="mx-auto flex h-full max-w-[720px] items-center justify-between gap-2 px-2.5">
          <button
            type="button"
            onClick={onBackToBooks}
            className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#c6e0cf] bg-[#f4fbf6] px-2.5 text-xs sm:text-sm font-extrabold text-[#1b7a45] hover:bg-[#e6f4ea] whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>పుస్తకాలు</span>
          </button>

          <h1 className="min-w-0 flex-1 truncate text-center text-sm sm:text-base font-extrabold text-[#17302b]">
            {m.emoji} {m.ribbonTitle}
          </h1>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="inline-flex h-[36px] items-center gap-1 rounded-full border border-[#f0c64d] bg-[#fff5d6] px-2 text-xs font-extrabold text-[#5c3e00] tabular-nums whitespace-nowrap"
              aria-label={`మొత్తం నక్షత్రాలు ${totalStars}`}
            >
              <span>⭐</span>
              <span>{totalStars}</span>
            </span>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="సెమిస్టర్ మరియు అదనపు విభాగాలు"
              className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#1b7a45]/30 bg-[#e6f4ea] px-2.5 text-xs font-extrabold text-[#145a32] hover:bg-[#d4ebd9] whitespace-nowrap cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{semChipLabel}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[720px] flex-1 px-3 pt-[68px] pb-[92px] space-y-4">
        {/* Illustrated Storybook Hero Banner */}
        <section className="relative overflow-hidden rounded-[24px] shadow-md min-h-[164px] bg-[#17302b]">
          <img
            src={SUBJECT_COVERS[subject]}
            alt={`${m.title} storybook cover`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className={`absolute inset-0 bg-gradient-to-r ${m.accent}`} />
          <div className="relative p-4 sm:p-5 text-white space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-extrabold leading-tight drop-shadow">
                  {m.title}
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-white/95">
                  {semester === 'sem2' ? 'సెమిస్టర్ – 2' : 'సెమిస్టర్ – 1'} · {semLessons.length} పాఠాలు · {m.subtitle}
                </p>
              </div>
              <SpeakButton
                text={m.welcomeSpeech}
                lang={m.welcomeLang}
                size="sm"
                onToast={onToast}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 tabular-nums">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold text-white/95 w-16 shrink-0">
                  Text Book
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div
                    className={`h-full rounded-full transition-all ${m.tbBar}`}
                    style={{width: `${tbPct}%`}}
                  />
                </div>
                <span className="text-[11px] font-extrabold whitespace-nowrap">
                  {doneTbSteps}/{totalTbSteps} ({tbPct}%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold text-white/95 w-16 shrink-0">
                  Work Book
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div
                    className={`h-full rounded-full transition-all ${m.wbBar}`}
                    style={{width: `${wbPct}%`}}
                  />
                </div>
                <span className="text-[11px] font-extrabold whitespace-nowrap">
                  {doneSteps}/{totalSteps} ({wbPct}%)
                </span>
              </div>
            </div>
            <div className="pt-1">
              <SuriCheerSticker message={m.cheer} tone="cheer" compact />
            </div>
          </div>
        </section>

        {/* Always-Visible Chunky 3D Semester Switcher */}
        <div
          role="tablist"
          aria-label="సెమిస్టర్ ఎంపిక"
          className="grid grid-cols-2 gap-1.5 rounded-[22px] border-2 border-[#cde3d5] bg-[#eef8f1] p-1.5 shadow-[0_3px_0_#d4e6da]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={semester === 'sem1'}
            onClick={() => setSemester('sem1')}
            className={`flex min-h-[48px] min-w-0 items-center justify-between gap-1.5 rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-extrabold transition cursor-pointer active:translate-y-0.5 ${
              semester === 'sem1'
                ? 'bg-[#2466a8] text-white shadow-[0_3px_0_#164473]'
                : 'bg-white text-[#2c4f6e] border border-[#cfe0f0] hover:bg-[#edf5ff]'
            }`}
          >
            <span className="truncate">
              {semester === 'sem1' ? '✅ ' : ''}సెమిస్టర్ – 1
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold tabular-nums whitespace-nowrap ${
                semester === 'sem1'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#edf5ff] text-[#2466a8]'
              }`}
            >
              {sem1Count > 0 ? `${sem1Count} పాఠాలు` : 'త్వరలో'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={semester === 'sem2'}
            onClick={() => setSemester('sem2')}
            className={`flex min-h-[48px] min-w-0 items-center justify-between gap-1.5 rounded-2xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-extrabold transition cursor-pointer active:translate-y-0.5 ${
              semester === 'sem2'
                ? 'bg-[#1b7a45] text-white shadow-[0_3px_0_#11522e]'
                : 'bg-white text-[#145a32] border border-[#c5e2d0] hover:bg-[#eef8f1]'
            }`}
          >
            <span className="truncate">
              {semester === 'sem2' ? '✅ ' : ''}సెమిస్టర్ – 2
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold tabular-nums whitespace-nowrap ${
                semester === 'sem2'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#e6f4ea] text-[#1b7a45]'
              }`}
            >
              {sem2Count > 0 ? `${sem2Count} పాఠాలు` : 'త్వరలో'}
            </span>
          </button>
        </div>

        {/* 3-way Medium Switch for bilingual subjects (Maths & EVS) */}
        {(subject === 'maths' || subject === 'evs') && (
          <div>
            <MediumSwitch />
          </div>
        )}

        {/* Lesson Cards with big tactile Text Book & Work Book buttons */}
        {semLessons.length === 0 ? (
          <section className="rounded-[24px] border-2 border-dashed border-[#b9d9c6] bg-white p-6 text-center space-y-3 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef8f1] text-[#1b7a45]">
              <FileUp className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#17302b]">
                {semester === 'sem1'
                  ? 'సెమిస్టర్ – 1 త్వరలో జోడించబడుతుంది'
                  : 'సెమిస్టర్ – 2 సిద్ధంగా ఉంది'}
              </h3>
              <p className="text-xs font-semibold text-[#4a6658] leading-relaxed max-w-md mx-auto">
                {semester === 'sem1'
                  ? 'సెమిస్టర్ – 1 పాఠాలు త్వరలో అందుబాటులోకి వస్తాయి. అప్పటి వరకు సెమిస్టర్ – 2 పాఠాలు చదువుకోండి!'
                  : `${m.sourceBook} (${m.batchHint})`}
              </p>
            </div>
            {semester === 'sem1' && sem2Count > 0 && (
              <button
                type="button"
                onClick={() => setSemester('sem2')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0d734c] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#095236] active:translate-y-0.5 transition cursor-pointer"
              >
                సెమిస్టర్ – 2 కు వెళ్లండి →
              </button>
            )}
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {semLessons.map((lesson, idx) => {
              const tbLesson = getTextbookLesson(lesson.id);
              const tbTotal = tbLesson ? getTextbookStepCount(lesson.id) : 0;
              const tbDone = tbLesson
                ? tbLesson.steps.filter(
                    (s) => s.card.type !== 'continued' && completedMap[`tb:${lesson.id}:${s.id}`],
                  ).length
                : 0;
              const lDone = lesson.steps.filter((s) => completedMap[`${lesson.id}:${s.id}`]).length;
              const lTotal = lesson.steps.length;
              const wbComplete = lDone >= lTotal && lTotal > 0;
              const tbComplete = tbTotal > 0 && tbDone >= tbTotal;
              const level = levels[lesson.id];
              const coverUrl = getLessonCoverUrl(lesson.id, subject);

              return (
                <article
                  key={lesson.id}
                  className="flex flex-col overflow-hidden rounded-[28px] border-2 border-[#cbe4d4] bg-white shadow-[0_5px_0_#bcdbc7]"
                >
                  {/* Real AP SCERT textbook cover preview */}
                  <div
                    className={`relative h-48 w-full bg-gradient-to-b ${m.cardStrip} p-2.5 flex items-center justify-center border-b border-[#edf3ef]`}
                  >
                    <img
                      src={coverUrl}
                      alt={`${lesson.number} ${lesson.title}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-[20px] bg-white object-contain p-1.5 shadow-xs"
                    />
                    <span className="absolute top-3.5 left-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#1b7a45] text-sm font-extrabold text-white shadow-md tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="absolute top-3.5 right-3.5 rounded-lg bg-white/95 px-2 py-0.5 text-[11px] font-extrabold text-[#2b5240] shadow-xs whitespace-nowrap">
                      {lesson.month}
                    </span>
                    {level && (
                      <span
                        title={level}
                        aria-label={`Self check: ${level}`}
                        className="absolute bottom-3.5 right-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#dcece2] bg-white/95 text-lg shadow-sm"
                      >
                        {LEVEL_EMOJI[level]}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3.5">
                    <div>
                      <p className="text-[11px] font-extrabold text-[#1b7a45]">
                        {lesson.number} · {lesson.focusBadge}
                      </p>
                      <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#17302b] leading-snug">
                        <BiText text={stripPageRefs(lesson.title)} inline />
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-[#4f6a5c] line-clamp-2">
                        <BiText text={stripPageRefs(tbLesson ? tbLesson.subtitle : lesson.subtitle)} inline />
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson, tbLesson ? 'tb' : 'wb')}
                        className="flex min-h-[54px] flex-col items-center justify-center rounded-2xl bg-[#2466a8] px-2.5 py-2 text-center text-white shadow-[0_4px_0_#164473] hover:bg-[#1e5791] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1 text-sm font-extrabold leading-tight whitespace-nowrap">
                          <BookOpen className="h-4 w-4 shrink-0" />
                          <span>{subject === 'english' ? 'Read' : 'చదవండి'}</span>
                        </span>
                        <span className="mt-0.5 text-[10px] font-bold tabular-nums text-white/90 whitespace-nowrap">
                          Text Book · {tbTotal > 0 ? `${tbDone}/${tbTotal}${tbComplete ? ' ✅' : ''}` : 'Open'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson, 'wb')}
                        className="flex min-h-[54px] flex-col items-center justify-center rounded-2xl bg-[#1b7a45] px-2.5 py-2 text-center text-white shadow-[0_4px_0_#11522e] hover:bg-[#156337] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1 text-sm font-extrabold leading-tight whitespace-nowrap">
                          <PencilLine className="h-4 w-4 shrink-0" />
                          <span>{subject === 'english' ? 'Play ⭐' : 'ఆడండి ⭐'}</span>
                        </span>
                        <span className="mt-0.5 text-[10px] font-bold tabular-nums text-white/90 whitespace-nowrap">
                          Work Book · {lDone}/{lTotal} {wbComplete ? '✅' : ''}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Slide-up Sheet for Semester Switcher + ALL Original Front Matter + Misconception Posters */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[1px] sm:items-center"
          onClick={() => setSheetOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setSheetOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="సెమిస్టర్ మరియు పుస్తక విభాగాలు"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] max-h-[85dvh] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#17302b]">
                {m.emoji} {m.ribbonTitle} — విభాగాలు
              </h2>
              <button
                type="button"
                autoFocus
                onClick={() => setSheetOpen(false)}
                aria-label="మూసివేయి"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#eef5f0] text-[#2b5240] hover:bg-[#d8ece0] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Semester switcher inside sheet */}
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-[#4a6658]">సెమిస్టర్ ఎంచుకోండి</p>
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#d6e4dc] bg-[#f4fbf6] p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSemester('sem1');
                    setSheetOpen(false);
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold cursor-pointer ${
                    semester === 'sem1'
                      ? 'bg-[#0d734c] text-white shadow-sm'
                      : 'text-[#2b5240] hover:bg-white'
                  }`}
                >
                  సెమిస్టర్ – 1 ({sem1Count > 0 ? sem1Count : 'త్వరలో'})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSemester('sem2');
                    setSheetOpen(false);
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold cursor-pointer ${
                    semester === 'sem2'
                      ? 'bg-[#0d734c] text-white shadow-sm'
                      : 'text-[#2b5240] hover:bg-white'
                  }`}
                >
                  సెమిస్టర్ – 2 ({sem2Count > 0 ? sem2Count : 'ప్రస్తుతం'})
                </button>
              </div>
            </div>

            {/* ALL Original Front Matter Buttons */}
            {onOpenFrontMatter && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#4a6658]">పుస్తక ముఖపత్రం & విభాగాలు</p>
                {subject === 'telugu' && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      {id: 'cover', emoji: '📘', label: 'ముఖచిత్రం'},
                      {id: 'index', emoji: '🗂️', label: 'విషయసూచిక'},
                      {id: 'telugu-talli', emoji: '🪔', label: 'మా తెలుగు తల్లి'},
                      {id: 'mindmap-te', emoji: '🧠', label: 'భావనాపటం'},
                      {id: 'preface', emoji: '⚖️', label: 'రాజ్యాంగం & RTE'},
                      {id: 'songs', emoji: 'flag', label: 'గీతాలు, ప్రతిజ్ఞ'},
                      {id: 'gandhi', emoji: '🕊️', label: 'NEP & గాంధీజీ'},
                      {id: 'goals', emoji: '🎯', label: 'పాఠ్య లక్ష్యాలు'},
                      {id: 'outcomes', emoji: '🌟', label: 'అభ్యసన ఫలితాలు'},
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openFrontMatterAndClose(item.id)}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#cde3d5] bg-[#f8fcfa] px-3 py-2 text-left text-xs font-extrabold text-[#17302b] hover:bg-[#e6f4ea] transition cursor-pointer"
                      >
                        {item.emoji === 'flag' ? <FlagIcon /> : <span className="shrink-0">{item.emoji}</span>}
                        <span className="min-w-0">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {subject === 'english' && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      {id: 'en-index', emoji: '📑', label: 'Contents'},
                      {id: 'en-goals', emoji: '🎯', label: 'NEP & Goals'},
                      {id: 'en-mindmap', emoji: '🧠', label: 'Mind Map'},
                      {id: 'en-duties', emoji: '⚖️', label: 'Duties & RTE'},
                      {id: 'songs', emoji: 'flag', label: 'Anthem'},
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openFrontMatterAndClose(item.id)}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#cde3d5] bg-[#f8fcfa] px-3 py-2 text-left text-xs font-extrabold text-[#17302b] hover:bg-[#e6f4ea] transition cursor-pointer"
                      >
                        {item.emoji === 'flag' ? <FlagIcon /> : <span className="shrink-0">{item.emoji}</span>}
                        <span className="min-w-0">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {subject === 'maths' && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      {id: 'ma-index', emoji: '📑', label: bi('Contents', 'విషయసూచిక')},
                      {id: 'ma-goals', emoji: '🎯', label: bi('NEP & Goals', 'NEP లక్ష్యాలు')},
                      {id: 'ma-mindmap', emoji: '🧠', label: bi('Mind Map', 'భావనాపటం')},
                      {id: 'songs', emoji: 'flag', label: bi('Songs & Pledge', 'గీతాలు & ప్రతిజ్ఞ')},
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openFrontMatterAndClose(item.id)}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#cde3d5] bg-[#f8fcfa] px-3 py-2 text-left text-xs font-extrabold text-[#17302b] hover:bg-[#e6f4ea] transition cursor-pointer"
                      >
                        {item.emoji === 'flag' ? <FlagIcon /> : <span className="shrink-0">{item.emoji}</span>}
                        <span className="min-w-0">
                          <BiText text={item.label} />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {subject === 'evs' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      {id: 'evs-index', emoji: '📑', label: bi('Contents', 'విషయసూచిక')},
                      {id: 'evs-mindmap', emoji: '🧠', label: bi('Mind Map & Posters', 'భావనాపటం & పోస్టర్లు')},
                      {id: 'songs', emoji: 'flag', label: bi('Songs & Pledge', 'గీతాలు & ప్రతిజ్ఞ')},
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openFrontMatterAndClose(item.id)}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#cde3d5] bg-[#f8fcfa] px-3 py-2 text-left text-xs font-extrabold text-[#17302b] hover:bg-[#e6f4ea] transition cursor-pointer"
                      >
                        {item.emoji === 'flag' ? <FlagIcon /> : <span className="shrink-0">{item.emoji}</span>}
                        <span className="min-w-0">
                          <BiText text={item.label} />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Misconception Posters Button */}
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                onOpenMisconceptions(subject);
              }}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#f2c6d5] bg-[#fff5f8] px-4 py-3 text-left text-sm font-extrabold text-[#c42a60] hover:bg-[#ffe8f0] transition cursor-pointer"
            >
              <span>
                💡 అపోహల పోస్టర్లు{misconceptionCount > 0 ? ` (${misconceptionCount})` : ''}
              </span>
              <span className="rounded-lg bg-white px-2 py-0.5 text-xs border border-[#f2c6d5] whitespace-nowrap shrink-0">
                తెరవండి →
              </span>
            </button>
          </section>
        </div>
      )}

      <BooksSuriGuide page={subject} onToast={onToast} />
      <BrandCompactFooter />
    </div>
  );
};
