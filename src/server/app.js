import auth from 'express-zetkin-auth';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import express from 'express';
import path from 'path';
import Raven from 'raven';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import url from 'url';
import querystring from 'querystring';
import { match, RouterContext } from 'react-router';

import App from '../components/App';
import IntlReduxProvider from '../components/IntlReduxProvider';
import { loadLocaleHandler } from './locale';
import formEndpoints from './forms';
import preloader from './preloader';
import routes from '../components/routes';
import ops from './ops';
import { setPasswordResetToken } from '../actions/password';
import { organization } from '../store/orgs';
import { createLocalApiService } from '../utils/localApiData';
import { createLocalZetkin } from '../utils/localZetkin';
import localApiRouter, { localAuth } from './localApiRouter';

const packageJson = require('../../../package.json');


const SENTRY_DSN = process.env.SENTRY_DSN;
const USE_LOCAL_API = process.env.ZETKIN_USE_LOCAL_API == '1';
const localApiService = USE_LOCAL_API? createLocalApiService() : null;

if (SENTRY_DSN) {
    const ravenConfig = {
        release: packageJson.version,
        environment: process.env.NODE_ENV,
        tags: {
            domain: process.env.ZETKIN_DOMAIN,
        },
    };

    Raven.config(SENTRY_DSN, ravenConfig).install();
}


const authOpts = {
    secret: process.env.TOKEN_SECRET,
    ssl: (process.env.ZETKIN_USE_TLS == '1')
        && (process.env.NODE_ENV == 'production'),
    zetkinDomain: process.env.ZETKIN_DOMAIN,
    app: {
        id: process.env.ZETKIN_APP_ID,
        secret: process.env.ZETKIN_APP_KEY,
    }
};

