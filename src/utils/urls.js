const LOCAL_API_ENABLED = process.env.ZETKIN_USE_LOCAL_API == '1';

const domain = process.env.ZETKIN_DOMAIN;
const appUrlBase = process.env.ZETKIN_APP_URL || ('//www.' + domain);

export function apiUrl(path) {
    const apiPath = path.charAt(0) == '/'? path : '/' + path;

    if (LOCAL_API_ENABLED) {
        return '/api/v1' + apiPath;
    }

    return '//api.' + domain + '/v1' + apiPath;
}

export function appUrl(path) {
    const appPath = path || '';

    if (LOCAL_API_ENABLED) {
        return appPath || '/';
    }

    return appUrlBase + appPath;
}

export function callUrl(path) {
    const callPath = path || '/';

    if (LOCAL_API_ENABLED) {
        return '/call' + callPath;
    }

    return '//call.' + domain + callPath;
}

export function loginUrl(redirPath) {
    if (LOCAL_API_ENABLED) {
        return '/login?redirPath=' + encodeURIComponent(redirPath || '/dashboard');
    }

    return appUrl(redirPath || '/dashboard');
}

export function settingsUrl() {
    return appUrl('/settings');
}

export function organizeUrl() {
    if (LOCAL_API_ENABLED) {
        return null;
    }

    return appUrl('/organize');
}

export function orgAvatarUrl(orgId) {
    return apiUrl('/orgs/' + orgId + '/avatar');
}

export function userAvatarUrl(userId) {
    return apiUrl('/users/' + userId + '/avatar');
}
