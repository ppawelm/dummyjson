import { Skeleton } from '@/components/ui/skeleton/skeleton';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({ component: Skeleton });

export const Text = meta.story({ args: { className: 'w-40' } });

export const Image = meta.story({ args: { className: 'size-18' } });
