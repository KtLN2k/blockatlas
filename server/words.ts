// Keeps links and rude words out. Names and comments are refused; a project is
// only marked for the reviewer, because real places can have odd names.
import { hasLink } from '../src/lib/links';
import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from 'obscenity';

export { hasLink };
const english = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
/** A few common insults in other languages, as whole words. */
const OTHERS = new Set(('puta puto pendejo cabron maricon gilipollas putain salope connard encule scheisse arschloch hurensohn fotze schlampe wichser '
  + 'cazzo stronzo puttana vaffanculo caralho porra kurwa chuj pizda pizdec suka blyat хуй пизда блядь блять сука ебать мудак '
  + 'זונה זין שרמוטה מניאק כוסאמק كسمك شرموطة منيك').split(' '));
/** Harmless words that contain a rude one. */
const FINE = /\b(?:penistone|shiitake|scunthorpe|clitheroe|lightwater|sussex|essex|middlesex|cockermouth|cockfosters|cockburn|dickens|dickinson|hancock|peacock)\b/giu;
/** "f.u.c.k" reads as one word. */
const joined = (text: string) => text.replace(/(?<![\p{L}\p{N}])\p{L}(?:[\s.*_-]\p{L}(?![\p{L}\p{N}])){2,}/gu, (m) => m.replace(/[^\p{L}]/gu, ''));
export const hasRudeWord = (text: string): boolean =>
  english.hasMatch(joined(text.replace(FINE, ''))) || text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).some((w) => OTHERS.has(w));

/** What is wrong with a public name or comment, in one sentence, or null. */
export const textProblem = (text: string): string | null =>
  hasLink(text) ? 'Links and addresses are not allowed here.' : hasRudeWord(text) ? 'Please say it without rude words.' : null;
