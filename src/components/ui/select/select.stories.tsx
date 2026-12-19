import { Field } from '@/components/ui/field/field';
import { Select } from '@/components/ui/select/select';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Select,
    args: {
        children: (
            <>
                <option value="beauty">Beauty</option>
                <option value="groceries">Groceries</option>
            </>
        ),
    },
    decorators: [
        (Story) => (
            <Field label="Category">
                <Story />
            </Field>
        ),
    ],
});

export const Empty = meta.story({ args: { placeholder: 'Choose a category' } });

export const Filled = meta.story({ args: { defaultValue: 'groceries' } });

export const Disabled = meta.story({
    args: { defaultValue: 'groceries', disabled: true },
});
