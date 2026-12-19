import { useNavigate, useSearchParams } from 'react-router';
import { paths } from '@/config/paths';
import { LoginForm } from '@/features/auth/components/login-form/login-form';
import {
    isSessionExpired,
    RETURN_PARAM,
    safeReturnPath,
} from '@/features/auth/model/return-path';

export function Component() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    function goBack() {
        const from = searchParams.get(RETURN_PARAM);
        void navigate(safeReturnPath(from, paths.products), { replace: true });
    }

    return (
        <main className="mx-auto flex max-w-sm flex-col gap-6 p-4">
            <h1 className="text-2xl font-semibold">Log in</h1>
            {isSessionExpired(searchParams) && (
                <p role="status">
                    Your session expired. Log in again. Changes made in this
                    session were lost.
                </p>
            )}
            <LoginForm onLoggedIn={goBack} />
        </main>
    );
}
