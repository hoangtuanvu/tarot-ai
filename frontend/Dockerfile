FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
# debug (remove later)
RUN ls -la /app && ls -la /app/build

FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/build ./build

EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
