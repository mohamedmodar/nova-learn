# --- Stage 1: Build the React + Vite production bundle ---
FROM node:20-alpine AS builder

WORKDIR /app

# Copy lockfile and package manifest first to leverage Docker layer cache
COPY frontend/package.json frontend/package-lock.json ./

RUN npm ci

# Copy frontend source code (.dockerignore excludes node_modules and dist)
COPY frontend/ ./

# Vite injects VITE_* variables into the static bundle during build
ARG VITE_API_URL=http://localhost:8000
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# --- Stage 2: Serve the built static site with lightweight Nginx ---
FROM nginx:1.27-alpine

# Custom Nginx config to support React Router (SPA fallback to index.html)
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

# Copy only the compiled static assets from Stage 1 (leaves Node & node_modules behind)
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
