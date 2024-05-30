FROM node:22.1.0 as build
WORKDIR /app
COPY . /app
RUN npm install --legacy-peer-deps
RUN npm run build

FROM nginx:1.26
COPY --from=build /app /usr/share/nginx/html
