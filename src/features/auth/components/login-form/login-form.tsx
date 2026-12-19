import { useEffect, useRef, useState, type FormEvent } from 'react';
import * as z from 'zod';
import { Alert } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';
import { Field } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { useLogin } from '@/features/auth/hooks/use-login';
import { loginErrorMessage } from './login-error-message';
import { loginFormSchema } from './login-form-schema';

type FieldName = keyof z.infer<typeof loginFormSchema>;
type FieldErrors = Partial<Record<FieldName, string>>;

// In the order they appear, so the first invalid one gets focus.
const FIELDS: FieldName[] = ['username', 'password'];

type LoginFormProps = {
    onLoggedIn: () => void;
    /** Explains why the user has to sign in again, until a sign-in fails. */
    sessionExpired?: boolean;
};

/** The sign-in form. It's as wide as its parent. */
export function LoginForm({
    onLoggedIn,
    sessionExpired = false,
}: LoginFormProps) {
    const { logIn, isPending, isSuccess, error, clearError } = useLogin();
    // Also after a success, because the form stays on screen until the next page's code has loaded.
    const signingIn = isPending || isSuccess;
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [passwordShown, setPasswordShown] = useState(false);
    // Remembered, because `error` is empty during the next attempt and the session warning must not come back then.
    const [hasFailed, setHasFailed] = useState(false);
    // Set synchronously, because `isPending` updates too late for a second submit in the same tick. Only a failure
    // resets it.
    const submitting = useRef(false);
    const errorAlert = useRef<HTMLDivElement>(null);

    // Each failure is a new `error`, so the same message takes focus again after a retry.
    useEffect(() => {
        if (error) {
            errorAlert.current?.focus();
        }
    }, [error]);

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
            setHasFailed(true);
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
            className="flex flex-col gap-4"
        >
            {error && (
                <Alert kind="error" ref={errorAlert} tabIndex={-1}>
                    {loginErrorMessage(error)}
                </Alert>
            )}
            {sessionExpired && !error && !hasFailed && (
                <Alert kind="warning" role="status">
                    Your session expired. Sign in again. Changes made in this
                    session were lost.
                </Alert>
            )}
            {/* `required` is on the inputs, because on `Field` it would add a star. */}
            <Field label="Username" error={fieldErrors.username}>
                <Input
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    required
                />
            </Field>
            <Field label="Password" error={fieldErrors.password}>
                <Input
                    name="password"
                    type={passwordShown ? 'text' : 'password'}
                    autoComplete="current-password"
                    // Matters while the password is shown as text.
                    autoCapitalize="none"
                    required
                    action={
                        <Button
                            variant="link"
                            size="compact"
                            aria-label={
                                passwordShown
                                    ? 'Hide password'
                                    : 'Show password'
                            }
                            onClick={() => setPasswordShown(!passwordShown)}
                        >
                            {passwordShown ? 'Hide' : 'Show'}
                        </Button>
                    }
                />
            </Field>
            <Button type="submit" pending={signingIn}>
                {signingIn ? 'Signing in…' : 'Sign in'}
            </Button>
            <Alert>Demo login: emilys / emilyspass</Alert>
        </form>
    );
}
