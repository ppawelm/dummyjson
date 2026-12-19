import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import type * as z from 'zod';
import { Alert } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';
import { Field } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { useLogin } from '@/features/auth/hooks/use-login';
import { loginErrorMessage } from './login-error-message';
import { loginFormSchema } from './login-form-schema';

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
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(loginFormSchema),
        defaultValues: { username: '', password: '' },
    });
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

    // Checked again after validation, because validation is asynchronous and a second submit can get through the
    // first check.
    async function signIn(credentials: z.infer<typeof loginFormSchema>) {
        if (submitting.current) {
            return;
        }
        submitting.current = true;
        let loggedIn = false;
        try {
            await logIn(credentials);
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

    // `handleSubmit` is called inside this handler and not in the JSX, because the lint rule `react-hooks/refs`
    // rejects `onSubmit={handleSubmit(signIn)}` when `signIn` reads a ref.
    function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) {
            return;
        }
        // The library focuses the first invalid field.
        void handleSubmit(signIn, clearError)(event);
    }

    return (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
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
            <Field label="Username" error={errors.username?.message}>
                <Input
                    {...register('username')}
                    autoComplete="username"
                    autoCapitalize="none"
                    required
                />
            </Field>
            <Field label="Password" error={errors.password?.message}>
                <Input
                    {...register('password')}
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
