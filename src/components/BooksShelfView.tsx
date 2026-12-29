import {ArrowLeft, BookOpen, PencilLine, Search, X} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {biPlain} from '../lib/bilingual';
import {getLessonCoverUrl} from '../lib/lessonCovers';
import {SUBJECT_COVERS} from '../lib/subjectCovers';
import type {SubjectId, UnitLesson} from '../types/curriculum';
import {BooksSuriGuide} from './BooksSuriGuide';
import {BrandCompactFooter} from './brand/SignatureFooter';

interface SubjectStat {
  done: number;
  total: number;
  tbDone: number;
  tbTotal: number;
  lessons: number;
}

interface BooksShelfViewProps {
  allLessons: UnitLesson[];
  subjectStats: Record<SubjectId, SubjectStat>;
  totalStars: number;
  onBackHome: () => void;
  onOpenSubject: (subject: SubjectId) => void;
  onOpenLessonById: (lessonId: string, mode: 'tb' | 'wb') => void;
  onToast?: (msg: string) => void;
}

const SUBJECT_CARDS: {
  id: SubjectId;
  emoji: string;
  label: string;
  title: string;
  subtitle: string;
  badge: string;
  cardBorder: string;
  tbTrack: string;
  tbBar: string;
  wbTrack: string;
  wbBar: string;
  accentText: string;
}[] = [
  {
    id: 'telugu',
    emoji: '📖',
    label: 'తెలుగు',
    title: 'తెలుగు',
    subtitle: 'పాఠ్యపుస్తకం & వర్క్‌బుక్',
    badge: 'సెమిస్టర్ 2',
    cardBorder: 'border-[#efc58c] shadow-[0_4px_0_#e6ba7e]',
    tbTrack: 'bg-[#f4e4ce]',
    tbBar: 'bg-[#8f5106]',
    wbTrack: 'bg-[#fae8d0]',
    wbBar: 'bg-[#c97a16]',
    accentText: 'text-[#794411]',
  },
  {
    id: 'english',
    emoji: '🔤',
    label: 'English',
    title: 'English',
    subtitle: 'Textbook & Workbook',
    badge: 'Semester 2',
    cardBorder: 'border-[#c4d5e9] shadow-[0_4px_0_#b7cbe3]',
    tbTrack: 'bg-[#dce7f4]',
    tbBar: 'bg-[#163f6d]',
    wbTrack: 'bg-[#e3eefb]',
    wbBar: 'bg-[#2466a8]',
    accentText: 'text-[#1e4378]',
  },
  {
    id: 'maths',
    emoji: '🔢',
    label: 'Maths',
    title: 'Maths · గణితం',
    subtitle: 'Bilingual · TB & WB',
    badge: 'ద్విభాష',
    cardBorder: 'border-[#f0c0d2] shadow-[0_4px_0_#e7adc3]',
    tbTrack: 'bg-[#f6dce5]',
    tbBar: 'bg-[#8e1a44]',
    wbTrack: 'bg-[#fae3ec]',
    wbBar: 'bg-[#d43f73]',
    accentText: 'text-[#8e1a44]',
  },
  {
    id: 'evs',
    emoji: '🌿',
    label: 'EVS',
    title: 'EVS · పరిసరాల విజ్ఞానం',
    subtitle: 'Bilingual · TB & WB',
    badge: 'ద్విభాష',
    cardBorder: 'border-[#a6dad3] shadow-[0_4px_0_#92cec6]',
    tbTrack: 'bg-[#d4eeea]',
    tbBar: 'bg-[#0b4f4a]',
    wbTrack: 'bg-[#dff3f0]',
    wbBar: 'bg-[#0f766e]',
    accentText: 'text-[#0b4f4a]',
  },
];

const SUBJECT_EMOJI: Record<SubjectId, string> = {
  telugu: '📖',
  english: '🔤',
  maths: '🔢',
  evs: '🌿',
};

const SUBJECT_SHORT: Record<SubjectId, string> = {
  telugu: 'తెలుగు',
  english: 'English',
  maths: 'Maths',
  evs: 'EVS',
};

