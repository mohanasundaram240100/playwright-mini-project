import { scoreJobListing, type JobMatch } from './matcher.js';
import type { PlaywrightMcp } from '../mcp/playwrightMcp.js';

type ParsedJobListing = {
  title: string;
  company: string;
  location: string;
  experience: string;
  salary: string;
  posted: string;
  description: string;
  skills: string[];
  url: string;
};

export type JobSearchResult = ParsedJobListing & { match: JobMatch };

function slugify(value: string): string {
  return value.trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildNaukriSearchUrl(role: string, location: string): string {
  const roleSlug = slugify(role);
  const locationSlug = slugify(location);
  if (!roleSlug || !locationSlug) throw new Error('Enter both a job role and a location to search Naukri.');
  return `https://www.naukri.com/${roleSlug}-jobs-in-${locationSlug}`;
}

function indentation(line: string): number {
  return line.length - line.trimStart().length;
}

function parseJobCard(lines: string[]): ParsedJobListing | undefined {
  const urlIndex = lines.findIndex(line => /^\s*-\s+\/url:\s*\/job-listings-[^\s]+/.test(line));
  if (urlIndex < 1) return undefined;

  const titleMatch = lines[urlIndex - 1].match(/- link "([^"]+)"/);
  const urlMatch = lines[urlIndex].match(/\/url:\s*(\/job-listings-[^\s]+)/);
  if (!titleMatch || !urlMatch) return undefined;

  const title = titleMatch[1];
  const linkTexts = [...lines.join('\n').matchAll(/- link "([^"]+)"/g)].map(match => match[1]);
  const postedBy = linkTexts.find(text => text.startsWith('Posted by '));
  const company = postedBy
    ? postedBy.slice('Posted by '.length)
    : linkTexts.find(text => text !== title && !text.startsWith('') && !/reviews?$/i.test(text))
      ?? 'Company not listed';

  const experienceMatch = lines
    .map((line, index) => ({ line, index, match: line.match(/generic "([^"]*(?:Yrs|Years?))"/i) }))
    .find(item => item.match);
  const experience = experienceMatch?.match?.[1] ?? 'Not listed';
  const salary = lines.map(line => line.match(/generic "([^"]*(?:Lacs?|Lakhs?|PA)\b[^"]*)"/i)?.[1])
    .find(Boolean) ?? 'Not listed';

  const location = experienceMatch
    ? lines.slice(experienceMatch.index + 1, experienceMatch.index + 9)
      .map(line => line.match(/generic "([^"]+)"/)?.[1])
      .find(value => value && !/(?:Lacs?|Lakhs?|salary|PA)\b/i.test(value)) ?? 'Not listed'
    : 'Not listed';

  const posted = lines.map(line => line.match(/generic(?: \[ref=[^\]]+\])?:\s*((?:today|yesterday|\d+\+?\s+(?:days?|weeks?|months?)\s+ago))/i)?.[1])
    .find(Boolean) ?? 'Not listed';
  const descriptionLine = lines.find(line => /generic \[ref=[^\]]+\]:.*(?:|job summary|job description)/i.test(line));
  const description = descriptionLine
    ? descriptionLine.split(/]:\s*/, 2)[1].replace(/^\s*/, '').trim()
    : '';
  const skills = lines
    .map(line => line.match(/^\s*- listitem(?: \[ref=[^\]]+\])?:\s*(.+)$/)?.[1]?.trim())
    .filter((value): value is string => Boolean(value));

  return {
    title,
    company,
    location,
    experience,
    salary,
    posted,
    description,
    skills,
    url: new URL(urlMatch[1], 'https://www.naukri.com').toString(),
  };
}

export function parseNaukriSearchResults(snapshot: string): ParsedJobListing[] {
  const lines = snapshot.split(/\r?\n/);
  const listIndex = lines.findIndex(line => /list "Job search results"/i.test(line));
  if (listIndex < 0) {
    throw new Error('Naukri job results were not found in the page snapshot. Check that the search page loaded and is not showing a login or verification screen.');
  }

  const listIndent = indentation(lines[listIndex]);
  const itemIndent = listIndent + 2;
  const cards: string[][] = [];
  let currentCard: string[] | undefined;

  const finishCard = (): void => {
    if (currentCard) cards.push(currentCard);
    currentCard = undefined;
  };

  for (const line of lines.slice(listIndex + 1)) {
    const lineIndent = indentation(line);
    if (lineIndent <= listIndent) {
      finishCard();
      break;
    }
    if (lineIndent === itemIndent && /^-\s+listitem\b/.test(line.trimStart())) {
      finishCard();
      currentCard = [line];
    } else if (currentCard) {
      currentCard.push(line);
    }
  }
  finishCard();

  return cards
    .map(parseJobCard)
    .filter((job): job is ParsedJobListing => Boolean(job));
}

export async function searchNaukriJobs(
  mcp: PlaywrightMcp,
  role: string,
  location: string,
): Promise<{ url: string; results: JobSearchResult[] }> {
  const url = buildNaukriSearchUrl(role, location);
  await mcp.navigate(url);
  const snapshot = await mcp.snapshot();
  const results = parseNaukriSearchResults(snapshot)
    .map(job => ({
      ...job,
      match: scoreJobListing(job.title, `${job.description}\n${job.skills.join(' ')}`, role),
    }))
    .sort((left, right) => right.match.score - left.match.score);
  return { url, results };
}
