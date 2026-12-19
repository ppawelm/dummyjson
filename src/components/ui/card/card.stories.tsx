import { Card } from '@/components/ui/card/card';
import { Text } from '@/components/ui/text/text';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Card,
    args: {
        className: 'flex flex-col gap-1',
        children: (
            <>
                <Text tag="h2" variant="section-title">
                    Apple
                </Text>
                <Text>Fresh and crisp apples, perfect for snacking.</Text>
            </>
        ),
    },
});

/** The layout inside, here a column with a 4 px gap, comes from `className`. */
export const Default = meta.story({});

/** 48 px of padding instead of 16 px, as on the login page. */
export const LargePadding = meta.story({ args: { padding: '2xl' } });

/** One item in a list. */
export const Article = meta.story({ args: { tag: 'article' } });
