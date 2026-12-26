import { config } from '../config.js';

export type JobMatch = { title: string; score: number; matchedSkills: string[]; missingSkills: string[]; rationale: string };

export function scoreJobListing(title: string, description: string, targetRole = config.targetRole): JobMatch {
  const text = `${title}\n${description}`.toLowerCase();
  const matchedSkills = config.skills.filter(s => text.includes(s.toLowerCase()));
  const missingSkills = config.skills.filter(s => !matchedSkills.includes(s));
  const skillScore = matchedSkills.length / Math.max(config.skills.length, 1);
  const roleMatch = title.toLowerCase().includes(targetRole.toLowerCase()) || description.toLowerCase().includes(targetRole.toLowerCase());
  const score = Math.round(Math.min(100, skillScore * 85 + (roleMatch ? 15 : 0)));
  return { title, score, matchedSkills, missingSkills, rationale: roleMatch ? 'Target role appears in the listing.' : 'Target role phrase was not found; review title and responsibilities.' };
}
