FROM phusion/baseimage:0.11
LABEL maintainer="Richard Olsson <r@richardolsson.se>"

ARG NODE_ENV=production
ARG ZETKIN_DOMAIN=zetk.in
ARG ZETKIN_USE_LOCAL_API=0
ARG ZETKIN_USE_TLS=1
ARG NODE_VERSION=11.15.0

# Install node

ENV DEBIAN_FRONTEND=noninteractive
RUN \
	apt-get update && \
	apt-get install -q -y --allow-downgrades --allow-remove-essential \
		--allow-change-held-packages --fix-missing build-essential ca-certificates curl git libpng-dev xz-utils
RUN curl -fsSLO "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz"
RUN tar -xJf "node-v${NODE_VERSION}-linux-x64.tar.xz" -C /usr/local --strip-components=1
RUN rm "node-v${NODE_VERSION}-linux-x64.tar.xz"

# Setup app service

RUN mkdir /etc/service/app
ADD env/app/run.sh /etc/service/app/run

# Install app

WORKDIR /var/app

ENV NODE_ENV=${NODE_ENV}
ENV ZETKIN_DOMAIN=${ZETKIN_DOMAIN}
ENV ZETKIN_USE_LOCAL_API=${ZETKIN_USE_LOCAL_API}
ENV ZETKIN_USE_TLS=${ZETKIN_USE_TLS}

## First install deps only, to improve image rebuild performance

COPY package.json ./
RUN npm install

## Install the app itself

ENV NODE_ICU_DATA=node_modules/full-icu

COPY . ./

# Init

CMD ["/sbin/my_init"]
