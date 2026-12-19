import { expect, test } from 'vitest';
import { render, screen } from '@/testing/render';
import { Badge } from './badge';

test('the default is outline: the base border and the normal text color', () => {
    render(<Badge>label</Badge>);

    const badge = screen.getByText('label');

    expect(badge).toHaveClass('border', 'text-foreground');
    expect(badge).not.toHaveClass('border-transparent');
});

test('a soft tone uses its muted background and strong text', () => {
    render(<Badge variant="success">label</Badge>);

    expect(screen.getByText('label')).toHaveClass(
        'border-transparent',
        'bg-success-muted',
        'text-success',
    );
});

test('a className from the caller is kept', () => {
    render(<Badge className="ml-2">label</Badge>);

    expect(screen.getByText('label')).toHaveClass('ml-2');
});
