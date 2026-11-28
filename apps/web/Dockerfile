FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm install
COPY apps/web apps/web
RUN npm --workspace apps/web run build
EXPOSE 5173
CMD ["npm", "--workspace", "apps/web", "run", "preview"]
