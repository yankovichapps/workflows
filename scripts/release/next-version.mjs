#!/usr/bin/env node
/**
 * Next release version per app of an Nx monorepo, from the conventional commits
 * since the app's last `<app>@<semver>` tag.
 *
 * A commit counts for an app when it touches the app's folder or the folder of
 * any project the app depends on (Nx project graph). The result is printed as
 * JSON, one entry per app (see versioning.mjs).
 *
 * Usage:
 *   node next-version.mjs --apps '["keep-an-eye"]' --graph graph.json \
 *     --head <sha> --repository owner/repo
 */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { isEntryPoint, listTags, nextVersion } from './versioning.mjs';

/**
 * Folders of the app and of every project it depends on, directly or not.
 * Expects the output of `nx graph --file=graph.json`.
 */
export const dependencyRoots = (projectGraph, app) => {
  const { nodes, dependencies } = projectGraph.graph;

  if (!nodes[app]) {
    throw new Error(`Project "${app}" not found in the Nx project graph`);
  }

  const visited = new Set();
  const queue = [app];

  while (queue.length > 0) {
    const project = queue.shift();

    if (visited.has(project)) {
      continue;
    }

    visited.add(project);

    for (const { target } of dependencies[project] ?? []) {
      // External nodes (npm packages) are not part of `nodes`
      if (nodes[target] && !visited.has(target)) {
        queue.push(target);
      }
    }
  }

  return [...visited].map((project) => nodes[project].data.root).sort();
};

const main = () => {
  const { values } = parseArgs({
    options: {
      apps: { type: 'string' },
      graph: { type: 'string' },
      head: { type: 'string' },
      repository: { type: 'string' },
    },
  });

  for (const option of ['apps', 'graph', 'head', 'repository']) {
    if (!values[option]) {
      throw new Error(`Missing --${option}`);
    }
  }

  const projectGraph = JSON.parse(readFileSync(values.graph, 'utf8'));
  const tags = listTags();
  const results = JSON.parse(values.apps).map((app) =>
    nextVersion({
      app,
      tagPrefix: `${app}@`,
      roots: dependencyRoots(projectGraph, app),
      head: values.head,
      repository: values.repository,
      tags,
    }),
  );

  process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
};

if (isEntryPoint(import.meta.url)) {
  main();
}
