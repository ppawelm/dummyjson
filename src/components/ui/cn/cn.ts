import { createCn } from 'cn/config';

/**
 * Joins class names and lets later Tailwind classes win, like `tailwind-merge`. It knows the app's text styles
 * (ADR 00012), so `text-body` counts as a font size, not a color, and isn't dropped next to `text-muted-foreground`.
 * Import it from here, never from the `cn` package.
 */
const cn = createCn({
    extend: {
        classGroups: {
            'font-size': [
                {
                    text: [
                        'page-title',
                        'page-title-desktop',
                        'section-title',
                        'body',
                        'label',
                        'small',
                    ],
                },
            ],
        },
    },
});

export { cn };
