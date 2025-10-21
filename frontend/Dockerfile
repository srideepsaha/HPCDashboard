# --- Build stage ---
FROM node:20-alpine AS build
WORKDIR /app

# Copy manifests first for caching
COPY package*.json ./

# Try a clean, reproducible install. If lockfile is out of date, refresh it.
# 1) npm ci        -> fails when package-lock.json doesn't match package.json
# 2) npm install   -> updates package-lock.json inside the image
# (We then proceed with the installed deps for the build.)
RUN npm ci || npm install --no-audit --no-fund

# Now copy the rest of the app
COPY . .
ARG REACT_APP_CLERK_PUBLISHABLE_KEY
ENV REACT_APP_CLERK_PUBLISHABLE_KEY=$REACT_APP_CLERK_PUBLISHABLE_KEY
RUN npm run build

# --- Runtime stage ---
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
