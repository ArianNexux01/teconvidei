# Frontend Te Convidei (Next.js, saída "standalone")

FROM node:20-alpine AS build
WORKDIR /app

# O endereço da API é incorporado no build: passe --build-arg NEXT_PUBLIC_API_URL=https://api.exemplo.ao
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
# Client ID OAuth do Google (o mesmo que GOOGLE_CLIENT_ID no backend). Vazio = sem botão do Google.
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
# Endereço público do site: links canónicos, sitemap, imagens de partilha e calendário
ARG NEXT_PUBLIC_SITE_URL=https://convideite.com
# Código de verificação da Google Search Console (opcional)
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=$NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION \
    NEXT_TELEMETRY_DISABLED=1

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build


FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
