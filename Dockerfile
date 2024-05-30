FROM node:22.1.0 as build
WORKDIR /app
COPY . /app
RUN npm install --legacy-peer-deps
RUN npm run build

FROM nginx:1.17.1-alpine
COPY --from=build /app/dist/coreui-free-angular-admin-template/browser /usr/share/nginx/html
