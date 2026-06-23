export const LOCAL_API_TOKEN = 'local-dev-token';

function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function addDays(days, hour) {
    let date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour || 10, 0, 0, 0);
    return date.toISOString();
}

function addHours(isoDate, hours) {
    let date = new Date(isoDate);
    date.setHours(date.getHours() + hours);
    return date.toISOString();
}

function normalizeParts(parts) {
    if (parts.length == 1 && typeof parts[0] == 'string'
        && parts[0].charAt(0) == '/') {
        return parts[0].split('/').filter(part => part.length);
    }

    return parts.map(part => part.toString()).filter(part => part.length);
}

export function createLocalApiService() {
    const org = {
        id: 1,
        slug: 'local-org',
        title: 'Local Development Organization',
        country: 'SE',
        info_text: 'A deterministic organization served by the local development API.',
        sub_orgs: [],
    };

    const recommendedOrg = {
        id: 2,
        slug: 'recommended-org',
        title: 'Recommended Fixture Organization',
        country: 'SE',
        info_text: 'An organization available for recommendation and follow testing.',
        sub_orgs: [],
    };

    const user = {
        id: 501,
        first_name: 'Local',
        last_name: 'Developer',
        email: 'local@example.com',
        phone: '+46700000000',
        lang: 'en',
        level: 2,
        is_verified: true,
        email_is_verified: true,
    };

    const membership = {
        id: 1001,
        role: 'admin',
        follow: true,
        organization: org,
        profile: {
            id: 601,
            first_name: user.first_name,
            last_name: user.last_name,
            email: user.email,
            phone: user.phone,
        },
    };

    const campaign = {
        id: 101,
        title: 'Local Campaign',
        info_text: 'Fixture campaign with upcoming actions for local development.',
        organization: org,
    };

    const location = {
        id: 701,
        title: 'Local Square',
        lat: 59.3293,
        lng: 18.0686,
    };

    const actions = [
        {
            id: 10001,
            title: 'Hand out flyers',
            info_text: 'Meet voters and distribute campaign material.',
            start_time: addDays(1, 10),
            end_time: addHours(addDays(1, 10), 2),
            activity: { id: 801, title: 'Canvassing' },
            campaign: campaign,
            location: location,
            num_participants_required: 5,
            num_participants_available: 2,
        },
        {
            id: 10002,
            title: 'Phone bank',
            info_text: 'Call supporters from the office.',
            start_time: addDays(2, 18),
            end_time: addHours(addDays(2, 18), 2),
            activity: { id: 802, title: 'Calling' },
            campaign: campaign,
            location: { ...location, id: 702, title: 'Local Office' },
            num_participants_required: 4,
            num_participants_available: 4,
        },
        {
            id: 10003,
            title: 'Street stall',
            info_text: 'Staff the local information table.',
            start_time: addDays(4, 12),
            end_time: addHours(addDays(4, 12), 3),
            activity: { id: 803, title: 'Outreach' },
            campaign: campaign,
            location: { ...location, id: 703, title: 'Central Station' },
            num_participants_required: 3,
            num_participants_available: 1,
        },
    ];

    const survey = {
        id: 201,
        title: 'Local Volunteer Survey',
        info_text: 'A local survey fixture for form submission testing.',
        signature: 'allow_anonymous',
        organization: org,
        elements: [
            {
                id: 9001,
                type: 'text',
                text_block: {
                    header: 'Tell us how you want to help',
                    content: 'This survey is stored only in the local in-memory fixture API.',
                },
            },
            {
                id: 9002,
                type: 'question',
                question: {
                    id: 9002,
                    question: 'Which activity sounds most useful?',
                    description: '',
                    response_type: 'options',
                    response_config: { widget_type: 'radio' },
                    options: [
                        { id: 1, text: 'Canvassing' },
                        { id: 2, text: 'Calling' },
                        { id: 3, text: 'Outreach' },
                    ],
                },
            },
            {
                id: 9003,
                type: 'question',
                question: {
                    id: 9003,
                    question: 'Anything the team should know?',
                    description: '',
                    response_type: 'text',
                    response_config: {},
                    options: [],
                },
            },
        ],
    };

    const group = {
        id: 301,
        title: 'Local Organizers',
        description: 'People listed in this local fixture group.',
        organization: org,
    };

    const members = [
        {
            id: 601,
            first_name: 'Local',
            last_name: 'Developer',
            email: 'local@example.com',
            phone: '+46700000000',
            role: 'manager',
        },
        {
            id: 602,
            first_name: 'Fixture',
            last_name: 'Member',
            email: 'member@example.com',
            phone: '+46700000001',
            role: null,
        },
    ];

    const state = {
        user,
        organizations: [ org, recommendedOrg ],
        memberships: [ membership ],
        campaigns: [ campaign ],
        actions,
        actionResponses: [],
        callAssignments: [],
        surveys: [ survey ],
        groups: [ group ],
        groupMembers: {
            301: members,
        },
        submissions: [],
        resetTokens: [],
    };

    function isAuthenticated(accessToken) {
        return accessToken == LOCAL_API_TOKEN;
    }

    function requireAuth(accessToken) {
        if (!isAuthenticated(accessToken)) {
            let err = new Error('Unauthorized');
            err.status = 401;
            throw err;
        }
    }

    function response(data, meta) {
        return {
            data: {
                data: clone(data),
            },
            meta,
        };
    }

    function notFound() {
        let err = new Error('Not found');
        err.status = 404;
        throw err;
    }

    function findOrg(idOrSlug) {
        return state.organizations.find(item =>
            item.id.toString() == idOrSlug.toString() || item.slug == idOrSlug);
    }

    function findCampaign(campaignId) {
        return state.campaigns.find(item => item.id.toString() == campaignId.toString());
    }

    function findAction(actionId) {
        return state.actions.find(item => item.id.toString() == actionId.toString());
    }

    function findSurvey(surveyId) {
        return state.surveys.find(item => item.id.toString() == surveyId.toString());
    }

    function findGroup(groupId) {
        return state.groups.find(item => item.id.toString() == groupId.toString());
    }

    function filterFuture(items, filters) {
        if (!filters || !filters.length) {
            return items;
        }

        let startFilter = filters.find(filter =>
            filter[0] == 'start_time' && filter[1] == '>');

        if (!startFilter) {
            return items;
        }

        let threshold = new Date(startFilter[2]);
        return items.filter(item => new Date(item.start_time) > threshold);
    }

    function methodNotAllowed() {
        let err = new Error('Method not allowed');
        err.status = 405;
        throw err;
    }

    function handle(method, resourceParts, data, options) {
        const parts = normalizeParts(resourceParts);
        const opts = options || {};
        const token = opts.accessToken;

        if (method == 'GET' && parts[0] == 'users' && parts[1] == 'me') {
            requireAuth(token);

            if (parts.length == 2) {
                return response(state.user, opts.meta);
            }

            if (parts[2] == 'memberships') {
                if (parts.length == 3) {
                    return response(state.memberships, opts.meta);
                }

                if (methodNotAllowed) {
                    return methodNotAllowed();
                }
            }

            if (parts[2] == 'following' && parts.length == 3) {
                return response(state.memberships.filter(item => item.follow), opts.meta);
            }

            if (parts[2] == 'recommended_organizations') {
                return response([ recommendedOrg ], opts.meta);
            }

            if (parts[2] == 'actions') {
                return response(filterFuture(state.actionResponses
                    .map(item => findAction(item.action_id))
                    .filter(item => !!item), opts.filters), opts.meta);
            }

            if (parts[2] == 'action_responses') {
                return response(state.actionResponses, opts.meta);
            }

            if (parts[2] == 'call_assignments') {
                return response(state.callAssignments, opts.meta);
            }
        }

        if (method == 'PATCH' && parts[0] == 'users' && parts[1] == 'me') {
            requireAuth(token);
            Object.assign(state.user, data || {});
            state.memberships[0].profile.email = state.user.email;
            return response(state.user, opts.meta);
        }

        if (method == 'POST' && parts[0] == 'users' && parts.length == 1) {
            const newUser = {
                id: state.user.id + state.submissions.length + 1,
                first_name: data.first_name,
                last_name: data.last_name,
                email: data.email,
                phone: data.phone || '',
                lang: 'en',
                level: 2,
                is_verified: true,
                email_is_verified: true,
            };
            return response(newUser, opts.meta);
        }

        if (method == 'POST' && parts[0] == 'password_reset_tokens') {
            const tokenValue = state.user.id + '$local-reset-code';
            state.resetTokens.push({ email: data.email, token: tokenValue });
            return response({ token: tokenValue }, opts.meta);
        }

        if (method == 'POST' && parts[0] == 'users'
            && parts[2] == 'password') {
            return response({ changed: true }, opts.meta);
        }

        if (parts[0] == 'users' && parts[1] == 'me' && parts[2] == 'following') {
            requireAuth(token);
            let orgId = parts[3];
            let membership = state.memberships.find(item =>
                item.organization.id.toString() == orgId);

            if (!membership) {
                let organization = findOrg(orgId);
                if (!organization) {
                    notFound();
                }

                membership = {
                    id: 1000 + state.memberships.length + 1,
                    role: null,
                    follow: false,
                    organization,
                    profile: state.memberships[0].profile,
                };
                state.memberships.push(membership);
            }

            if (method == 'PUT') {
                membership.follow = true;
                return response(membership, opts.meta);
            }

            if (method == 'DELETE') {
                membership.follow = false;
                return response({}, opts.meta);
            }
        }

        if (method == 'DELETE' && parts[0] == 'users' && parts[1] == 'me'
            && parts[2] == 'memberships') {
            requireAuth(token);
            const orgId = parts[3];
            state.memberships = state.memberships.filter(item =>
                item.organization.id.toString() != orgId);
            return response({}, opts.meta);
        }

        if (method == 'GET' && parts[0] == 'orgs') {
            const orgId = parts[1];
            const organization = findOrg(orgId);
            if (!organization) {
                notFound();
            }

            if (parts.length == 2) {
                return response(organization, opts.meta);
            }

            if (parts[2] == 'campaigns') {
                if (parts.length == 3) {
                    return response(state.campaigns.filter(item =>
                        item.organization.id == organization.id), opts.meta);
                }

                const campaignItem = findCampaign(parts[3]);
                if (!campaignItem) {
                    notFound();
                }

                if (parts.length == 4) {
                    return response(campaignItem, opts.meta);
                }

                if (parts[4] == 'actions') {
                    return response(filterFuture(state.actions.filter(item =>
                        item.campaign.id == campaignItem.id), opts.filters), opts.meta);
                }
            }

            if (parts[2] == 'actions' && parts.length == 3) {
                return response(filterFuture(state.actions.filter(item =>
                    item.campaign.organization.id == organization.id), opts.filters), opts.meta);
            }

            if (parts[2] == 'groups') {
                const groupItem = findGroup(parts[3]);
                if (!groupItem) {
                    notFound();
                }

                if (parts.length == 4) {
                    return response(groupItem, opts.meta);
                }

                if (parts[4] == 'members') {
                    return response(state.groupMembers[groupItem.id] || [], opts.meta);
                }
            }

            if (parts[2] == 'surveys') {
                const surveyItem = findSurvey(parts[3]);
                if (!surveyItem) {
                    notFound();
                }

                return response(surveyItem, opts.meta);
            }
        }

        if (method == 'POST' && parts[0] == 'orgs' && parts[2] == 'join_requests') {
            requireAuth(token);
            const organization = findOrg(parts[1]);
            if (!organization) {
                notFound();
            }

            let membership = state.memberships.find(item =>
                item.organization.id == organization.id);
            if (!membership) {
                membership = {
                    id: 1000 + state.memberships.length + 1,
                    role: null,
                    follow: true,
                    organization,
                    profile: state.memberships[0].profile,
                };
                state.memberships.push(membership);
            }

            return response(membership.profile, opts.meta);
        }

        if ((method == 'PUT' || method == 'DELETE') && parts[0] == 'orgs'
            && parts[2] == 'actions' && parts[4] == 'responses') {
            requireAuth(token);
            const actionId = parts[3].toString();
            const actionItem = findAction(actionId);
            if (!actionItem) {
                notFound();
            }

            state.actionResponses = state.actionResponses.filter(item =>
                item.action_id.toString() != actionId);

            if (method == 'PUT') {
                const responseData = {
                    id: 2000 + state.actionResponses.length + 1,
                    action_id: parseInt(actionId),
                    person_id: parseInt(parts[5]),
                    response: 'yes',
                };
                state.actionResponses.push(responseData);
                return response(responseData, opts.meta);
            }

            return response({}, opts.meta);
        }

        if (method == 'POST' && parts[0] == 'orgs'
            && parts[2] == 'surveys' && parts[4] == 'submissions') {
            state.submissions.push({
                id: 3000 + state.submissions.length + 1,
                survey_id: parseInt(parts[3]),
                ...data,
            });
            return response(state.submissions[state.submissions.length - 1], opts.meta);
        }

        notFound();
    }

    return {
        handle,
        isAuthenticated,
    };
}
