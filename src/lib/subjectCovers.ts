import coverEnglish from '../assets/images/cover_english_1798551411624.jpg';
import coverEvs from '../assets/images/cover_evs_1798551413635.jpg';
import coverMaths from '../assets/images/cover_maths_1798551414283.jpg';
import coverTelugu from '../assets/images/cover_telugu_1798551409990.jpg';
import type {SubjectId} from '../types/curriculum';

export const SUBJECT_COVERS: Record<SubjectId, string> = {
  telugu: coverTelugu,
  english: coverEnglish,
  maths: coverMaths,
  evs: coverEvs,
};
