import { replace, type MiddlewareFunction } from 'react-router';
import { paths } from '@/config/paths';
import {
    loginUrl,
    RETURN_PARAM,
    safeReturnPath,
} from '@/features/auth/model/return-path';
import { getAccessToken } from '@/lib/auth';

// Both redirects replace the history entry, so Back skips the guarded page instead of being sent here again.

/** Sends a visitor without a token to the login page, which brings them back here afterwards. */
export const requireLogin: MiddlewareFunction = ({ request }) => {
    if (!getAccessToken()) {
        const { pathname, search } = new URL(request.url);
        throw replace(loginUrl(paths.login, pathname + search));
    }
};

/** Sends a logged-in user on to the page they came for, instead of showing the login form. */
export const skipLoginWhenLoggedIn: MiddlewareFunction = ({ request }) => {
    if (getAccessToken()) {
        const from = new URL(request.url).searchParams.get(RETURN_PARAM);
        throw replace(safeReturnPath(from, paths.products));
    }
};
