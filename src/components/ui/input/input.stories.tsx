import { Button } from '@/components/ui/button/button';
import { Field } from '@/components/ui/field/field';
import { SearchIcon } from '@/components/ui/icons/icons';
import { Input } from '@/components/ui/input/input';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Input,
    decorators: [
        (Story) => (
            <Field label="Label">
                <Story />
            </Field>
        ),
    ],
});

export const Empty = meta.story({ args: { placeholder: 'Placeholder' } });

export const Filled = meta.story({ args: { defaultValue: 'Apple' } });

export const Disabled = meta.story({
    args: { defaultValue: 'Apple', disabled: true },
});

export const WithIcon = meta.story({
    args: { type: 'search', icon: SearchIcon, placeholder: 'Search by title…' },
});

export const WithPrefix = meta.story({
    args: { prefix: '$', defaultValue: '1.99', inputMode: 'decimal' },
});

export const WithAction = meta.story({
    args: {
        type: 'password',
        defaultValue: 'emilyspass',
        action: (
            <Button variant="link" size="compact">
                Show
            </Button>
        ),
    },
});
