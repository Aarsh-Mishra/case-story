FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN apk add --no-cache python3 make g++ && npm install
COPY apps/api apps/api
COPY db db
RUN npm --workspace apps/api run build
EXPOSE 3000
CMD ["sh", "-c", "npm --workspace apps/api run db:seed && npm --workspace apps/api start"]
