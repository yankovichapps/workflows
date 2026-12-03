import { iamGrants, isIamResource } from './resources.mjs';

const NARROW_ATTRIBUTES = new Set([
  'repository_ref',
  'repository_ref_type',
  'repository_event',
  'repository_environment',
]);

const POOL_PRINCIPAL_SET =
  /^principalSet:\/\/iam\.googleapis\.com\/projects\/[^/]+\/locations\/global\/workloadIdentityPools\/[^/]+\/(.+)$/;

const broadness = (member) => {
  const match = POOL_PRINCIPAL_SET.exec(member);
  if (match === null) return undefined;
  const [, selector] = match;
  if (selector === '*') return 'the whole pool';
  const attribute = /^attribute\.([^/]+)\//.exec(selector)?.[1];
  if (attribute !== undefined && !NARROW_ATTRIBUTES.has(attribute)) {
    return `attribute.${attribute}, which doesn't narrow a repository to a ref, an event or an environment`;
  }
  return undefined;
};

export const noBroadWifBindings = {
  name: 'no-broad-wif-bindings',
  description:
    'A WIF binding names one repository and narrows it to a ref, an event or an environment.',
  enforcementLevel: 'mandatory',
  validateResource: (args, reportViolation) => {
    if (!isIamResource(args.type)) return;
    for (const { role, member } of iamGrants(args.props)) {
      const reason = broadness(member);
      if (reason !== undefined) {
        reportViolation(`"${args.name}" grants ${role} to ${reason}: ${member}`);
      }
    }
  },
};
