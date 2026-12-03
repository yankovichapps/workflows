import { labels } from './labels.mjs';
import { noBroadWifBindings } from './no-broad-wif-bindings.mjs';
import { noProjectRolesForProductServiceAccounts } from './no-project-roles-for-product-service-accounts.mjs';
import { noPublicAccess } from './no-public-access.mjs';
import { noSecretValuesInCode } from './no-secret-values-in-code.mjs';
import { statefulIsProtected } from './stateful-is-protected.mjs';

export const policies = [
  noPublicAccess,
  noProjectRolesForProductServiceAccounts,
  statefulIsProtected,
  noSecretValuesInCode,
  noBroadWifBindings,
  labels,
];
