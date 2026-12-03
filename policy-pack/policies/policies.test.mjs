import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { labels } from './labels.mjs';
import { noBroadWifBindings } from './no-broad-wif-bindings.mjs';
import { noProjectRolesForProductServiceAccounts } from './no-project-roles-for-product-service-accounts.mjs';
import { noPublicAccess } from './no-public-access.mjs';
import { noSecretValuesInCode } from './no-secret-values-in-code.mjs';
import { statefulIsProtected } from './stateful-is-protected.mjs';

const violations = (
  policy,
  { type, props = {}, name = 'r', project = 'acme-pipeline', protect = false, config = {} },
) => {
  const found = [];
  policy.validateResource(
    {
      type,
      props,
      name,
      urn: `urn:pulumi:prod::${project}::${type}::${name}`,
      opts: { protect },
      getConfig: () => config,
    },
    (message) => found.push(message),
  );
  return found;
};

const POOL =
  'principalSet://iam.googleapis.com/projects/123/locations/global/workloadIdentityPools/github-actions-pool';

describe('no-public-access', () => {
  const config = { publicResources: ['acme-web', 'acme-assets'] };

  it('allows a listed Cloud Run service to disable invoker IAM', () => {
    const type = 'gcp:cloudrunv2/service:Service';
    assert.deepEqual(
      violations(noPublicAccess, {
        type,
        props: { name: 'acme-web', invokerIamDisabled: true },
        config,
      }),
      [],
    );
    assert.equal(
      violations(noPublicAccess, {
        type,
        props: { name: 'acme-api', invokerIamDisabled: true },
        config,
      }).length,
      1,
    );
  });

  it('allows allUsers only on a listed Cloud Run service or bucket', () => {
    const member = 'allUsers';
    const role = 'roles/run.invoker';
    assert.deepEqual(
      violations(noPublicAccess, {
        type: 'gcp:cloudrunv2/serviceIamMember:ServiceIamMember',
        props: { name: 'projects/p/locations/l/services/acme-web', role, member },
        config,
      }),
      [],
    );
    assert.deepEqual(
      violations(noPublicAccess, {
        type: 'gcp:cloudrun/iamMember:IamMember',
        props: { service: 'acme-web', role, member },
        config,
      }),
      [],
    );
    assert.deepEqual(
      violations(noPublicAccess, {
        type: 'gcp:storage/bucketIAMMember:BucketIAMMember',
        props: { bucket: 'b/acme-assets', role: 'roles/storage.objectViewer', member },
        config,
      }),
      [],
    );
    assert.equal(
      violations(noPublicAccess, {
        type: 'gcp:storage/bucketIAMBinding:BucketIAMBinding',
        props: {
          bucket: 'acme-backups',
          role: 'roles/storage.objectViewer',
          members: ['allAuthenticatedUsers'],
        },
        config,
      }).length,
      1,
    );
  });

  it('allows a listed resource only its public role', () => {
    assert.equal(
      violations(noPublicAccess, {
        type: 'gcp:cloudrunv2/serviceIamMember:ServiceIamMember',
        props: { name: 'acme-web', role: 'roles/run.admin', member: 'allUsers' },
        config,
      }).length,
      1,
    );
    assert.equal(
      violations(noPublicAccess, {
        type: 'gcp:storage/bucketIAMMember:BucketIAMMember',
        props: { bucket: 'acme-assets', role: 'roles/storage.objectAdmin', member: 'allUsers' },
        config,
      }).length,
      1,
    );
  });

  it('checks the invoker annotation of a v1 Cloud Run service', () => {
    const type = 'gcp:cloudrun/service:Service';
    const metadata = { annotations: { 'run.googleapis.com/invoker-iam-disabled': 'true' } };
    assert.deepEqual(
      violations(noPublicAccess, { type, props: { name: 'acme-web', metadata }, config }),
      [],
    );
    assert.equal(
      violations(noPublicAccess, { type, props: { name: 'acme-api', metadata }, config }).length,
      1,
    );
    assert.deepEqual(
      violations(noPublicAccess, { type, props: { name: 'acme-api', metadata: {} }, config }),
      [],
    );
  });

  it('never allows a public grant on anything else', () => {
    const policyData = JSON.stringify({
      bindings: [{ role: 'roles/viewer', members: ['user:a@b.c', 'allUsers'] }],
    });
    assert.equal(
      violations(noPublicAccess, {
        type: 'gcp:projects/iAMPolicy:IAMPolicy',
        props: { project: 'acme-web', policyData },
        config,
      }).length,
      1,
    );
    assert.equal(
      violations(noPublicAccess, {
        type: 'gcp:storage/defaultObjectAccessControl:DefaultObjectAccessControl',
        props: { bucket: 'acme-assets', entity: 'allUsers', role: 'READER' },
        config,
      }).length,
      1,
    );
  });

  it('ignores grants to anyone else', () => {
    assert.deepEqual(
      violations(noPublicAccess, {
        type: 'gcp:cloudrunv2/serviceIamMember:ServiceIamMember',
        props: {
          name: 'acme-api',
          role: 'roles/run.invoker',
          member: 'serviceAccount:sa-x@p.iam.gserviceaccount.com',
        },
      }),
      [],
    );
  });
});

