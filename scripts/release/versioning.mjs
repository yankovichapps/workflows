/**
 * A next-version result:
 *
 *   { app, tagPrefix, lastTag, lastVersion, bump, version, tag, notes }
 *
 * where `bump`, `version`, `tag` and `notes` are null when no commit since the
 * last tag requires a release.
 */
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SEMVER_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;
const SUBJECT_PATTERN =
  /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<breaking>!)?: (?<description>.+)$/i;
const BREAKING_FOOTER_PATTERN = /^BREAKING[ -]CHANGE: /m;

const BUMP_RANK = { major: 3, minor: 2, patch: 1 };
const BUMP_BY_TYPE = { feat: 'minor', fix: 'patch', perf: 'patch' };

const NOTE_SECTIONS = [
  { title: '⚠️ Breaking changes', matches: (commit) => commit.breaking },
  { title: '✨ Features', matches: (commit) => commit.type === 'feat' },
  { title: '🐛 Fixes', matches: (commit) => commit.type === 'fix' },
  { title: '⚡ Performance', matches: (commit) => commit.type === 'perf' },
];

/** `3.9.0` → `[3, 9, 0]`, or null when it is not a plain `x.y.z` version. */
export const parseVersion = (version) => {
  const match = SEMVER_PATTERN.exec(version);

  return match ? match.slice(1, 4).map(Number) : null;
};

export const compareVersions = (left, right) => {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }

  return 0;
};

/** The highest `<prefix>x.y.z` tag, ignoring tags that are not plain versions. */
export const pickLatestTag = (prefix, tags) => {
  let latest = null;

  for (const tag of tags) {
    if (!tag.startsWith(prefix)) {
      continue;
    }

    const version = parseVersion(tag.slice(prefix.length));

    if (version && (!latest || compareVersions(version, latest.version) > 0)) {
      latest = { tag, version };
    }
  }

  return latest;
};

/** A conventional commit, or null for subjects that do not follow the format. */
export const parseCommit = ({ sha, subject, body = '' }) => {
  const match = SUBJECT_PATTERN.exec(subject.trim());

  if (!match) {
    return null;
  }

  const { type, scope, breaking, description } = match.groups;

  return {
    sha,
    type: type.toLowerCase(),
    scope: scope || null,
    description,
    breaking: Boolean(breaking) || BREAKING_FOOTER_PATTERN.test(body),
  };
};

/** The strongest bump the commits require, or null when none needs a release. */
export const requiredBump = (commits) => {
  let bump = null;

  for (const commit of commits) {
    const commitBump = commit.breaking ? 'major' : BUMP_BY_TYPE[commit.type];

    if (commitBump && (!bump || BUMP_RANK[commitBump] > BUMP_RANK[bump])) {
      bump = commitBump;
    }
  }

  return bump;
};

export const bumpVersion = ([major, minor, patch], bump) => {
  switch (bump) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
    default:
      throw new Error(`Unknown bump: ${bump}`);
  }
};

const formatCommit = (commit) => {
  const scope = commit.scope ? `**${commit.scope}:** ` : '';

  return `- ${scope}${commit.description} (${commit.sha.slice(0, 7)})`;
};

export const renderNotes = ({ commits, repository, fromTag, toSha }) => {
  const lines = [];
  const listed = new Set();

  for (const section of NOTE_SECTIONS) {
    const sectionCommits = commits.filter(
      (commit) => !listed.has(commit) && section.matches(commit),
    );

    if (sectionCommits.length > 0) {
      lines.push(`## ${section.title}`, '', ...sectionCommits.map(formatCommit), '');
      sectionCommits.forEach((commit) => listed.add(commit));
    }
  }

  const otherCommits = commits.filter((commit) => !listed.has(commit));

  if (otherCommits.length > 0) {
    lines.push(
      '<details>',
      '<summary>Other changes</summary>',
      '',
      ...otherCommits.map(formatCommit),
      '',
      '</details>',
      '',
    );
  }

  lines.push(
    `**Full changelog:** https://github.com/${repository}/compare/${fromTag}...${toSha}`,
  );

  return `${lines.join('\n')}\n`;
};

const git = (args) => execFileSync('git', args, { encoding: 'utf8' });

const readCommits = (fromTag, head, roots) => {
  // A root of "." means the project spans the whole repository
  const paths = roots.includes('.') ? [] : ['--', ...roots];
  const log = git([
    'log',
    '--no-merges',
    '--format=%H%x1f%s%x1f%b%x1e',
    `${fromTag}..${head}`,
    ...paths,
  ]);

  return log
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [sha, subject, body] = entry.split('\x1f');

      return { sha, subject, body };
    });
};

export const nextVersion = ({ app, tagPrefix, roots, head, repository, tags }) => {
  const latest = pickLatestTag(tagPrefix, tags);

  if (!latest) {
    throw new Error(
      `No release tag "${tagPrefix}x.y.z" found. Tag the commit of the current release ` +
        `once, e.g. "git tag ${tagPrefix}1.0.0 <sha> && git push origin ${tagPrefix}1.0.0".`,
    );
  }

  const commits = readCommits(latest.tag, head, roots)
    .map(parseCommit)
    .filter(Boolean);
  const bump = requiredBump(commits);
  const result = {
    app,
    tagPrefix,
    lastTag: latest.tag,
    lastVersion: latest.version.join('.'),
    bump,
    version: null,
    tag: null,
    notes: null,
  };

  if (!bump) {
    return result;
  }

  const version = bumpVersion(latest.version, bump);

  return {
    ...result,
    version,
    tag: `${tagPrefix}${version}`,
    notes: renderNotes({ commits, repository, fromTag: latest.tag, toSha: head }),
  };
};

export const listTags = () => git(['tag', '--list']).split('\n').filter(Boolean);

export const isEntryPoint = (moduleUrl) =>
  Boolean(process.argv[1]) && pathToFileURL(realpathSync(process.argv[1])).href === moduleUrl;
