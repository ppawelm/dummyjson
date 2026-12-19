import { Field } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Textarea,
    decorators: [
        (Story) => (
            <Field label="Description">
                <Story />
            </Field>
        ),
    ],
});

export const Empty = meta.story({ args: { placeholder: 'What is it like?' } });

export const Filled = meta.story({
    args: { defaultValue: 'Homemade, with walnuts.' },
});

export const Disabled = meta.story({
    args: { defaultValue: 'Homemade, with walnuts.', disabled: true },
});
