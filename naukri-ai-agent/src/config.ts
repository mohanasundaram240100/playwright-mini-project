import 'dotenv/config';
import path from 'node:path';

export const config = {
  homeUrl: process.env.NAUKRI_HOME ?? 'https://www.naukri.com/',
  userDataDir: path.resolve(process.env.PLAYWRIGHT_MCP_USER_DATA_DIR ?? './.naukri-browser-profile'),
  cdpEndpoint: process.env.PLAYWRIGHT_MCP_CDP_ENDPOINT,
  targetRole: process.env.TARGET_ROLE ?? 'Automation Test Engineer',
  experience: process.env.EXPERIENCE ?? '3–5 years',
  skills: (process.env.SKILLS ?? 'TypeScript,Playwright,Java,Selenium,API Testing,Postman')
    .split(',').map(s => s.trim()).filter(Boolean),
};
