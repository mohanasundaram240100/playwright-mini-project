import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const rl = readline.createInterface({ input, output });
export async function ask(question: string): Promise<string> {
  return (await rl.question(question)).trim();
}
export async function confirm(question: string): Promise<boolean> {
  return (await ask(`${question} [y/N]: `)).toLowerCase() === 'y';
}
export function closeCli(): void { rl.close(); }
