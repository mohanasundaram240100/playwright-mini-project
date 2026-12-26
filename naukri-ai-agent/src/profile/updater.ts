import fs from 'node:fs/promises';
import path from 'node:path';
import type { PlaywrightMcp } from '../mcp/playwrightMcp.js';

type UpdateConfig = {
  headline: string;
  keySkills: string[];
  professionalSummary?: string;
  formLabels: { headline: string; keySkills: string; professionalSummary?: string };
  notes?: string;
};

export async function updateProfile(mcp: PlaywrightMcp): Promise<void> {
  const file = path.resolve('data/profile-updates.json');
  let updates: UpdateConfig;
  try { updates = JSON.parse(await fs.readFile(file, 'utf8')) as UpdateConfig; }
  catch { throw new Error('Create data/profile-updates.json by copying data/profile-updates.example.json and verifying the content.'); }

  console.log('\nProposed profile edits:');
  console.log(`Headline field (${updates.formLabels.headline}): ${updates.headline}`);
  console.log(`Key skills field (${updates.formLabels.keySkills}): ${updates.keySkills.join(', ')}`);
  if (updates.professionalSummary?.trim() && updates.formLabels.professionalSummary?.trim()) {
    console.log(`Profile summary field (${updates.formLabels.professionalSummary}): ${updates.professionalSummary}`);
  }
  console.log('\nOnly use facts and skills that accurately describe your work. The field labels must match the visible form labels on Naukri.');
  console.log('Applying the configured values to the matching fields now.');

  const fields = [
    { name: updates.formLabels.headline, type: 'textbox', value: updates.headline },
    { name: updates.formLabels.keySkills, type: 'textbox', value: updates.keySkills.join(', ') },
  ];
  if (updates.professionalSummary?.trim() && updates.formLabels.professionalSummary?.trim()) {
    fields.push({ name: updates.formLabels.professionalSummary, type: 'textbox', value: updates.professionalSummary });
  }
  const tool = mcp.findTool(/^browser_fill_form$/);
  const schema = tool.inputSchema as { properties?: Record<string, unknown> } | undefined;
  if (!schema?.properties?.fields) {
    throw new Error(`The installed browser_fill_form schema has changed. Inspect tool ${tool.name} and adapt the fields payload. No changes were made.`);
  }
  const response = await mcp.call(/^browser_fill_form$/, { fields });
  console.log(response);
  console.log('\nFields were filled. Inspect the values and click Save/Update on Naukri yourself; this starter deliberately does not guess a changing site-specific save control.');
}
