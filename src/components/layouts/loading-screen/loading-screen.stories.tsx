import { LoadingScreen } from '@/components/layouts/loading-screen/loading-screen';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: LoadingScreen,
    parameters: { layout: 'fullscreen' },
});

export const Default = meta.story({});
