import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { PageTitle } from '@/components/layouts/page-title/page-title';
import { Card } from '@/components/ui/card/card';
import { Logo } from '@/components/ui/logo/logo';
import { Text } from '@/components/ui/text/text';
import { paths } from '@/config/paths';
import { LoginForm } from '@/features/auth/components/login-form/login-form';
import {
    isSessionExpired,
    RETURN_PARAM,
    safeReturnPath,
} from '@/features/auth/model/return-path';

export function Component() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const [searchParams] = useSearchParams();

    function goBack() {
        const from = searchParams.get(RETURN_PARAM);
        // The state holds what was typed in a product form when the session expired during its save.
        void navigate(safeReturnPath(from, paths.products), {
            replace: true,
            state,
        });
    }

    // A save that is answered while the login request runs changes the address and the state. The form still calls the
    // function it had when "Sign in" was pressed, so that one looks up the latest `goBack`.
    const latestGoBack = useRef(goBack);
    useEffect(() => {
        latestGoBack.current = goBack;
    });

    return (
        <main className="flex min-h-dvh flex-col p-4 md:items-center md:justify-center">
            <PageTitle title="Sign in" />
            <Card
                padding="2xl"
                className="flex w-full flex-col gap-6 max-md:rounded-none max-md:border-0 max-md:p-0 md:max-w-104"
            >
                <Logo />
                <div className="flex flex-col gap-1">
                    <Text variant="page-title" tag="h1">
                        Sign in
                    </Text>
                    <Text className="text-muted-foreground">
                        Use the demo account to look around.
                    </Text>
                </div>
                <LoginForm
                    onLoggedIn={() => latestGoBack.current()}
                    sessionExpired={isSessionExpired(searchParams)}
                />
            </Card>
        </main>
    );
}