describe('no-project-roles-for-product-service-accounts', () => {
  const type = 'gcp:projects/iAMMember:IAMMember';
  const member = 'serviceAccount:sa-gateway-runtime@yankovich-acme.iam.gserviceaccount.com';

  it('rejects a project role for an sa-* account', () => {
    assert.equal(
      violations(noProjectRolesForProductServiceAccounts, {
        type,
        props: { role: 'roles/secretmanager.secretAccessor', member },
      }).length,
      1,
    );
    assert.equal(
      violations(noProjectRolesForProductServiceAccounts, {
        type: 'gcp:projects/iAMBinding:IAMBinding',
        props: { role: 'roles/viewer', members: [member] },
      }).length,
      1,
    );
  });

  it('allows roles that exist only at project level', () => {
    assert.deepEqual(
      violations(noProjectRolesForProductServiceAccounts, {
        type,
        props: { role: 'roles/container.clusterViewer', member },
      }),
      [],
    );
    assert.deepEqual(
      violations(noProjectRolesForProductServiceAccounts, {
        type,
        props: { role: 'roles/cloudsql.client', member },
      }),
      [],
    );
  });

  it('leaves deployers and grants on resources alone', () => {
    const deployer = 'serviceAccount:acme-pipeline@yankovich-shared.iam.gserviceaccount.com';
    assert.deepEqual(
      violations(noProjectRolesForProductServiceAccounts, {
        type,
        props: { role: 'roles/run.admin', member: deployer },
      }),
      [],
    );
    assert.deepEqual(
      violations(noProjectRolesForProductServiceAccounts, {
        type: 'gcp:secretmanager/secretIamMember:SecretIamMember',
        props: { role: 'roles/secretmanager.secretAccessor', member },
      }),
      [],
    );
  });
});

describe('stateful-is-protected', () => {
  const sql = 'gcp:sql/databaseInstance:DatabaseInstance';
  const protectedSql = { deletionProtection: true, settings: { deletionProtectionEnabled: true } };

  it('passes a protected database in data/', () => {
    assert.deepEqual(
      violations(statefulIsProtected, {
        type: sql,
        project: 'acme-data',
        protect: true,
        props: protectedSql,
      }),
      [],
    );
  });

  it('wants both Pulumi protect and the provider protection', () => {
    assert.equal(
      violations(statefulIsProtected, { type: sql, project: 'acme-data', props: protectedSql })
        .length,
      1,
    );
    assert.equal(
      violations(statefulIsProtected, {
        type: sql,
        project: 'acme-data',
        protect: true,
        props: { settings: {} },
      }).length,
      1,
    );
    assert.equal(
      violations(statefulIsProtected, {
        type: 'gcp:firestore/database:Database',
        project: 'acme-data',
        protect: true,
        props: { deleteProtectionState: 'DELETE_PROTECTION_DISABLED' },
      }).length,
      1,
    );
    assert.equal(
      violations(statefulIsProtected, {
        type: 'gcp:storage/bucket:Bucket',
        project: 'acme-data',
        protect: true,
        props: { forceDestroy: true },
      }).length,
      1,
    );
  });

  it('checks only the data project', () => {
    assert.deepEqual(
      violations(statefulIsProtected, {
        type: 'gcp:storage/bucket:Bucket',
        project: 'acme-pipeline',
        props: { forceDestroy: true },
      }),
      [],
    );
  });
});

describe('no-secret-values-in-code', () => {
  it('rejects every secret version', () => {
    assert.equal(
      violations(noSecretValuesInCode, {
        type: 'gcp:secretmanager/secretVersion:SecretVersion',
        props: { secretData: 'x' },
      }).length,
      1,
    );
    assert.deepEqual(
      violations(noSecretValuesInCode, {
        type: 'gcp:secretmanager/secret:Secret',
        props: { secretId: 'x' },
      }),
      [],
    );
  });
});

describe('no-broad-wif-bindings', () => {
  const type = 'gcp:serviceaccount/iAMMember:IAMMember';
  const role = 'roles/iam.workloadIdentityUser';
  const check = (member) => violations(noBroadWifBindings, { type, props: { role, member } });

  it('accepts a repository narrowed to a ref, a tag, an event or an environment', () => {
    for (const selector of [
      'attribute.repository_ref/yankovichapps/acme@refs/heads/main',
      'attribute.repository_ref_type/yankovichapps/acme@tag',
      'attribute.repository_event/yankovichapps/acme-infra@pull_request',
      'attribute.repository_environment/yankovichapps/acme@acme-gateway',
    ]) {
      assert.deepEqual(check(`${POOL}/${selector}`), [], selector);
    }
  });

  it('rejects the whole pool, a whole repository and the whole owner', () => {
    for (const selector of [
      '*',
      'attribute.repository/yankovichapps/acme',
      'attribute.repository_owner/yankovichapps',
    ]) {
      assert.equal(check(`${POOL}/${selector}`).length, 1, selector);
    }
  });

  it('leaves single principals and service accounts alone', () => {
    assert.deepEqual(
      check(
        'principal://iam.googleapis.com/projects/1/locations/global/workloadIdentityPools/p.svc.id.goog/subject/ns/prod/sa/acme-gateway',
      ),
      [],
    );
    assert.deepEqual(
      check('serviceAccount:release-bot@yankovich-shared.iam.gserviceaccount.com'),
      [],
    );
  });
});

describe('labels', () => {
  const type = 'pulumi:providers:gcp';

  it('wants product and stack in defaultLabels', () => {
    assert.deepEqual(
      violations(labels, {
        type,
        props: { defaultLabels: { product: 'acme', stack: 'pipeline' } },
      }),
      [],
    );
    assert.deepEqual(
      violations(labels, { type, props: { defaultLabels: '{"product":"acme","stack":"data"}' } }),
      [],
    );
    assert.equal(
      violations(labels, { type, props: { defaultLabels: { product: 'acme' } } }).length,
      1,
    );
    assert.equal(violations(labels, { type, props: {} }).length, 1);
  });

  it('checks only Google Cloud providers', () => {
    assert.deepEqual(violations(labels, { type: 'pulumi:providers:github', props: {} }), []);
  });
});
