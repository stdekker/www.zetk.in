import { createLocalApiService } from './localApiData';

function normalizeParts(parts) {
    if (parts.length == 1 && typeof parts[0] == 'string'
        && parts[0].charAt(0) == '/') {
        return parts[0].split('/').filter(part => part.length);
    }

    return parts.map(part => part.toString()).filter(part => part.length);
}

function createResource(client, parts) {
    return {
        _meta: null,

        meta(meta) {
            this._meta = meta;
            return this;
        },

        get(offset, limit, filters) {
            return client.request('GET', parts, null, this._meta, filters);
        },

        post(data) {
            return client.request('POST', parts, data, this._meta);
        },

        put(data) {
            return client.request('PUT', parts, data, this._meta);
        },

        patch(data) {
            return client.request('PATCH', parts, data, this._meta);
        },

        del(data) {
            return client.request('DELETE', parts, data, this._meta);
        },
    };
}

export function createLocalZetkin(options) {
    const opts = options || {};
    const service = opts.service || null;
    const client = {
        baseUrl: opts.baseUrl || '/api/v1',
        accessToken: opts.accessToken || null,

        configure(config) {
            if (config && config.baseUrl) {
                this.baseUrl = config.baseUrl;
            }
        },

        setAccessToken(accessToken) {
            this.accessToken = accessToken;
        },

        resource(...parts) {
            return createResource(this, normalizeParts(parts));
        },

        request(method, parts, data, meta, filters) {
            if (service) {
                return new Promise((resolve, reject) => {
                    try {
                        resolve(service.handle(method, parts, data, {
                            accessToken: this.accessToken,
                            filters,
                            meta,
                        }));
                    }
                    catch (err) {
                        reject(err);
                    }
                });
            }

            let url = this.baseUrl + '/' + parts.map(encodeURIComponent).join('/');
            let fetchOpts = {
                method,
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                },
            };

            if (this.accessToken) {
                fetchOpts.headers.Authorization = 'Bearer ' + this.accessToken;
            }

            if (data) {
                fetchOpts.body = JSON.stringify(data);
            }

            if (filters && filters.length) {
                url += '?filters=' + encodeURIComponent(JSON.stringify(filters));
            }

            return fetch(url, fetchOpts)
                .then(res => {
                    if (!res.ok) {
                        let err = new Error(res.statusText);
                        err.status = res.status;
                        throw err;
                    }

                    return res.json();
                })
                .then(result => ({
                    data: result,
                    meta,
                }));
        },
    };

    return client;
}

export default createLocalZetkin({
    service: typeof window == 'undefined'? createLocalApiService() : null,
});
