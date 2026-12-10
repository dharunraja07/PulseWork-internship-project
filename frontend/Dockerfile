FROM node:26-alpine AS builder

WORKDIR ./app

COPY package.json package-lock.json .

RUN npm install

COPY . .

RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# EXPOSE 5173


# CMD ["npm", "run","dev","--","--host"]