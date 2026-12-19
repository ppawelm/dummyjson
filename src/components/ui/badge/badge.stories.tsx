import { Badge } from '@/components/ui/badge/badge';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({ component: Badge, args: { children: 'Label' } });

export const Outline = meta.story({ args: { variant: 'outline' } });

export const Primary = meta.story({ args: { variant: 'primary' } });

export const Secondary = meta.story({ args: { variant: 'secondary' } });

export const Destructive = meta.story({ args: { variant: 'destructive' } });

export const Success = meta.story({ args: { variant: 'success' } });

export const Info = meta.story({ args: { variant: 'info' } });

export const Warning = meta.story({ args: { variant: 'warning' } });
