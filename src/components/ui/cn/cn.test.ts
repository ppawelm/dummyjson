import { expect, test } from 'vitest';
import { cn } from '@/components/ui/cn/cn';

test('a text style and a text color both stay', () => {
    expect(cn('text-body', 'text-muted-foreground')).toBe(
        'text-body text-muted-foreground',
    );
    expect(cn('text-label text-primary-foreground')).toBe(
        'text-label text-primary-foreground',
    );
});

test('a later text style replaces an earlier one', () => {
    expect(cn('text-body', 'text-small')).toBe('text-small');
    expect(cn('text-sm', 'text-section-title')).toBe('text-section-title');
});

test('the desktop page title only applies from md', () => {
    expect(cn('text-page-title md:text-page-title-desktop')).toBe(
        'text-page-title md:text-page-title-desktop',
    );
});
