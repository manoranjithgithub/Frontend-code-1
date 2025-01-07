FROM node:22.1.0 as build
ARG ENV
WORKDIR /app
COPY . /app
RUN npm install --legacy-peer-deps
RUN npm run build-$ENV

FROM nginx:1.26.2
COPY --from=build /app/dist/coreui-free-angular-admin-template/browser /usr/share/nginx/html