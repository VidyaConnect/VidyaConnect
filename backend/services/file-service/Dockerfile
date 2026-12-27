FROM node:22-alpine

WORKDIR /app

# Copy the shared package into the container
COPY shared /shared

# Install the shared package's own dependencies
RUN cd /shared && npm install --omit=dev

# Copy the file-service application
COPY file-service/ ./

# Install dependencies using the correct Linux path
RUN npm pkg set "dependencies.@vidyaconnect/shared=file:/shared" \
    && rm -f package-lock.json \
    && npm install

EXPOSE 3006

CMD ["npm", "start"]