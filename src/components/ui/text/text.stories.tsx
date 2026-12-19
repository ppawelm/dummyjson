import { Text } from '@/components/ui/text/text';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Text,
    args: { children: 'Fresh and crisp apples' },
});

export const Body = meta.story({});

/** Every Figma text style, with the samples from Foundations → Typography. From 768 px, the page title is bigger. */
export const Ramp = meta.story({
    render: () => (
        <div className="flex flex-col gap-4">
            <Text tag="h1" variant="page-title">
                Edit product
            </Text>
            <Text tag="h2" variant="section-title">
                Details
            </Text>
            <Text>Fresh and crisp apples</Text>
            <Text tag="span" variant="label">
                Category
            </Text>
            <Text variant="small">Showing 1-10 of 18 products</Text>
        </div>
    ),
});

/** A label linked to its control by `htmlFor`. */
export const Label = meta.story({
    render: () => (
        <div className="flex flex-col gap-2">
            <Text tag="label" variant="label" htmlFor="story-search">
                Search
            </Text>
            <input id="story-search" className="border" />
        </div>
    ),
});
