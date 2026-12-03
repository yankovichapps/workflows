import { iamGrants, isIamResource, lastSegment } from './resources.mjs';

const PUBLIC_MEMBERS = new Set(['allUsers', 'allAuthenticatedUsers']);

const CLOUD_RUN_SERVICE = 'gcp:cloudrunv2/service:Service';
const ACCESS_CONTROLS = new Set([
  'gcp:storage/bucketAccessControl:BucketAccessControl',
  'gcp:storage/defaultObjectAccessControl:DefaultObjectAccessControl',
  'gcp:storage/objectAccessControl:ObjectAccessControl',
]);

const publicTarget = (type, props) => {
  if (type.startsWith('gcp:cloudrun/') || type.startsWith('gcp:cloudrunv2/')) {
    return lastSegment(props.service ?? props.name);
  }
  if (type.startsWith('gcp:storage/bucketIAM')) return lastSegment(props.bucket);
  return undefined;
};

const howToAllow = (target) =>
  `List "${target}" in publicResources in the stack config if it is meant to be public.`;

export const noPublicAccess = {
  name: 'no-public-access',
  description:
    'Nothing is granted to allUsers or allAuthenticatedUsers, except a Cloud Run service or bucket listed in publicResources in the stack config.',
  enforcementLevel: 'mandatory',
  configSchema: {
    properties: {
      publicResources: { type: 'array', items: { type: 'string' }, default: [] },
    },
  },
  validateResource: (args, reportViolation) => {
    const { publicResources = [] } = args.getConfig();
    const isListed = (target) => target !== undefined && publicResources.includes(target);

    if (args.type === CLOUD_RUN_SERVICE && args.props.invokerIamDisabled === true) {
      const target = args.props.name ?? args.name;
      if (!isListed(target)) {
        reportViolation(
          `Cloud Run service "${target}" lets anyone invoke it. ${howToAllow(target)}`,
        );
      }
      return;
    }

    if (ACCESS_CONTROLS.has(args.type)) {
      if (PUBLIC_MEMBERS.has(args.props.entity)) {
        reportViolation(
          `"${args.name}" gives ${args.props.entity} access to storage. Use IAM on the bucket.`,
        );
      }
      return;
    }

    if (!isIamResource(args.type)) return;
    const publicGrants = iamGrants(args.props).filter(({ member }) => PUBLIC_MEMBERS.has(member));
    if (publicGrants.length === 0) return;

    const target = publicTarget(args.type, args.props);
    if (isListed(target)) return;
    for (const { member, role } of publicGrants) {
      const allowed =
        target === undefined
          ? 'Only a Cloud Run service or a bucket may be public.'
          : howToAllow(target);
      reportViolation(`"${args.name}" grants ${role} to ${member}. ${allowed}`);
    }
  },
};
