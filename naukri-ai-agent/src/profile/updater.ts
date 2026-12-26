import fs from 'node:fs/promises';
import path from 'node:path';
import type { PlaywrightMcp } from '../mcp/playwrightMcp.js';

type UpdateConfig = {
  headline: string;
  keySkills: string[];
  professionalSummary?: string;
  formLabels: { headline: string; keySkills: string; professionalSummary?: string };
  additionalSections?: Partial<Record<AdditionalSectionId, AdditionalSection>>;
  notes?: string;
};

export type AdditionalSectionId =
  | 'careerProfile'
  | 'itSkills'
  | 'employment'
  | 'projects'
  | 'personalDetails'
  | 'education';

type AdditionalSection = {
  label: string;
  fields: Array<{ name: string; value: string }>;
};

async function readUpdateConfig(): Promise<UpdateConfig> {
  const file = path.resolve('data/profile-updates.json');
  try {
    return JSON.parse(await fs.readFile(file, 'utf8')) as UpdateConfig;
  } catch {
    throw new Error('Create data/profile-updates.json by copying data/profile-updates.example.json and verifying the content.');
  }
}

export async function listAdditionalProfileSections(): Promise<Array<{ id: AdditionalSectionId; label: string }>> {
  const updates = await readUpdateConfig();
  return (Object.entries(updates.additionalSections ?? {}) as Array<[AdditionalSectionId, AdditionalSection | undefined]>)
    .filter((entry): entry is [AdditionalSectionId, AdditionalSection] =>
      Boolean(entry[1]?.label.trim() && entry[1].fields.some(field => field.name.trim() && field.value.trim())),
    )
    .map(([id, section]) => ({ id, label: section.label }));
}

export async function updateProfile(mcp: PlaywrightMcp): Promise<void> {
  const updates = await readUpdateConfig();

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

export async function updateAdditionalProfileSection(
  mcp: PlaywrightMcp,
  sectionId: AdditionalSectionId,
): Promise<void> {
  const updates = await readUpdateConfig();
  const section = updates.additionalSections?.[sectionId];
  if (!section?.fields.length) {
    throw new Error(`No fields are configured for ${sectionId}. Add truthful field names and values under additionalSections in data/profile-updates.json.`);
  }
  if (!section.label.trim() || section.fields.some(field => !field.name.trim() || !field.value.trim())) {
    throw new Error(`Every configured field in ${sectionId} must have a non-empty accessible name and verified value.`);
  }

  const snapshot = await mcp.snapshot();
  const missingFields = section.fields
    .map(field => field.name)
    .filter(name => !snapshot.includes(name));
  if (missingFields.length) {
    throw new Error(
      `The ${section.label} edit form does not appear to be open, or these configured labels are not visible: ${missingFields.join(', ')}. Open the correct Naukri section editor and match its accessible labels exactly. No fields were changed.`,
    );
  }

  console.log(`\nFilling configured text fields for ${section.label}:`);
  for (const field of section.fields) console.log(`${field.name}: ${field.value}`);
  const fields = section.fields.map(field => ({ name: field.name, type: 'textbox', value: field.value }));
  const tool = mcp.findTool(/^browser_fill_form$/);
  const schema = tool.inputSchema as { properties?: Record<string, unknown> } | undefined;
  if (!schema?.properties?.fields) {
    throw new Error(`The installed browser_fill_form schema has changed. Inspect tool ${tool.name} and adapt the fields payload. No changes were made.`);
  }
  console.log(await mcp.call(/^browser_fill_form$/, { fields }));
  console.log('\nFields were filled. Review them and save manually on Naukri. Dropdowns and other non-text controls are not automated.');
}
