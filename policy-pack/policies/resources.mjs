export const typeName = (type) => type.slice(type.lastIndexOf(':') + 1);

export const isIamResource = (type) => /I[aA][mM](Member|Binding|Policy)$/.test(typeName(type));

export const iamGrants = (props) => {
  if (props.member !== undefined) return [{ role: props.role, member: props.member }];
  if (props.members !== undefined)
    return props.members.map((member) => ({ role: props.role, member }));
  if (props.policyData !== undefined) {
    const bindings = JSON.parse(props.policyData).bindings ?? [];
    return bindings.flatMap(({ role, members = [] }) =>
      members.map((member) => ({ role, member })),
    );
  }
  return [];
};

export const pulumiProject = (urn) => urn.split('::')[1];

export const isDataProject = (urn) => pulumiProject(urn).endsWith('-data');

export const lastSegment = (id) => id.slice(id.lastIndexOf('/') + 1);