export const BooksShelfView: React.FC<BooksShelfViewProps> = ({
  allLessons,
  subjectStats,
  totalStars,
  onBackHome,
  onOpenSubject,
  onOpenLessonById,
  onToast,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allLessons.filter((l) => {
      const titleTe = biPlain(l.title, 'te').toLowerCase();
      const titleEn = biPlain(l.title, 'en').toLowerCase();
      const titleBoth = biPlain(l.title, 'both').toLowerCase();
      const subBoth = biPlain(l.subtitle, 'both').toLowerCase();
      return (
        titleTe.includes(q) ||
        titleEn.includes(q) ||
        titleBoth.includes(q) ||
        subBoth.includes(q) ||
        l.number.toLowerCase().includes(q) ||
        l.subject.toLowerCase().includes(q) ||
        SUBJECT_SHORT[l.subject].toLowerCase().includes(q) ||
        l.month.toLowerCase().includes(q)
      );
    });
  }, [allLessons, query]);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery('');
  };

  return (
    <div className="min-h-screen bg-[#f4f9f5] text-[#17302b] flex flex-col">
      {/* Locked 52px Top Ribbon */}
      <header className="fixed top-0 inset-x-0 z-30 h-[52px] border-b border-[#cde3d5] bg-white/95 backdrop-blur-sm shadow-[0_2px_8px_rgba(19,136,8,0.06)]">
        <div className="mx-auto flex h-full max-w-[720px] items-center justify-between gap-2 px-2.5">
          {searchOpen ? (
            <div className="flex w-full items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#526c5f]"
                />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') closeSearch();
                  }}
                  placeholder="పాఠం వెతకండి (తెలుగు, English, Clock, Unit 8)..."
                  aria-label="పాఠం వెతకండి"
                  className="h-[38px] w-full rounded-xl border border-[#b9dfc6] bg-[#f4fbf6] pl-9 pr-3 text-sm font-semibold text-[#17302b] placeholder:text-[#6f8a7d] focus:border-[#1b7a45] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={closeSearch}
                aria-label="వెతుకులాట మూసివేయి"
                className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#cde3d5] bg-[#f4fbf6] text-[#17302b] hover:bg-[#e6f4ea] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#c6e0cf] bg-[#f4fbf6] px-2.5 text-xs sm:text-sm font-extrabold text-[#1b7a45] hover:bg-[#e6f4ea] whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>హోమ్</span>
              </button>

              <h1 className="min-w-0 flex-1 truncate text-center text-sm sm:text-base font-extrabold text-[#17302b]">
                📚 పాఠ్య పుస్తకాలు
              </h1>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className="inline-flex h-[36px] items-center gap-1 rounded-full border border-[#f0c64d] bg-[#fff5d6] px-2.5 text-xs font-extrabold text-[#5c3e00] tabular-nums whitespace-nowrap"
                  aria-label={`మొత్తం నక్షత్రాలు ${totalStars}`}
                >
                  <span>⭐</span>
                  <span>{totalStars}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="పాఠాలు వెతకండి"
                  title="పాఠాలు వెతకండి"
                  className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#c6e0cf] bg-[#f4fbf6] text-[#1b7a45] hover:bg-[#e6f4ea] cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[720px] flex-1 px-3 pt-[68px] pb-[92px]">
        {searchOpen && query.trim() ? (
          <section className="space-y-2.5">
            <p className="px-1 text-xs font-extrabold text-[#4a6658] tabular-nums">
              {filteredLessons.length > 0
                ? `${filteredLessons.length} పాఠాలు కనిపించాయి`
                : `“${query.trim()}” కోసం పాఠాలు కనిపించలేదు`}
            </p>
            {filteredLessons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cde3d5] bg-white p-6 text-center space-y-1">
                <p className="text-sm font-extrabold text-[#17302b]">పాఠం దొరకలేదు</p>
                <p className="text-xs font-semibold text-[#526c5f]">
                  పాఠం పేరు, నంబర్ లేదా సబ్జెక్టు (తెలుగు, English, Maths, EVS) తో ప్రయత్నించండి.
                </p>
              </div>
            ) : (
              filteredLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="rounded-2xl border border-[#d4e8db] bg-white p-3.5 shadow-[0_2px_8px_rgba(23,48,43,0.05)] space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <img
                      src={getLessonCoverUrl(lesson.id, lesson.subject)}
                      alt={`${lesson.number} ${biPlain(lesson.title, 'both')}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-14 w-16 shrink-0 rounded-xl border border-[#d6e8dc] bg-white object-contain p-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#4a6658]">
                        {SUBJECT_EMOJI[lesson.subject]} {SUBJECT_SHORT[lesson.subject]} · {lesson.number} · {lesson.month}
                      </p>
                      <p className="text-sm sm:text-base font-extrabold text-[#17302b] leading-snug">
                        {biPlain(lesson.title, 'both')}
                      </p>
                      <p className="text-xs text-[#526c5f] line-clamp-1">
                        {biPlain(lesson.subtitle, 'both')}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenLessonById(lesson.id, 'tb')}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#2466a8] px-3 py-2 text-xs sm:text-sm font-extrabold text-white shadow-[0_3px_0_#164473] active:translate-y-0.5 transition cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" />
                      <span>Text Book</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLessonById(lesson.id, 'wb')}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1b7a45] px-3 py-2 text-xs sm:text-sm font-extrabold text-white shadow-[0_3px_0_#11522e] active:translate-y-0.5 transition cursor-pointer whitespace-nowrap"
                    >
                      <PencilLine className="h-4 w-4 shrink-0" />
                      <span>Work Book</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        ) : (
          <div className="space-y-4">
            {/* Compact cheerful welcome strip */}
            <section className="rounded-2xl border border-[#cde3d5] bg-gradient-to-r from-[#eef8f1] via-white to-[#fff8e4] px-4 py-3 shadow-sm">
              <p className="text-sm sm:text-base font-extrabold text-[#17302b]">
                5వ తరగతి పుస్తకాల ప్రపంచం ✨
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#4a6658]">
                మీకు కావాల్సిన సబ్జెక్టును ఎంచుకుని Text Book & Work Book చదవండి.
              </p>
            </section>

            {/* 2-Column Illustrated Storybook Subject Worlds */}
            <section className="grid grid-cols-2 gap-3 sm:gap-4">
              {SUBJECT_CARDS.map((card) => {
                const st = subjectStats[card.id];
                const tbPct = st.tbTotal > 0 ? Math.round((st.tbDone / st.tbTotal) * 100) : 0;
                const wbPct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onOpenSubject(card.id)}
                    className={`group flex flex-col overflow-hidden rounded-[22px] border-2 bg-white text-left transition hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer ${card.cardBorder}`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#eef6f1]">
                      <img
                        src={SUBJECT_COVERS[card.id]}
                        alt={`${card.title} illustrated cover`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-1 text-white">
                        <span className="text-xs font-extrabold drop-shadow">
                          {card.emoji} {card.badge}
                        </span>
                        <span className="text-[11px] font-extrabold drop-shadow tabular-nums">
                          {st.lessons} పాఠాలు
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3 space-y-2.5">
                      <div>
                        <h2 className={`text-sm sm:text-base font-extrabold leading-snug ${card.accentText}`}>
                          {card.title}
                        </h2>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#526c5f] truncate">
                          {card.subtitle}
                        </p>
                      </div>

                      <div className="space-y-1.5 tabular-nums">
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px] font-extrabold text-[#2b5240]">
                            <span>Text Book</span>
                            <span>
                              {st.tbDone}/{st.tbTotal}
                            </span>
                          </div>
                          <div className={`h-1.5 w-full overflow-hidden rounded-full ${card.tbTrack}`}>
                            <div
                              className={`h-full rounded-full transition-all ${card.tbBar}`}
                              style={{width: `${tbPct}%`}}
                            />
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10px] font-extrabold text-[#4a6658]">
                            <span>Work Book</span>
                            <span>
                              {st.done}/{st.total}
                            </span>
                          </div>
                          <div className={`h-1.5 w-full overflow-hidden rounded-full ${card.wbTrack}`}>
                            <div
                              className={`h-full rounded-full transition-all ${card.wbBar}`}
                              style={{width: `${wbPct}%`}}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </section>
          </div>
        )}
      </main>

      <BooksSuriGuide page="shelf" onToast={onToast} />
      <BrandCompactFooter />
    </div>
  );
};
