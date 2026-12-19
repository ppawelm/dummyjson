import { expect, test } from 'vitest';
import { render, screen } from '@/testing/render';
import { ProductStatusBadge } from './product-status-badge';

test('a new product shows "New" in the success tone', () => {
    render(<ProductStatusBadge status="new" />);

    expect(screen.getByText('New')).toHaveClass('bg-success-muted');
});

test('an edited product shows "Edited" in the info tone', () => {
    render(<ProductStatusBadge status="edited" />);

    expect(screen.getByText('Edited')).toHaveClass('bg-info-muted');
});
