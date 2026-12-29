import {getTextbookLesson} from '../data/textbookIndex';
import type {SubjectId} from '../types/curriculum';
import {assetUrl} from './assetUrl';
import {SUBJECT_COVERS} from './subjectCovers';

/**
 * Real AP SCERT Class 5 textbook cover/opening artwork for each lesson.
 * All paths are resolved via assetUrl() so GitHub Pages base paths work cleanly.
 */
export const LESSON_COVER_PATHS: Record<string, string> = {
  // Telugu (Semester 2)
  'te-c5-l06': '/images/class5/telugu/l06-cover.webp',
  'te-c5-l07': '/images/class5/telugu/l07-cover.webp',
  'te-c5-l08': '/images/class5/telugu/l08-cover.webp',
  'te-c5-l09': '/images/class5/telugu/l09-savitribai.webp',
  'te-c5-l10': '/images/class5/telugu/l10-cover.webp',

  // English (Semester 2)
  'en-c5-u05': '/images/class5/english/u05-gandhi-girl.webp',
  'en-c5-u06': '/images/class5/english/u06-cover.webp',
  'en-c5-u07': '/images/class5/english/u07-cover.webp',
  'en-c5-u08': '/images/class5/english/u08-cover.webp',

  // Maths (Semester 2)
  'ma-c5-u05': '/images/class5/maths/u05-asta-chemma.webp',
  'ma-c5-u06': '/images/class5/maths/u06-classroom-flowers.webp',
  'ma-c5-u07': '/images/class5/maths/u07-point-examples.webp',
  'ma-c5-u08': '/images/class5/maths/u08-sugarcane.webp',
  'ma-c5-u09': '/images/class5/maths/u09-journey-train.webp',

  // EVS (Semester 2)
  'evs-c5-l07': '/images/class5/evs/l07-school-facilities.webp',
  'evs-c5-l08': '/images/class5/evs/l08-bus-window.webp',
  'evs-c5-l09': '/images/class5/evs/l09-home-syrup.webp',
  'evs-c5-l10': '/images/class5/evs/l10-opener.webp',
  'evs-c5-l11': '/images/class5/evs/l11-chintu-dream.webp',
};

export function getLessonCoverUrl(lessonId: string, subject: SubjectId): string {
  const mapped = LESSON_COVER_PATHS[lessonId];
  if (mapped) {
    return assetUrl(mapped);
  }

  const tb = getTextbookLesson(lessonId);
  if (tb?.steps) {
    for (const step of tb.steps) {
      if ('image' in step.card && typeof step.card.image === 'string' && step.card.image) {
        return assetUrl(step.card.image);
      }
    }
  }

  return SUBJECT_COVERS[subject];
}
