import { isDataProject } from './resources.mjs';

const providerProtection = {
  'gcp:sql/databaseInstance:DatabaseInstance': (props) =>
    props.deletionProtection !== false && props.settings?.deletionProtectionEnabled === true
      ? undefined
      : 'set deletionProtection and settings.deletionProtectionEnabled',
  'gcp:firestore/database:Database': (props) =>
    props.deleteProtectionState === 'DELETE_PROTECTION_ENABLED'
      ? undefined
      : 'set deleteProtectionState to DELETE_PROTECTION_ENABLED',
  'gcp:storage/bucket:Bucket': (props) =>
    props.forceDestroy === true ? 'remove forceDestroy' : undefined,
};

export const statefulIsProtected = {
  name: 'stateful-is-protected',
  description:
    "A database or a bucket in data/ has Pulumi protect and the provider's deletion protection.",
  enforcementLevel: 'mandatory',
  validateResource: (args, reportViolation) => {
    const checkProvider = providerProtection[args.type];
    if (checkProvider === undefined || !isDataProject(args.urn)) return;
    if (!args.opts.protect) {
      reportViolation(`"${args.name}" holds data: set protect: true in its resource options.`);
    }
    const missing = checkProvider(args.props);
    if (missing !== undefined) {
      reportViolation(`"${args.name}" holds data: ${missing}.`);
    }
  },
};
