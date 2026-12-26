import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { PlaywrightMcp } from './mcp/playwrightMcp.js';
import { analyzeProfile, renderReport } from './profile/analyzer.js';
import {
  listAdditionalProfileSections,
  updateAdditionalProfileSection,
  updateProfile,
} from './profile/updater.js';
import { scoreJobListing } from './jobs/matcher.js';
import { ask, confirm, closeCli } from './utils/cli.js';

async function saveReport(text: string, name: string): Promise<void> {
  await fs.mkdir('reports', { recursive: true });
  const file = path.resolve('reports', name);
  await fs.writeFile(file, text, 'utf8');
  console.log(`Saved: ${file}`);
}

async function main(): Promise<void> {
  const mcp = new PlaywrightMcp();
  try {
    console.log('Starting Playwright MCP. A browser window should open.');
    await mcp.connect();
    console.log('\nIf this is the first run, log in to Naukri manually in the opened browser. Complete OTP/CAPTCHA yourself.');
    console.log('Persistent profile directory:', config.userDataDir);
    let snapshot = '';

    while (true) {
      console.log('\n=== Naukri AI Agent ===');
      console.log('1. Open Naukri home');
      console.log('2. Capture current page and analyze profile');
      console.log('3. Fill configured headline, key skills and profile summary');
      console.log('4. Score a job listing (paste title and description)');
      console.log('5. Prepare an application (approval required; no auto-submit)');
      console.log('6. Show available browser tools');
      console.log('7. Fill configured fields in another profile section');
      console.log('0. Exit');
      const choice = await ask('Choose: ');

      if (choice === '0') break;
      if (choice === '1') {
        console.log(await mcp.navigate(config.homeUrl));
        console.log('\nLog in manually if needed, then navigate to your profile page.');
      } else if (choice === '2') {
        snapshot = await mcp.snapshot();
        console.log(snapshot.slice(0, 12000));
        const resumePath = await ask('Resume text file path (Enter to skip): ');
        const analysis = await analyzeProfile(snapshot, resumePath || undefined);
        const report = renderReport(analysis);
        console.log('\n' + report);
        await saveReport(report, 'profile-analysis.md');
        await saveReport(JSON.stringify(analysis, null, 2), 'profile-analysis.json');
      } else if (choice === '3') {
        if (!snapshot) snapshot = await mcp.snapshot();
        await updateProfile(mcp);
        console.log('\nTake a fresh snapshot and verify every field before saving on the website.');
      } else if (choice === '4') {
        const title = await ask('Job title: ');
        const description = await ask('Paste job description: ');
        const result = scoreJobListing(title, description);
        console.log(JSON.stringify(result, null, 2));
      } else if (choice === '5') {
        const title = await ask('Job title and company: ');
        const url = await ask('Job URL (optional): ');
        console.log(`\nApplication review\nRole: ${title}\nURL: ${url || 'not supplied'}\nTarget: ${config.targetRole} (${config.experience})`);
        console.log('This starter does not click Apply or submit forms automatically.');
        if (await confirm('Have you reviewed the listing and want to proceed manually in the browser?')) {
          console.log('Navigate to the listing in the browser, inspect the application questions, and submit only after checking every answer.');
        }
      } else if (choice === '6') {
        console.log(mcp.listTools().map(t => `${t.name}: ${t.description ?? ''}`).join('\n'));
      } else if (choice === '7') {
        const sections = await listAdditionalProfileSections();
        if (!sections.length) {
          console.log('No additional sections have configured fields. Add section field names and truthful values to data/profile-updates.json first.');
          continue;
        }
        console.log('\nOpen the matching Naukri section editor in the browser before continuing.');
        sections.forEach((section, index) => console.log(`${index + 1}. ${section.label}`));
        const selected = Number(await ask('Section number: '));
        if (!Number.isInteger(selected) || selected < 1 || selected > sections.length) {
          console.log('Invalid section number.');
          continue;
        }
        await updateAdditionalProfileSection(mcp, sections[selected - 1].id);
      } else {
        console.log('Unknown option.');
      }
    }
  } finally {
    await mcp.close().catch(() => undefined);
    closeCli();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
