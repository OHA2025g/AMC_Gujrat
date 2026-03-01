# UrbanAI Frontend - React build + Nginx

############################
# Stage 1: Build React App
############################
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files from frontend folder
COPY frontend/package.json frontend/package-lock.json* frontend/yarn.lock* ./

# Install dependencies
RUN yarn install --frozen-lockfile 2>/dev/null || \
    npm ci --legacy-peer-deps 2>/dev/null || \
    npm install --legacy-peer-deps

# Copy entire frontend source
COPY frontend/ .

# Inject backend URL at build time
ARG REACT_APP_BACKEND_URL=https://amc.demoapi.agrayianailabs.com
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL

# Build React app
RUN yarn build 2>/dev/null || npm run build


############################
# Stage 2: Serve with Nginx
############################
FROM nginx:alpine

# Copy built React files
COPY --from=builder /app/build /usr/share/nginx/html

# Copy nginx config
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
