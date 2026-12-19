import { AppHeader } from '@/components/layouts/app-header/app-header';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: AppHeader,
    args: { homeTo: '/', userName: 'emilys' },
    parameters: { layout: 'fullscreen' },
});

export const Default = meta.story({});

export const SignedOut = meta.story({ args: { userName: undefined } });
