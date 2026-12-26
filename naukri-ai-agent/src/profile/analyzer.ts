import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

export type Analysis = {
  targetRole: string;
  experience: string;
  matchedSkills: string[];
  missingSkills: string[];
  keywordCoverage: number;
  evidence: string[];
  recommendations: string[];
  pageText: string;
  resumeText: string;
};

function uniqueTerms(text: string, terms: string[]): string[] {
  const normalized = text.toLowerCase();
  return terms.filter(term => normalized.includes(term.toLowerCase()));
}

export async function analyzeProfile(pageSnapshot: string, resumePath?: string): Promise<Analysis> {
  let resumeText = '';
  if (resumePath) resumeText = await fs.readFile(path.resolve(resumePath), 'utf8');
  const combined = `${pageSnapshot}\n${resumeText}`;
  const matchedSkills = uniqueTerms(combined, config.skills);
  const missingSkills = config.skills.filter(s => !matchedSkills.includes(s));
  const keywordCoverage = Math.round((matchedSkills.length / Math.max(config.skills.length, 1)) * 100);
  const evidence: string[] = [];
  if (pageSnapshot.toLowerCase().includes('profile')) evidence.push('The current page snapshot contains profile-related content.');
  if (resumeText) evidence.push('A resume text file was included in the comparison.');
  if (matchedSkills.length) evidence.push(`Found configured skill keywords: ${matchedSkills.join(', ')}.`);
  const recommendations: string[] = [];
  if (!pageSnapshot.toLowerCase().includes(config.targetRole.toLowerCase())) recommendations.push(`Check that your headline/profile clearly states “${config.targetRole}”.`);
  if (missingSkills.length) recommendations.push(`Review whether these skills genuinely apply to your experience, then add them if accurate: ${missingSkills.join(', ')}.`);
  if (!resumeText) recommendations.push('Add a plain-text resume file (for example ./resume.txt) to compare resume content with the profile.');
  recommendations.push('Ensure each skill is supported by a project, responsibility or work example; do not add keywords solely to increase search visibility.');
  recommendations.push('Confirm employment dates, years of experience, salary and notice period manually before changing them.');
  return { targetRole: config.targetRole, experience: config.experience, matchedSkills, missingSkills, keywordCoverage, evidence, recommendations, pageText: pageSnapshot, resumeText };
}

export function renderReport(a: Analysis): string {
  return [
    '# Naukri profile analysis', '',
    `- Target role: ${a.targetRole}`,
    `- Experience target: ${a.experience}`,
    `- Configured-skill keyword coverage: ${a.keywordCoverage}%`,
    `- Skills found: ${a.matchedSkills.join(', ') || 'None'}`,
    `- Skills not found: ${a.missingSkills.join(', ') || 'None'}`, '',
    '## Evidence', ...a.evidence.map(x => `- ${x}`), '',
    '## Recommendations', ...a.recommendations.map(x => `- ${x}`), '',
    '> This is a keyword-based first-pass analysis, not a recruiter score or guarantee of interview selection. Verify all recommendations against your real experience.'
  ].join('\n');
}
