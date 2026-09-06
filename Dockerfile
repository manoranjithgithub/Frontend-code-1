# Build once, configure at run time.
#
# The bundle is environment-agnostic: per-environment values live in
# assets/config/env.*.js and the correct one is selected on container start by
# docker/40-nimbuz-env.sh based on $ENV. The same image can therefore be
# promoted from dev to prod without a rebuild.
FROM node:22.12.0 AS build
WORKDIR /app
COPY package*.json /app/
RUN npm install --legacy-peer-deps
COPY . /app
RUN npm run build-prod

FROM nginxinc/nginx-unprivileged:1.25
COPY nginx.conf /etc/nginx/conf.d/default.conf

# nginx-unprivileged runs as uid 101; the entrypoint hook rewrites env.js in
# place, so the html tree must be writable by that user.
COPY --from=build --chown=101:101 /app/dist/nimbuz/browser /usr/share/nginx/html
COPY --chown=101:101 docker/40-nimbuz-env.sh /docker-entrypoint.d/40-nimbuz-env.sh
RUN chmod +x /docker-entrypoint.d/40-nimbuz-env.sh

# NOTE: no default ENV on purpose. The deployment must set it (docker run
# -e ENV=prod, or the Helm values that map to a container env var named ENV);
# the container refuses to start otherwise, so a missing value can never be
# mistaken for "dev".
