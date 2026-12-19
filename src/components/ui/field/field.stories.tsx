import { Field } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Select } from '@/components/ui/select/select';
import { Textarea } from '@/components/ui/textarea/textarea';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Field,
    args: { label: 'Title', children: <Input defaultValue="Apple" /> },
});

export const Default = meta.story({});

export const Required = meta.story({ args: { required: true } });

export const WithHint = meta.story({
    args: { hint: 'Shown in the product list.' },
});

/** Screen readers read the error with the field. */
export const InvalidInput = meta.story({
    args: {
        label: 'Price ($)',
        required: true,
        error: 'Price is required',
        children: <Input prefix="$" placeholder="0.00" />,
    },
});

export const InvalidSelect = meta.story({
    args: {
        label: 'Category',
        required: true,
        error: 'Pick a category',
        children: <Select placeholder="Choose a category" />,
    },
});

export const InvalidTextarea = meta.story({
    args: {
        label: 'Description',
        error: 'Use at most 500 characters',
        children: <Textarea defaultValue="Homemade, with walnuts." />,
    },
});
