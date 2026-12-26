import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applicationFieldLabels,
  applicationFieldPayload,
  validateNaukriJobUrl,
} from '../../src/jobs/application.js';

test('accepts only HTTPS Naukri job listing URLs', () => {
  assert.equal(
    validateNaukriJobUrl('https://www.naukri.com/job-listings-qa-engineer-example-123'),
    'https://www.naukri.com/job-listings-qa-engineer-example-123',
  );
  assert.throws(() => validateNaukriJobUrl('https://example.com/job-listings-test'), /Only HTTPS Naukri/);
  assert.throws(() => validateNaukriJobUrl('https://www.naukri.com/jobs-in-chennai'), /Only HTTPS Naukri/);
});

test('matches configured application fields by exact visible label', () => {
  const snapshot = `- textbox "Notice period" [active] [ref=e1]
- textarea "Cover letter" [ref=e2]
- textbox "Notice period comments" [ref=e3]`;
  const fields = [
    { name: 'Notice period', value: '30 days' },
    { name: 'Cover letter', value: 'Verified text' },
  ];
  const tool = {
    name: 'browser_fill_form',
    inputSchema: {
      properties: {
        fields: { items: { properties: { target: {} }, required: ['target'] } },
      },
    },
  };

  assert.deepEqual(applicationFieldLabels(snapshot), ['Notice period', 'Cover letter', 'Notice period comments']);
  assert.deepEqual(applicationFieldPayload(snapshot, tool, fields), [
    { ...fields[0], type: 'textbox', target: 'e1' },
    { ...fields[1], type: 'textbox', target: 'e2' },
  ]);
});

test('does not fill missing or ambiguous application fields', () => {
  const tool = {
    name: 'browser_fill_form',
    inputSchema: {
      properties: {
        fields: { items: { properties: { target: {} }, required: ['target'] } },
      },
    },
  };
  assert.throws(
    () => applicationFieldPayload('- textbox "Other" [ref=e1]', tool, [{ name: 'Notice period', value: '30 days' }]),
    /Could not find a text field.*No fields were changed/,
  );
  assert.throws(
    () => applicationFieldPayload('- textbox "Notice period" [ref=e1]\n- textbox "Notice period" [ref=e2]', tool, [{ name: 'Notice period', value: '30 days' }]),
    /more than one.*No fields were changed/,
  );
  assert.throws(
    () => applicationFieldPayload('- textbox "Notice period" [ref=e1]', tool, [
      { name: 'Notice period', value: '30 days' },
      { name: ' notice period ', value: '45 days' },
    ]),
    /configuration contains duplicate labels.*No fields were changed/,
  );
});
