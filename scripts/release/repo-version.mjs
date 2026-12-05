#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { isEntryPoint, listTags, nextVersion } from './versioning.mjs';

export const REPO_TAG_PREFIX = 'v';

const main = () => {
  const { values } = parseArgs({
    options: {
      head: { type: 'string' },
      repository: { type: 'string' },
    },
  });

  for (const option of ['head', 'repository']) {
    if (!values[option]) {
      throw new Error(`Missing --${option}`);
    }
  }

  const result = nextVersion({
    app: values.repository,
    tagPrefix: REPO_TAG_PREFIX,
    roots: ['.'],
    head: values.head,
    repository: values.repository,
    tags: listTags(),
  });

  process.stdout.write(`${JSON.stringify([result], null, 2)}\n`);
};

if (isEntryPoint(import.meta.url)) {
  main();
}
