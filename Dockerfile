FROM node:22.1.0
WORKDIR /app
COPY . /app
RUN npm install --legacy-peer-deps
ENTRYPOINT npm run start
