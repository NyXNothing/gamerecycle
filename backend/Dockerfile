FROM node:22-alpine

WORKDIR /app

# Install dependency dulu agar layer ini di-cache selama package.json tidak berubah.
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

# Folder foto upload, dimiliki user "node" (bukan root) demi keamanan.
RUN mkdir -p uploads && chown -R node:node /app
USER node

EXPOSE 4000

# Seed (dilewati otomatis jika database sudah terisi), lalu jalankan API.
CMD ["sh", "-c", "node src/Database/seed.js && node src/server.js"]
