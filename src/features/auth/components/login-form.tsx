import { useId, useRef, useState, type FormEvent } from 'react';
import * as z from 'zod';
import { useLogin } from '@/features/auth/hooks/use-login';
import { loginFormSchema } from './login-form-schema';

type Field = keyof z.infer<typeof loginFormSchema>;
type FieldErrors = Partial<Record<Field, string>>;

type LoginFormProps = { onLoggedIn: () => void };

export function LoginForm({ onLoggedIn }: LoginFormProps) {
    const { logIn, isPending, error } = useLogin();
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    // Set synchronously, because `isPending` updates too late for a second submit in the same tick.
    const submitting = useRef(false);
    const id = useId();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) {
            return;
        }
        const result = loginFormSchema.safeParse(
            Object.fromEntries(new FormData(event.currentTarget)),
        );
        if (!result.success) {
            const { fieldErrors } = z.flattenError(result.error);
            setFieldErrors({
                username: fieldErrors.username?.[0],
                password: fieldErrors.password?.[0],
            });
            return;
        }
        setFieldErrors({});
        submitting.current = true;
        try {
            await logIn(result.data);
            onLoggedIn();
        } catch {
            // `error` from the hook shows the reason.
        } finally {
            submitting.current = false;
        }
    }

    return (
        <form
            noValidate
            onSubmit={handleSubmit}
            className="flex max-w-sm flex-col gap-4"
        >
            <TextField
                id={`${id}-username`}
                name="username"
                label="Username"
                autoComplete="username"
                error={fieldErrors.username}
            />
            <TextField
                id={`${id}-password`}
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                error={fieldErrors.password}
            />
            {error && (
                <p role="alert" className="text-red-700">
                    {error.message}
                </p>
            )}
            <button
                type="submit"
                disabled={isPending}
                className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-60"
            >
                Log in
            </button>
            <p className="text-sm text-gray-600">
                Demo account: emilys / emilyspass
            </p>
        </form>
    );
}

type TextFieldProps = {
    id: string;
    name: Field;
    label: string;
    type?: 'text' | 'password';
    autoComplete: string;
    error?: string;
};

function TextField({
    id,
    name,
    label,
    type = 'text',
    autoComplete,
    error,
}: TextFieldProps) {
    const errorId = `${id}-error`;
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                name={name}
                type={type}
                autoComplete={autoComplete}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className="rounded border border-gray-400 px-3 py-2"
            />
            {error && (
                <p id={errorId} className="text-sm text-red-700">
                    {error}
                </p>
            )}
        </div>
    );
}
