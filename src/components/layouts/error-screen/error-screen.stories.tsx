import { ErrorScreen } from '@/components/layouts/error-screen/error-screen';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: ErrorScreen,
    parameters: { layout: 'fullscreen' },
});

export const Default = meta.story({});