export default function initApp(messages) {
    const app = express();
    const authHandlers = USE_LOCAL_API? localAuth(localApiService) : {
        initialize: auth.initialize(authOpts),
        login: auth.login(authOpts),
        logout: auth.logout(authOpts),
        validate: auth.validate(authOpts),
    };

    if (SENTRY_DSN) {
        app.use(Raven.requestHandler());
    }

    if (process.env.NODE_ENV !== 'production') {
        // When not in production, redirect requests for the main JS file to the
        // Webpack dev server running on localhost.
        app.get('/static/main.js', function(req, res) {
            let wpMainJs = url.format({
                hostname: process.env.WEBPACK_HOST || req.hostname,
                protocol: 'http',
                port: process.env.WEBPACK_PORT || 81,
                pathname: '/static/main.js',
            });

            res.redirect(303, wpMainJs);
        });
    }

    app.use('/favicon.ico', (req, res) => res.status(404).end());
    app.use('/static/', express.static(
        path.join(__dirname, '../../static'),
        { fallthrough: false }));

    app.use(cookieParser());
    app.use(bodyParser.urlencoded({ extended: true }));
    app.use(bodyParser.json());

    if (USE_LOCAL_API) {
        app.use((req, res, next) => {
            req.z = createLocalZetkin({
                service: localApiService,
                accessToken: req.cookies.apiAccessToken,
            });
            next();
        });
        app.use('/api/v1', localApiRouter(localApiService));
    }
    else {
        app.use(authHandlers.initialize);
    }

    app.get('/logout', authHandlers.logout);
    app.get('/login', authHandlers.login);

    app.get('/l10n', loadLocaleHandler());

    // Require authentication for some routes
    app.get('/dashboard', authHandlers.validate);
    app.get('/dashboard/*', authHandlers.validate);
    app.get('/settings', authHandlers.validate);
    app.get('/o/:orgId/groups/:groupId', authHandlers.validate);

    app.use('/ops', authHandlers.validate, ops);
    app.use(preloader(messages));

    app.get('*', (req, res, next) => {
        if (req.query.actionSignup) {
            const [ orgId, actionId, op ] = req.query.actionSignup.split('/');

            if (orgId && actionId && op) {
                let fragment = '';

                req.z.resource('orgs', orgId, 'actions', actionId)
                    .get()
                    .then(result => {
                        const actionData = result.data.data;
                        fragment = (new Date(actionData.start_time)).format('{yyyy}-{MM}-{dd}');

                        // Find user personId from list of memberships
                        const membershipList = req.store.getState().getIn(['orgs', 'membershipList']);
                        const membership = membershipList.get('items').find(val => (
                            val.getIn(['organization', 'id']) == orgId));
                        const personId = membership.getIn(['profile', 'id']);

                        const resource = req.z.resource('orgs', orgId, 'actions', actionId,
                            'responses', personId);

                        return (op == 'signup')? resource.put() : resource.del();
                    })
                    .then(() => {
                        res.redirect(307, url.format({
                            protocol: req.protocol,
                            host: req.get('host'),
                            pathname: req.path,
                            hash: fragment,
                        }));
                    })
                    .catch(err => {
                        res.redirect(307, url.format({
                            protocol: req.protocol,
                            host: req.get('host'),
                            pathname: req.path,
                        }));
                    });
            }
            else {
                next();
            }
        }
        else {
            next();
        }
    });

    // Prefer slug over ID for org pages
    app.get('/o/:orgId', (req, res, next) => {
        let org = organization(req.store.getState(), req.params.orgId);
        if (org) {
            let slug = org.get('slug');
            if (slug && slug != req.params.orgId) {
                res.redirect('/o/' + slug);
            }
            else {
                next();
            }
        }
        else {
            next();
        }
    });

    // For some routes, require user to be anonymous
    app.get(['/lost-password', '/reset-password'], (req, res, next) => {
        let state = req.store.getState();

        if (state.getIn(['user', 'data'])) {
            res.redirect('/dashboard');
        }
        else {
            next();
        }
    });

    app.use('/reset-password', (req, res, next) => {
        if ('token' in req.query) {
            req.store.dispatch(setPasswordResetToken(req.query.token));
            next();
        }
        else {
            res.redirect('/lost-password');
        }
    });

    app.use('/o/:orgId/connect', (req, res, next) => {
        req.z.resource('orgs', req.params.orgId, 'join_requests').post()
            .then(() => {
                res.redirect('/o/' + req.params.orgId);
            })
            .catch(err => {
                console.log(err);
                res.status(500);
            });
    });

    app.use('/o/:orgId/follow', (req, res, next) => {
        req.z.resource('users', 'me', 'following', req.params.orgId).put()
            .then(() => {
                res.redirect('/o/' + req.params.orgId);
            })
            .catch(err => {
                console.log(err);
                res.status(500);
            });
    });

    app.post('/o/:orgId/surveys/:surveyId', formEndpoints.survey);
    app.post('/forms/actionResponse', authHandlers.validate, formEndpoints.actionResponse);
    app.post('/lost-password', formEndpoints.lostPassword);
    app.post('/reset-password', formEndpoints.resetPassword);
    app.post('/register', formEndpoints.register);
    app.post('/o/:orgId', formEndpoints.register);

    // TODO: Better way of handling 404s
    app.use('/o/:org_id/campaigns/:campaign_id', (req, res, next) => {
        let orgId = req.params.org_id;
        let campaignId = req.params.campaign_id;
        let state = req.store.getState();

        if (organization(state, orgId)
            && state.getIn(['campaigns', 'campaignList', 'items', campaignId])) {
            next();
        }
        else {
            res.status(404);
            next();
        }
    });

    app.use((req, res, next) => {
        const JOIN_QUERY_PARAM = 'connect';
        const JOIN_COOKIE_NAME = 'orgsToConnect';
        const JOIN_COOKIE_EXP = 24 * 60 * 60 * 1000;

        let query = url.parse(req.url, true).query;
        let state = req.store.getState();
        let orgs = [];

        if (JOIN_QUERY_PARAM in query) {
            orgs.push(query[JOIN_QUERY_PARAM]);
        }

        let cookieOrgsJson = req.cookies[JOIN_COOKIE_NAME];

        try {
            let cookieOrgs = JSON.parse(cookieOrgsJson);
            cookieOrgs.forEach(orgId => {
                if (orgs.indexOf(orgId) < 0) {
                    orgs.push(orgId);
                }
            });
        }
        catch (err) {}

        if (orgs.length && state.getIn(['user', 'data', 'is_verified'])) {
            // Signed in and verified, so submit join requests to any org in
            // which the user is not already a member and clear the cookie.
            let promises = orgs
                .filter(orgId =>
                    !state.getIn(['orgs', 'orgList', 'items', orgId]))
                .map(orgId =>
                    req.z.resource('orgs', orgId, 'join_requests').post());

            res.clearCookie(JOIN_COOKIE_NAME);

            Promise.all(promises)
                .then(result => {
                    res.redirect(req.path);
                })
                .catch(err => {
                    next();
                });
        }
        else {
            let orgsJson = JSON.stringify(orgs);
            let cookieOpts = {
                maxAge: JOIN_COOKIE_EXP,
            };

            res.cookie(JOIN_COOKIE_NAME, orgsJson, cookieOpts);

            if (orgs.length && JOIN_QUERY_PARAM in query) {
                delete query[JOIN_QUERY_PARAM];
                let qs = querystring.stringify(query);
                res.redirect(qs.length? req.path + '?' + qs : req.path);
            }
            else {
                next();
            }
        }
    });

    app.post('/verify/resend', authHandlers.validate, function(req, res, next) {
        req.z.resource('/users/me').get()
            .then(function(result) {
                let user = result.data.data;

                if (user.is_verified) {
                    res.redirect('/dashboard');
                }
                else {
                    req.z.resource('users', 'me', 'verification_codes').post()
                        .then(function() {
                            next();
                        })
                        .catch(function(err) {
                            next();
                        });
                }
            })
            .catch(function() {
                next();
            });
    });

    app.get('/verify/:code', authHandlers.validate, function(req, res, next) {
        req.z.resource('/users/me').get()
            .then(function(result) {
                let user = result.data.data;

                if (user.email_is_verified) {
                    res.redirect('/dashboard');
                }
                else if ('code' in req.params) {
                    let code = req.params.code;

                    req.z.resource('users', 'me', 'verification_codes', code).put()
                        .then(function() {
                            res.redirect('/dashboard');
                        })
                        .catch(function(err) {
                            console.log(err);
                            next();
                        });
                }
                else {
                    next();
                }
            })
            .catch(function() {
                next();
            });
    });

    app.get('/verify', (req, res, next) => {
        let query = url.parse(req.url, true).query;
        if ('code' in query) {
            res.redirect('/verify/' + query.code);
        }
        else {
            next();
        }
    });

    app.post('/verify', function(req, res, next) {
        let data = {
            verification_code: req.body.code,
        };

        req.z.resource('users', 'me', 'verification_code').post(data)
            .then(function() {
                res.redirect('/dashboard');
            })
            .catch(function(err) {
                console.log('VERI ERR', err);
                next();
            });
    });

    if (SENTRY_DSN) {
        app.use(Raven.errorHandler());
    }

    app.use(function(req, res, next) {
        renderReactPage(App, req, res);
    });

    return app;
}

function renderReactPage(Component, req, res) {
    try {
        match({ routes, location: req.url }, (err, redirect, props) => {
            let html = ReactDOMServer.renderToString(
                React.createElement(IntlReduxProvider, { store: req.store },
                    React.createElement(RouterContext, props)));

            if (props.routes.find(r => r.id === '404')) {
                res.status(404);
            }

            // Prepend a doctype for HTML5 and to force standards mode in legacy
            // versions of Internet Explorer (e.g. 8).
            html = '<!DOCTYPE html>' + html;
            res.send(html);
        });
    }
    catch (err) {
        if (SENTRY_DSN) {
            Raven.captureException(err);
        }

        throw err; // TODO: Better error handling
    }
}
