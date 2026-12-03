import { iamGrants, isIamResource, lastSegment } from './resources.mjs';

const PUBLIC_MEMBERS = new Set(['allUsers', 'allAuthenticatedUsers']);

const CLOUD_RUN_V1_SERVICE = 'gcp:cloudrun/service:Service';
const CLOUD_RUN_V2_SERVICE = 'gcp:cloudrunv2/service:Service';
const INVOKER_IAM_DISABLED_ANNOTATION = 'run.googleapis.com/invoker-iam-disabled';
const ACCESS_CONTROLS = new Set([
  'gcp:storage/bucketAccessControl:BucketAccessControl',
  'gcp:storage/defaultObjectAccessControl:DefaultObjectAccessControl',
  'gcp:storage/objectAccessControl:ObjectAccessControl',
]);

const publicTarget = (type, props) => {
  if (type.startsWith('gcp:cloudrun/') || type.startsWith('gcp:cloudrunv2/')) {
    return { name: lastSegment(props.service ?? props.name), publicRole: 'roles/run.invoker' };
  }
  if (type.startsWith('gcp:storage/bucketIAM')) {
    return { name: lastSegment(props.bucket), publicRole: 'roles/storage.objectViewer' };
  }
  return undefined;
};

const disablesInvokerIam = (type, props) =>
  (type === CLOUD_RUN_V2_SERVICE && props.invokerIamDisabled === true) ||
  (type === CLOUD_RUN_V1_SERVICE &&
    props.metadata?.annotations?.[INVOKER_IAM_DISABLED_ANNOTATION] === 'true');

const howToAllow = (target) =>
  `List "${target}" in publicResources in the stack config if it is meant to be public.`;

export const noPublicAccess = {
  name: 'no-public-access',
  description:
    'Nothing is granted to allUsers or allAuthenticatedUsers, except run.invoker on a Cloud Run service or storage.objectViewer on a bucket listed in publicResources in the stack config.',
  enforcementLevel: 'mandatory',
  configSchema: {
    properties: {
      publicResources: { type: 'array', items: { type: 'string' }, default: [] },
    },
  },
  validateResource: (args, reportViolation) => {
    const { publicResources = [] } = args.getConfig();
    const isListed = (target) => target !== undefined && publicResources.includes(target);

    if (disablesInvokerIam(args.type, args.props)) {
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
    for (const { member, role } of publicGrants) {
      if (target === undefined) {
        reportViolation(
          `"${args.name}" grants ${role} to ${member}. Only a Cloud Run service or a bucket may be public.`,
        );
      } else if (!isListed(target.name)) {
        reportViolation(`"${args.name}" grants ${role} to ${member}. ${howToAllow(target.name)}`);
      } else if (role !== target.publicRole) {
        reportViolation(
          `"${args.name}" grants ${role} to ${member} on "${target.name}". A public resource grants ${member} only ${target.publicRole}.`,
        );
      }
    }
  },
};
