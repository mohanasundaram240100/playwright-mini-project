import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNaukriSearchUrl, parseNaukriSearchResults } from '../../src/jobs/search.js';

test('builds a Naukri search URL from role and city', () => {
  assert.equal(
    buildNaukriSearchUrl('QA Automation Engineer', 'Chennai'),
    'https://www.naukri.com/qa-automation-engineer-jobs-in-chennai',
  );
});

test('parses listing details from the visible Naukri results list', () => {
  const snapshot = `- generic [ref=e1]:
  - main [ref=e2]:
    - list "Job search results" [ref=e3]:
      - listitem [ref=e4]:
        - heading [level=2] [ref=e5]:
          - link "QA Engineer (Automation)" [ref=e6] [cursor=pointer]:
            - /url: /job-listings-qa-engineer-automation-example-chennai-4-to-5-years-123
        - link "Posted by Example Consulting" [ref=e7] [cursor=pointer]:
          - /url: /example-consulting
        - generic [ref=e8]:
          - generic "4-5 Yrs" [ref=e9]
        - generic [ref=e10]:
          - generic "12-14 Lacs PA" [ref=e11]
        - generic [ref=e12]:
          - generic "Chennai" [ref=e13]
        - generic [ref=e14]:  API testing with Postman and Java automation
        - list [ref=e15]:
          - listitem [ref=e16]: Postman
          - listitem [ref=e17]: Java
        - generic [ref=e18]: 2 weeks ago
      - listitem [ref=e19]:
        - heading [level=2] [ref=e20]:
          - link "Automation QA Engineer" [ref=e21] [cursor=pointer]:
            - /url: /job-listings-automation-qa-engineer-example-chennai-3-to-6-years-456
        - link "Example QA" [ref=e22] [cursor=pointer]:
          - /url: /example-qa
        - generic [ref=e23]:
          - generic "3-6 Yrs" [ref=e24]
        - generic [ref=e25]:
          - generic "Chennai" [ref=e26]
        - generic [ref=e27]:  Selenium and Playwright test automation
      - navigation "Pagination" [ref=e28]:`;

  const jobs = parseNaukriSearchResults(snapshot);
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs[0], {
    title: 'QA Engineer (Automation)',
    company: 'Example Consulting',
    location: 'Chennai',
    experience: '4-5 Yrs',
    salary: '12-14 Lacs PA',
    posted: '2 weeks ago',
    description: 'API testing with Postman and Java automation',
    skills: ['Postman', 'Java'],
    url: 'https://www.naukri.com/job-listings-qa-engineer-automation-example-chennai-4-to-5-years-123',
  });
  assert.equal(jobs[1].title, 'Automation QA Engineer');
});

test('returns no results when the search result list is empty', () => {
  assert.deepEqual(parseNaukriSearchResults('- list "Job search results" [ref=e1]:\n  - navigation "Pagination" [ref=e2]'), []);
});

test('reports when the snapshot is not a Naukri results page', () => {
  assert.throws(() => parseNaukriSearchResults('- generic [ref=e1]: Login'), /job results were not found/i);
});
