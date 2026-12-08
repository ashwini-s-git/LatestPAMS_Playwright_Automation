// support/env.ts
// Loads environment config. Import this before reading process.env.
// Select ENV=qa|uat (default qa).
// Precedence: real process env (CI/Azure, shell BASE_URL override) > .env.
import dotenv from 'dotenv';

export const SUPPORTED_ENVS = ['qa', 'uat'] as const;
export type EnvName = (typeof SUPPORTED_ENVS)[number];

export function parseEnv(env: string): EnvName {
  const value = env.toLowerCase();
  if (!(SUPPORTED_ENVS as readonly string[]).includes(value)) {
    throw new Error(`Unsupported ENV "${env}". Supported: ${SUPPORTED_ENVS.join(', ')}.`);
  }
  return value as EnvName;
}

dotenv.config({ quiet: true });
export const ENV_NAME = parseEnv(process.env.ENV ?? 'qa');
process.env.ENV = ENV_NAME;
