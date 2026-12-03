import { iamGrants } from './resources.mjs';

const PROJECT_IAM_TYPES = new Set([
  'gcp:projects/iAMMember:IAMMember',
  'gcp:projects/iAMBinding:IAMBinding',
  'gcp:projects/iAMPolicy:IAMPolicy',
]);

export const ROLES_WITHOUT_RESOURCE_LEVEL_GRANTS = new Set([
  'roles/container.clusterViewer',
  'roles/cloudsql.client',
  'roles/cloudsql.instanceUser',
]);

const isProductServiceAccount = (member) => /^serviceAccount:sa-[^@]+@/.test(member);

export const noProjectRolesForProductServiceAccounts = {
  name: 'no-project-roles-for-product-service-accounts',
  description:
    'A product service account (sa-*) gets its roles on the resources it uses, not on the project.',
  enforcementLevel: 'mandatory',
  validateResource: (args, reportViolation) => {
    if (!PROJECT_IAM_TYPES.has(args.type)) return;
    for (const { role, member } of iamGrants(args.props)) {
      if (!isProductServiceAccount(member)) continue;
      if (ROLES_WITHOUT_RESOURCE_LEVEL_GRANTS.has(role)) continue;
      reportViolation(
        `"${args.name}" grants ${role} to ${member} on the project. Grant it on the resource the account uses.`,
      );
    }
  },
};
