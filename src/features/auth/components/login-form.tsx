import { useId, useRef, useState, type FormEvent } from 'react';
import * as z from 'zod';
import { useLogin } from '@/features/auth/hooks/use-login';
import { loginFormSchema } from './login-form-schema';

type Field = keyof z.infer<typeof loginFormSchema>;
type FieldErrors = Partial<Record<Field, string>>;

// In the order they appear, so the first invalid one gets focus.
const FIELDS: Field[] = ['username', 'password'];

type LoginFormProps = { onLoggedIn: () => void };

export function LoginForm({ onLoggedIn }: LoginFormProps) {
    const { logIn, isPending, error, clearError } = useLogin();
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    // Set synchronously, because `isPending` updates too late for a second submit in the same tick.
    const submitting = useRef(false);
    const id = useId();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) {
            return;
        }
        const form = event.currentTarget;
        const result = loginFormSchema.safeParse(
            Object.fromEntries(new FormData(form)),
        );
        if (!result.success) {
            const { fieldErrors } = z.flattenError(result.error);
            const errors: FieldErrors = {
                username: fieldErrors.username?.[0],
                password: fieldErrors.password?.[0],
            };
            setFieldErrors(errors);
            clearError();
            const firstInvalid = FIELDS.find((field) => errors[field]);
            if (firstInvalid) {
                (form.elements.namedItem(firstInvalid) as HTMLElement).focus();
            }
            return;
        }
        setFieldErrors({});
        submitting.current = true;
        let loggedIn = false;
        try {
            await logIn(result.data);
            loggedIn = true;
        } catch {
            // `error` from the hook shows the reason.
        } finally {
            submitting.current = false;
        }
        // Outside the `try`, so an error from the caller isn't mistaken for a failed login and hidden.
        if (loggedIn) {
            onLoggedIn();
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
            {/* `aria-disabled`, not `disabled`: a disabled button loses keyboard focus. The ref blocks a second submit. */}
            <button
                type="submit"
                aria-disabled={isPending}
                className="rounded bg-blue-700 px-4 py-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 aria-disabled:opacity-60"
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
