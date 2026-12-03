import { PolicyPack } from '@pulumi/policy';

import { policies } from './policies/index.mjs';

new PolicyPack('yankovichapps', { policies });
