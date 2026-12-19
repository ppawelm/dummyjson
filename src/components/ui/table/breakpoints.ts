// What 1rem is at the browser's default settings. In a media query, rem follows the reader's browser font size and
// ignores any `font-size` set on `html`, so this is a constant and must not be measured from the page.
const ROOT_FONT_SIZE_PX = 16;

/** Pixels, as in Figma, to rem: `pxToRem(768)` is `'48rem'`. */
export const pxToRem = (px: number) => `${px / ROOT_FONT_SIZE_PX}rem`;

const minWidth = (px: number) => `(min-width: ${pxToRem(px)})`;

/**
 * The media queries `useMediaQuery` takes, by name. Keep the widths equal to Tailwind's, so they switch together with
 * the classes.
 */
export const breakpoints = {
    /** Tailwind's `md:`. */
    isDesktop: minWidth(768),
};

export type Breakpoint = keyof typeof breakpoints;
