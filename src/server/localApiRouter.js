import express from 'express';

import { LOCAL_API_TOKEN } from '../utils/localApiData';

function accessToken(req) {
    const auth = req.get('Authorization') || '';

    if (auth.indexOf('Bearer ') == 0) {
        return auth.substr(7);
    }

    return req.cookies.apiAccessToken;
}

export default function localApiRouter(service) {
    const router = express.Router();

    router.get('/orgs/:id/avatar', (req, res) => {
        res.redirect(303, '/static/images/social_image.jpg');
    });

    router.get('/users/:id/avatar', (req, res) => {
        res.redirect(303, '/static/images/social_image.jpg');
    });

    router.all('*', (req, res) => {
        let filters = [];
        if (req.query.filters) {
            try {
                filters = JSON.parse(req.query.filters);
            }
            catch (err) {}
        }

        try {
            let result = service.handle(req.method, req.path.split('/').filter(Boolean),
                req.body, {
                    accessToken: accessToken(req),
                    filters,
                });

            res.json(result.data);
        }
        catch (err) {
            res.status(err.status || 500).json({
                error: err.message || 'Local API error',
            });
        }
    });

    return router;
}

export function localAuth(service) {
    return {
        login(req, res) {
            const redirPath = req.query.redirPath || '/dashboard';

            res.cookie('apiAccessToken', LOCAL_API_TOKEN, {
                httpOnly: false,
                sameSite: 'lax',
            });
            res.redirect(redirPath);
        },

        logout(req, res) {
            res.clearCookie('apiAccessToken');
            res.redirect('/');
        },

        validate(req, res, next) {
            if (service.isAuthenticated(req.cookies.apiAccessToken)) {
                next();
            }
            else {
                res.redirect('/login?redirPath=' + encodeURIComponent(req.originalUrl));
            }
        },
    };
}
