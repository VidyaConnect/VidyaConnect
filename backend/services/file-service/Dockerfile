FROM node:22-alpine

WORKDIR /app

COPY shared ./shared
RUN npm install --prefix ./shared

COPY file-service ./file-service

WORKDIR /app/file-service

ENV DATABASE_URL="postgresql://vidyaconnect_user:localpassword@localhost:5432/vidyaconnect?schema=file"

RUN npm install
RUN npx prisma generate

EXPOSE 3006

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
