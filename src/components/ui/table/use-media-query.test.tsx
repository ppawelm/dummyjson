import { expect, expectTypeOf, test } from 'vitest';
import { render, screen } from '@/testing/render';
import { setViewport } from '@/testing/viewport';
import { breakpoints } from './breakpoints';
import { useMediaQuery } from './use-media-query';

function Probe() {
    return useMediaQuery('isDesktop') ? 'wide' : 'narrow';
}

// Checked by `tsc`, not when the test runs.
test('takes the name of a defined breakpoint, not any string', () => {
    type Name = Parameters<typeof useMediaQuery>[0];

    expectTypeOf<Name>().toEqualTypeOf<keyof typeof breakpoints>();
    expectTypeOf<string>().not.toExtend<Name>();
});

test('matches the desktop viewport by default', () => {
    render(<Probe />);

    expect(screen.getByText('wide')).toBeInTheDocument();
});

test('re-renders when the viewport changes', () => {
    render(<Probe />);

    setViewport('phone');
    expect(screen.getByText('narrow')).toBeInTheDocument();

    setViewport('desktop');
    expect(screen.getByText('wide')).toBeInTheDocument();
});

test('only min-width queries follow the viewport', () => {
    setViewport('phone');

    expect(window.matchMedia(breakpoints.isDesktop).matches).toBe(false);
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(
        false,
    );
});

// Runs after the test above left the viewport on phone: the reset after each test must have put it back.
test('a phone viewport from an earlier test does not leak', () => {
    expect(window.matchMedia(breakpoints.isDesktop).matches).toBe(true);
});
