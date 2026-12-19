import { ChevronLeftIcon } from '@/components/ui/icons/icons';
import { Text } from '@/components/ui/text/text';
import { TextLink } from '@/components/ui/text-link/text-link';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: TextLink,
    args: { href: '/products/16', children: 'Apple' },
});

/** In body text or a table cell. */
export const Default = meta.story({});

/** A card title: the link takes the heading's text style. */
export const InAHeading = meta.story({
    render: (args) => (
        <Text tag="h2" variant="section-title">
            <TextLink {...args} />
        </Text>
    ),
});

/** The page header's back link, in the label style. */
export const BackLink = meta.story({
    args: { href: '/', children: undefined },
    render: (args) => (
        <TextLink
            {...args}
            className="flex w-fit items-center gap-1 py-1 text-label"
        >
            <ChevronLeftIcon aria-hidden className="size-4" />
            Back to products
        </TextLink>
    ),
});
