import {bi, hasBi, splitBi} from './bilingual';

function stripOne(raw: string): string {
  return raw
    // Parenthesized page references (TB/WB/Page/Pages/p./pp./పేజీ/పేజీలు/పే.)
    .replace(
      /\s*\(\s*(?:(?:TB|WB)\s*)?(?:pages?|pp?\.?|పేజీలు|పేజీ|పే\.?)\s*\d[\d\s–—,-]*(?:(?:[·,;]|and)\s*(?:(?:TB|WB)\s*)?(?:pages?|pp?\.?|పేజీలు|పేజీ|పే\.?)?\s*\d[\d\s–—,-]*)*\s*\)/gi,
      '',
    )
    // Parenthesized bare TB/WB ranges like (TB 2–39 · WB 2–18)
    .replace(
      /\s*\(\s*(?:TB|WB)\s+\d[\d\s–—,-]*(?:·\s*(?:TB|WB)\s+\d[\d\s–—,-]*)?\s*\)/gi,
      '',
    )
    // Bare inline page refs like "· WB p. 85" or "— పేజీ 12"
    .replace(
      /\s*(?:[·—–-]\s*)?(?:TB|WB)\s*(?:pages?|pp?\.?|పేజీలు|పేజీ|పే\.?)?\s*\d+(?:\s*[–—-]\s*\d+)?/gi,
      '',
    )
    .replace(/\s*(?:[·—–-]\s*)?(?:pages?|pp\.)\s*\d+(?:\s*[–—-]\s*\d+)?/gi, '')
    .replace(/\s*(?:[·—–-]\s*)?(?:పేజీలు|పేజీ)\s*\d+(?:\s*[–—-]\s*\d+)?/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s*[·—–-]\s*$/g, '')
    .replace(/^\s*[·—–-]\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Display-only helper that removes noisy print page numbers from UI headings
 * without ever mutating src/data/** files. Preserves bilingual separator strings.
 */
export function stripPageRefs(text: string): string {
  if (!text) return '';
  if (hasBi(text)) {
    const {en, te} = splitBi(text);
    return bi(stripOne(en), stripOne(te));
  }
  return stripOne(text);
}
