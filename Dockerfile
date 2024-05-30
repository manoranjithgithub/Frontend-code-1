FROM node:22.1.0
WORKDIR /app
COPY . /app
RUN npm install --legacy-peer-deps
ENTRYPOINT ng serve --host 0.0.0.0 --port 80
