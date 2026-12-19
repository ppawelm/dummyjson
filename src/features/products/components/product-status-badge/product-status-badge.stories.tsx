import preview from '../../../../../.storybook/preview';
import { ProductStatusBadge } from './product-status-badge';

const meta = preview.meta({ component: ProductStatusBadge });

export const New = meta.story({ args: { status: 'new' } });

export const Edited = meta.story({ args: { status: 'edited' } });
