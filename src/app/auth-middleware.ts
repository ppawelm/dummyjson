import { redirect, type MiddlewareFunction } from 'react-router';
import { paths } from '@/config/paths';
import {
    loginUrl,
    RETURN_PARAM,
    safeReturnPath,
} from '@/features/auth/model/return-path';
import { getAccessToken } from '@/lib/auth';

/** Sends a visitor without a token to the login page, which brings them back here afterwards. */
export const requireLogin: MiddlewareFunction = ({ request }) => {
    if (!getAccessToken()) {
        const { pathname, search } = new URL(request.url);
        throw redirect(loginUrl(paths.login, pathname + search));
    }
};

/** Sends a logged-in user on to the page they came for, instead of showing the login form. */
export const skipLoginWhenLoggedIn: MiddlewareFunction = ({ request }) => {
    if (getAccessToken()) {
        const from = new URL(request.url).searchParams.get(RETURN_PARAM);
        throw redirect(safeReturnPath(from, paths.products));
    }
};
