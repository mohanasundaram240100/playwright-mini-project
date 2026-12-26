# Naukri AI Agent (TypeScript + Playwright MCP)

A local starter project for profile analysis, resume/profile keyword comparison, approved profile-field filling, and job-listing relevance scoring for an Automation Test Engineer with 3–5 years' experience.

## Important scope and safety

- This project uses Microsoft's Playwright MCP server through the official MCP TypeScript client.
- It does **not** log in using stored passwords. Log in yourself in the visible browser; OTP/CAPTCHA must be completed manually.
- The profile analyzer is a transparent keyword-based baseline, not an LLM recruiter score. It does not invent employment history, salary, notice period, project achievements or skills.
- Configured headline and key-skills fields, plus the profile summary when configured, are filled automatically. You must inspect the filled values and click Save/Update on Naukri yourself; the starter does not guess a site-specific save control. Accessible field labels can change; configure them in `data/profile-updates.json`.
- Job matching scores the job text you paste. This starter does not crawl/search Naukri or bypass bot controls.
- Applications are **not submitted automatically**. The application step is deliberately a review checkpoint; inspect each listing and all application answers and submit manually. This meets the approval-before-application requirement conservatively.
- Use the service in line with Naukri's terms and applicable policies. Do not evade CAPTCHA, rate limits, access controls or anti-bot protections.

## Requirements

- Node.js 20 or later
- npm
- Chrome/Chromium support on your OS
- Network access for the first `npx` run to download `@playwright/mcp`

## Setup

```bash
cd naukri-ai-agent
npm install
cp .env.example .env
cp data/profile-updates.example.json data/profile-updates.json
```

Edit `data/profile-updates.json` before running. Verify the headline, skills and summary are truthful. `formLabels` must match the labels visible on the current Naukri profile edit form. Do not add skills you cannot substantiate.

To fill other profile sections, add each field under the matching `additionalSections` entry in `data/profile-updates.json`, using the exact accessible field label and a verified value, for example:

```json
"careerProfile": {
  "label": "Career profile",
  "fields": [
    { "name": "Desired job title", "value": "Automation Test Engineer" }
  ]
}
```

In the agent menu, choose **7**, select a configured section, and open that section's edit form in Naukri first. The agent checks that configured labels are visible before filling text fields. Review all values and save manually. Dropdowns and other non-text controls must be updated manually.

Optional: create `resume.txt` containing the text of your resume. Do not place passwords, OTPs, government IDs or other secrets in this file.

## Run

```bash
npm run dev
```

The first run launches a visible browser and starts the Playwright MCP server. Log in manually. The MCP browser profile is stored under `.naukri-browser-profile` by default, so the login session can persist locally. Keep this directory private; it contains session data. Do not commit it or share it. One MCP browser process should use a given profile directory at a time.

To attach to an already running Chrome instance, set `PLAYWRIGHT_MCP_CDP_ENDPOINT` to its loopback DevTools URL, such as `http://127.0.0.1:9223`. The agent connects to that browser instead of starting another one.

Menu:

1. Open Naukri home.
2. Navigate to your profile manually, capture the current page snapshot, and run the keyword analysis. Reports are written to `reports/`.
3. Fill the configured headline, key-skills and summary fields. The form is not saved automatically; inspect and save manually.
4. Paste a job title and description to calculate a transparent skill-match score.
5. Review a potential application. No application is submitted by this starter.
6. List MCP browser tools available in the installed server version.

## Build

```bash
npm run check
npm run build
npm start
```

## Connect the MCP server from an IDE instead

If your editor supports MCP, this minimal configuration starts the same server with a persistent profile:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@latest",
        "--user-data-dir=./.naukri-browser-profile"
      ]
    }
  }
}
```

Do not run the IDE server and this CLI against the same profile directory at the same time.

## How the score works

The initial analyzer checks whether configured skills occur in the current page snapshot or optional resume text. Job match is a simple weighted score: up to 85 points for the configured skills found in the job text and 15 points if the target-role phrase appears. It is a screening aid only; review responsibilities, seniority, location, salary, shift, employment type and required experience yourself.

## Troubleshooting

- **MCP server not found / npm prompt:** check Node/npm versions and internet access; try `npx -y @playwright/mcp@latest` in a terminal.
- **Login not retained:** ensure the same project working directory and `PLAYWRIGHT_MCP_USER_DATA_DIR` are used each time. Do not open the same profile in two MCP processes simultaneously.
- **Fill form cannot find labels:** inspect the current page snapshot and change `formLabels` to the exact accessible field labels. The Naukri UI may change over time.
- **No profile data in report:** make sure you are logged in and have navigated to your profile before selecting option 2.

## References

- Playwright MCP: https://github.com/microsoft/playwright-mcp
- Playwright MCP profile/state: https://playwright.dev/mcp/configuration/user-profile
- MCP TypeScript SDK: https://github.com/modelcontextprotocol/typescript-sdk
