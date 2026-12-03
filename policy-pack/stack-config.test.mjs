import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { policyConfig } from './stack-config.mjs';

describe('policyConfig', () => {
  it('reads publicResources from the stack config', () => {
    const yaml =
      'config:\n  gcp:project: yankovich-acme\n  acme-pipeline:publicResources:\n    - acme-web\n';
    assert.deepEqual(policyConfig(yaml), { 'no-public-access': { publicResources: ['acme-web'] } });
  });

  it('defaults to nothing public', () => {
    assert.deepEqual(policyConfig('config:\n  gcp:project: yankovich-acme\n'), {
      'no-public-access': { publicResources: [] },
    });
  });

  it('rejects a value that is not a list of names', () => {
    assert.throws(
      () => policyConfig('config:\n  acme-pipeline:publicResources: acme-web\n'),
      /must be a list/,
    );
  });
});
