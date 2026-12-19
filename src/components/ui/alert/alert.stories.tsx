import { Alert } from '@/components/ui/alert/alert';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({ component: Alert });

export const Info = meta.story({
    args: {
        children:
            'DummyJSON only simulates create, edit and delete. Your changes live in this tab and reset on a full refresh.',
    },
});

/** On the login page, when the session has expired. */
export const Warning = meta.story({
    args: { kind: 'warning', children: 'Warning message' },
});

export const Error = meta.story({
    args: {
        kind: 'error',
        children: 'Invalid username or password. Please try again.',
    },
});
