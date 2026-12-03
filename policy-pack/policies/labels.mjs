export const REQUIRED_LABELS = ['product', 'stack'];

const parseLabels = (value) => (typeof value === 'string' ? JSON.parse(value) : (value ?? {}));

export const labels = {
  name: 'labels',
  description:
    'Every Google Cloud provider sets defaultLabels product and stack, so every resource that takes labels has them.',
  enforcementLevel: 'mandatory',
  validateResource: (args, reportViolation) => {
    if (args.type !== 'pulumi:providers:gcp') return;
    const defaultLabels = parseLabels(args.props.defaultLabels);
    const missing = REQUIRED_LABELS.filter((key) => !defaultLabels[key]);
    if (missing.length > 0) {
      reportViolation(
        `The provider "${args.name}" lacks defaultLabels ${missing.join(', ')}. Set them on the provider, or as gcp:defaultLabels in the stack config for the default provider.`,
      );
    }
  },
};
