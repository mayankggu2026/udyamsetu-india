# UdyamSetu India - single container: Express API + built React app
FROM node:22-slim

WORKDIR /app

# Install dependencies first (cached layer)
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Copy the source and build the front end
COPY . .
RUN npx vite build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Starts without any API key. AI features fall back to the built-in rule engine.
CMD ["npx", "tsx", "server.ts"]
