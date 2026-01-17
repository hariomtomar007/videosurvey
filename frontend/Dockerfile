# ---- Base image ----
FROM node:20-alpine

# ---- Set working directory ----
WORKDIR /app

# ---- Copy dependency files first (better caching) ----
COPY package.json package-lock.json* ./

# ---- Install dependencies ----
RUN npm install

# ---- Copy rest of the app ----
COPY . .

# ---- Build Next.js app ----
RUN npm run build

# ---- Expose Next.js port ----
EXPOSE 3000

# ---- Start Next.js ----
CMD ["npm", "run", "dev"]
