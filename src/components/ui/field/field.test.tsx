import { expect, test } from 'vitest';
import { Field } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { render, screen } from '@/testing/render';

test('the label names the control, and the hint and error describe it', () => {
    render(
        <Field label="Title" hint="Shown in the list" error="Enter a title">
            <Input />
        </Field>,
    );

    const input = screen.getByLabelText('Title');

    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAccessibleDescription(/Shown in the list/);
    expect(input).toHaveAccessibleDescription(/Enter a title/);
});

test('a label visible only to screen readers still names the control', () => {
    render(
        <Field label="Title" labelVisibility="never">
            <Input />
        </Field>,
    );

    expect(screen.getByLabelText('Title').tagName).toBe('INPUT');
});
