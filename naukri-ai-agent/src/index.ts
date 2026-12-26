import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { PlaywrightMcp } from './mcp/playwrightMcp.js';
import { analyzeProfile, renderReport } from './profile/analyzer.js';
import {
  listAdditionalProfileSections,
  updateAdditionalProfileSection,
  updateProfile,
  fillConfiguredApplicationFields,
} from './profile/updater.js';
import { scoreJobListing } from './jobs/matcher.js';
import { searchNaukriJobs } from './jobs/search.js';
import { validateNaukriJobUrl } from './jobs/application.js';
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
      console.log('5. Assist with an application (you click Apply and Submit)');
      console.log('6. Show available browser tools');
      console.log('7. Fill configured fields in another profile section');
      console.log('8. Search Naukri jobs by role and location');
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
        const url = validateNaukriJobUrl(await ask('Naukri job listing URL: '));
        console.log(`\nApplication assistance\nRole: ${title || 'Not specified'}\nURL: ${url}\nTarget: ${config.targetRole} (${config.experience})`);
        console.log('\nOpen this URL in the visible browser, verify the listing, then click Apply yourself. Complete OTP/CAPTCHA manually if requested.');
        if (!await confirm('Is the correct application form now open?')) continue;
        const filledFields = await fillConfiguredApplicationFields(mcp);
        if (filledFields.length) console.log(`Filled configured fields: ${filledFields.join(', ')}`);
        console.log('\nReview every answer and any required declarations. The agent will not click Submit.');
        await ask('Press Enter after your review; submit manually on Naukri when ready: ');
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
      } else if (choice === '8') {
        const roleInput = await ask(`Job role [${config.targetRole}]: `);
        const role = roleInput || config.targetRole;
        const location = await ask('Location/city: ');
        if (!location) {
          console.log('A location is required to search.');
          continue;
        }

        const { url, results } = await searchNaukriJobs(mcp, role, location);
        console.log(`\nSearch: ${url}`);
        if (!results.length) {
          console.log('No listings were found on the first results page.');
          continue;
        }
        console.log(`Showing up to 10 of ${results.length} first-page results, ranked by the configured skill-match heuristic.`);
        results.slice(0, 10).forEach((job, index) => {
          console.log(`\n${index + 1}. ${job.title} — ${job.company} (${job.match.score}% match)`);
          console.log(`   Experience: ${job.experience} | Location: ${job.location} | Salary: ${job.salary} | Posted: ${job.posted}`);
          console.log(`   Matching configured skills: ${job.match.matchedSkills.join(', ') || 'None found in listing text'}`);
          console.log(`   ${job.url}`);
        });
        console.log('\nReview each job description and requirements yourself. This search does not apply or submit anything.');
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
