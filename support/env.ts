// support/env.ts
// Loads environment config. Import this before reading process.env.
// Select ENV=dev|qa|uat (default qa).
// Precedence: real process env (CI/Azure, shell BASE_URL override) > selected env file > .env.
import dotenv from 'dotenv';
import path from 'path';

export const SUPPORTED_ENVS = ['dev', 'qa', 'uat'] as const;
export type EnvName = (typeof SUPPORTED_ENVS)[number];

export function parseEnv(env: string): EnvName {
  const value = env.toLowerCase();
  if (!(SUPPORTED_ENVS as readonly string[]).includes(value)) {
    throw new Error(`Unsupported ENV "${env}". Supported: ${SUPPORTED_ENVS.join(', ')}.`);
  }
  return value as EnvName;
}

const explicitBaseUrl = process.env.BASE_URL;
const explicitAllowedHosts = process.env.ALLOWED_HOSTS;

dotenv.config({ quiet: true });
export const ENV_NAME = parseEnv(process.env.ENV ?? 'dev');
process.env.ENV = ENV_NAME;

const environmentFile = path.resolve(__dirname, '..', 'config', 'environments', 'PAMS', `${ENV_NAME}.env`);
dotenv.config({ path: environmentFile, quiet: true, override: true });

if (explicitBaseUrl !== undefined) process.env.BASE_URL = explicitBaseUrl;
if (explicitAllowedHosts !== undefined) process.env.ALLOWED_HOSTS = explicitAllowedHosts;
