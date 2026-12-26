import type { McpTool } from '../mcp/playwrightMcp.js';

export type ApplicationField = { name: string; value: string };
export type ApplicationFieldPayload = ApplicationField & { type: 'textbox'; target?: string };

export function validateNaukriJobUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('Enter a full Naukri job listing URL.');
  }

  if (
    url.protocol !== 'https:'
    || !['naukri.com', 'www.naukri.com'].includes(url.hostname.toLowerCase())
    || !url.pathname.startsWith('/job-listings-')
    || url.username
    || url.password
  ) {
    throw new Error('Only HTTPS Naukri job listing URLs are allowed.');
  }
  return url.toString();
}

export function applicationFieldLabels(snapshot: string): string[] {
  return snapshot.split(/\r?\n/)
    .map(line => line.match(/^\s*-\s*(?:textbox|textarea) "([^"]+)"/i)?.[1])
    .filter((label): label is string => Boolean(label));
}

export function applicationFieldPayload(
  snapshot: string,
  tool: McpTool,
  fields: ApplicationField[],
): ApplicationFieldPayload[] {
  const schema = tool.inputSchema as {
    properties?: {
      fields?: {
        items?: {
          properties?: Record<string, unknown>;
          required?: string[];
        };
      };
    };
  } | undefined;
  const item = schema?.properties?.fields?.items;
  if (!item) {
    throw new Error(`The installed browser_fill_form schema has changed. Inspect tool ${tool.name} before continuing. No fields were changed.`);
  }

  const configuredNames = fields.map(field => field.name.trim().toLowerCase());
  if (new Set(configuredNames).size !== configuredNames.length) {
    throw new Error('Application field configuration contains duplicate labels. No fields were changed.');
  }

  const labels = applicationFieldLabels(snapshot);
  const needsTarget = Boolean(item.properties?.target) || item.required?.includes('target') === true;
  return fields.map(field => {
    const matches = labels.filter(label => label.trim().toLowerCase() === field.name.trim().toLowerCase());
    if (matches.length !== 1) {
      throw new Error(
        matches.length
          ? `The application form has more than one text field named "${field.name}". No fields were changed.`
          : `Could not find a text field named "${field.name}" in the application form. No fields were changed.`,
      );
    }

    const line = snapshot.split(/\r?\n/).find(candidate => {
      const label = candidate.match(/^\s*-\s*(?:textbox|textarea) "([^"]+)"/i)?.[1];
      return label?.trim().toLowerCase() === field.name.trim().toLowerCase();
    });
    const target = line?.match(/\[ref=([^\]]+)\]/)?.[1];
    if (needsTarget && !target) {
      throw new Error(`The application field "${field.name}" has no usable browser target. No fields were changed.`);
    }
    return { ...field, type: 'textbox', ...(needsTarget ? { target } : {}) };
  });
}
