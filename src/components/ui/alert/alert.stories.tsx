import { Alert } from '@/components/ui/alert/alert';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({ component: Alert });

export const Info = meta.story({
    args: {
        children:
            'DummyJSON only simulates changes. What you create, edit or delete stays in this tab until you refresh the page or sign out.',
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
