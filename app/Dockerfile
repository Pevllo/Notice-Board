# Stage 1: build the React files.
FROM node:24-alpine AS client
WORKDIR /build
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: the image that actually runs. It holds only the server and the built files.
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/index.js server/db.js ./
COPY --from=client /build/dist /app/client/dist
USER node
EXPOSE 3000
# Start Node directly, not through npm, so it receives the stop signal.
CMD ["node", "index.js"]
