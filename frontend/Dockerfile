# syntax=docker/dockerfile:1

# ---- deps + build -----------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
# devDependencies incluses : "next build" a besoin de TypeScript.
RUN npm ci

# NEXT_PUBLIC_API_URL est inlinee dans le bundle client au moment du build.
# Vide par defaut : le navigateur appelle l'API en relatif (/api/...) sur la meme origine,
# le reverse-proxy routant /api vers le backend (docs/diagrams/deployment.puml).
ARG NEXT_PUBLIC_API_URL=""
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

# Contexte filtre par .dockerignore. public/ est vide (donc absent d'un clone Git) :
# on le cree pour que l'etape de production puisse toujours le copier.
COPY . .
RUN mkdir -p public && npm run build

# ---- production ---------------------------------------------------------
FROM node:22-alpine AS production
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

RUN addgroup -S app && adduser -S app -G app

# Sortie "standalone" (next.config.ts) : server.js + dependances tracees, sans npm install.
# Les assets statiques et public/ ne sont pas copies dans standalone par Next.
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public

USER app
EXPOSE 3000
CMD ["node", "server.js"]
