# Zetkin Activist Portal, www.zetk.in
This is the main front-end for Zetkin, the platform for organizing activism.

Zetkin is developed by the Zetkin Foundation and friends. If you want to learn
more about Zetkin or help out with development, you can find more information
at [the Zetkin Foundation website](http://www.zetkin.org) or
[The Zetkin Manual](http://manual.zetkin.org).

## Getting started
To get started with development you need [Docker](https://www.docker.com).
Install Docker for your platform before proceeding.

First clone the repository. Make sure that you include the git submodules by
including the `--recursive` flag.

```bash
$ git clone --recursive https://github.com/zetkin/www.zetk.in.git
```

If you have already cloned the repository without `--recursive`, you can achieve
the same effect manually. You also need to do this after every new pull.

```bash
$ git submodule init
$ git submodule update
```

Once you have cloned the repository, build the Docker image:

```bash
$ ./bin/build_dev
```

Docker will download all the requirements and create an image which you can
then use to run the Zetkin Activist portal on `http://localhost:8080`.

```bash
$ ./bin/run_dev
```

The development version contains build scripts, component hot loading and
other features to ease development. By default, the app is served from
`http://localhost:8080` and the webpack dev server serves assets from
`http://127.0.0.1:81/static/`. The default development stack uses a local
in-memory fixture API and local login flow, so `api.dev.zetkin.org` and
`login.dev.zetkin.org` are not required.

If you want to use the old `www.dev.zetkin.org` development flow with the
external Zetkin dev API, opt out of the local API and add a hosts-file entry
that maps `www.dev.zetkin.org` to your localhost.

```
127.0.0.1       www.dev.zetkin.org
```

For example:

```bash
$ ZETKIN_USE_LOCAL_API=0 ZETKIN_DOMAIN=dev.zetkin.org ZETKIN_LOGIN_URL=http://login.dev.zetkin.org WEBPACK_HOST=www.dev.zetkin.org ./bin/run_dev
```

This ensures that you can sign in to your local version of the portal using the
development version of the Zetkin Platform API (`api.dev.zetkin.org`). In that
mode, point your browser to `www.dev.zetkin.org:8080`. Edit javascript code and
components will be reloaded instantly in your browser.

__NOTE__: SCSS files are not hot reloaded. You must reload the page, or install
a browser extension to reload just the CSS files, to see changes after editing
SCSS.
