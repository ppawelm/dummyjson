import { AppHeader } from '@/components/layouts/app-header/app-header';
import { fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: AppHeader,
    args: { homeTo: '/', userName: 'Emily', onLogOut: fn() },
    parameters: { layout: 'fullscreen' },
});

export const Default = meta.story({});

export const SignedOut = meta.story({
    args: { userName: undefined, onLogOut: undefined },
});

/** Someone who signed in before the name was stored: no name, but still "Sign out". */
export const NoName = meta.story({ args: { userName: undefined } });
