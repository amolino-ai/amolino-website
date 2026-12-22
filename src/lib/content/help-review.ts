import { z } from 'zod';
import type { HelpArticleReview } from './types';

/** Frontmatter keys for an article's review: the date it was reviewed and who reviewed it. */
export const REVIEWED_ON_KEY = 'reviewedOn';
export const REVIEWED_BY_KEY = 'reviewedBy';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_LENGTH = 10;

const reviewFieldsSchema = z.object({
  // YAML reads an unquoted 2026-12-18 as a date, and a quoted one as text; accept both.
  [REVIEWED_ON_KEY]: z.union([z.string(), z.date()]).nullish(),
  [REVIEWED_BY_KEY]: z.string().nullish(),
});

/** A date written as YYYY-MM-DD that exists on the calendar (not 2026-02-30), or null. */
function toIsoDate(value: string | Date): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, ISO_DATE_LENGTH);
  }
  if (!ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, ISO_DATE_LENGTH) === value ? value : null;
}

/**
 * Reads an article's review from its frontmatter. An article that hasn't been reviewed leaves both fields
 * out or empty. Returns an error message instead of throwing, because the content loader skips (rather than
 * reports) an article whose parsing throws; getAllHelpArticles throws it, failing the build.
 */
export function parseHelpArticleReview(frontmatter: Record<string, unknown>): {
  review?: HelpArticleReview;
  error?: string;
} {
  const result = reviewFieldsSchema.safeParse({
    [REVIEWED_ON_KEY]: frontmatter[REVIEWED_ON_KEY],
    [REVIEWED_BY_KEY]: frontmatter[REVIEWED_BY_KEY],
  });
  if (!result.success) {
    return { error: `${REVIEWED_ON_KEY} must be a date and ${REVIEWED_BY_KEY} a name` };
  }

  const rawOn = result.data[REVIEWED_ON_KEY];
  const by = result.data[REVIEWED_BY_KEY]?.trim() ?? '';
  const hasOn = rawOn instanceof Date || (typeof rawOn === 'string' && rawOn.trim() !== '');
  if (!hasOn && by === '') {
    return {};
  }
  if (!hasOn || by === '') {
    return { error: `${REVIEWED_ON_KEY} and ${REVIEWED_BY_KEY} go together: fill in both, or leave both empty` };
  }

  const reviewedOn = toIsoDate(rawOn instanceof Date ? rawOn : rawOn.trim());
  if (!reviewedOn) {
    return { error: `${REVIEWED_ON_KEY} must be a date written as YYYY-MM-DD, such as '2026-12-18'` };
  }
  return { review: { reviewedOn, reviewedBy: by } };
}
