import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { parse } from 'yaml';

export const policyConfig = (stackConfigYaml) => {
  const config = parse(stackConfigYaml)?.config ?? {};
  const keys = Object.keys(config).filter((key) => key.endsWith(':publicResources'));
  if (keys.length > 1) throw new Error(`More than one publicResources key: ${keys.join(', ')}`);
  const publicResources = keys.length === 1 ? config[keys[0]] : [];
  if (
    !Array.isArray(publicResources) ||
    !publicResources.every((name) => typeof name === 'string')
  ) {
    throw new Error(`${keys[0]} must be a list of Cloud Run service or bucket names`);
  }
  return { 'no-public-access': { publicResources } };
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [stackConfigPath, outPath] = process.argv.slice(2);
  if (!stackConfigPath || !outPath) {
    throw new Error('Usage: node stack-config.mjs <stack config file> <policy config output file>');
  }
  writeFileSync(
    outPath,
    JSON.stringify(policyConfig(readFileSync(stackConfigPath, 'utf8')), null, 2),
  );
}
