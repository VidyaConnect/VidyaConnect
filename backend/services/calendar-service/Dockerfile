FROM node:22-alpine

# Prisma's engine needs openssl on Alpine
RUN apk add --no-cache openssl

WORKDIR /app

# shared package (package.json points to file:../shared)
COPY shared ./shared
RUN npm install --prefix ./shared

COPY calendar-service/package.json ./calendar-service/package.json
WORKDIR /app/calendar-service

ENV DATABASE_URL="postgresql://vidyaconnect_user:localpassword@localhost:5432/vidyaconnect?schema=calendar"

RUN npm install
COPY calendar-service/prisma ./prisma
COPY calendar-service/prisma.config.ts ./prisma.config.ts
RUN npx prisma generate
COPY calendar-service/src ./src

EXPOSE 3010

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
