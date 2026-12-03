export const noSecretValuesInCode = {
  name: 'no-secret-values-in-code',
  description: 'Pulumi creates secret containers only. A person adds the value.',
  enforcementLevel: 'mandatory',
  validateResource: (args, reportViolation) => {
    if (args.type !== 'gcp:secretmanager/secretVersion:SecretVersion') return;
    reportViolation(
      `"${args.name}" puts a secret value in Pulumi. Remove it and add the value with gcloud secrets versions add.`,
    );
  },
};
