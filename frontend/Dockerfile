# UrbanAI Frontend - React build + Nginx
# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* yarn.lock* ./
RUN yarn install --frozen-lockfile 2>/dev/null || npm ci --legacy-peer-deps 2>/dev/null || npm install --legacy-peer-deps

COPY . .

# Same-origin: frontend uses /api; nginx will proxy to backend
ARG REACT_APP_BACKEND_URL=amc.demoapi.agrayianailabs.com
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL

RUN yarn build 2>/dev/null || npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine

COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
