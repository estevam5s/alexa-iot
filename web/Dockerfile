# ---------------------------------------------------------------------------
# O painel rodando na sua máquina, sem Node instalado.
#
# Serve para quem quer o painel na rede local sem depender da Vercel — numa
# Raspberry, num servidor de casa, ao lado do Home Assistant. O aplicativo de
# computador não cabe aqui: ele é janela nativa e usa a webview do sistema, que
# um contêiner não tem.
#
#   docker build -t alexaiot-painel -f web/Dockerfile web
#   docker run --rm -p 3000:3000 --env-file web/.env.local alexaiot-painel
#
# O --env-file é obrigatório: sem as chaves do Supabase o painel sobe e não
# autentica ninguém. E é por isso que elas entram em execução, e não na imagem:
# chave copiada para dentro da imagem viaja junto com ela.
# ---------------------------------------------------------------------------

FROM node:22-alpine AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
# npm ci em vez de install: respeita o lock e falha se ele estiver desatualizado,
# que é o que se quer numa imagem que precisa ser reproduzível.
RUN npm ci

FROM node:22-alpine AS construcao
WORKDIR /app
COPY --from=dependencias /app/node_modules ./node_modules
COPY . .

# As NEXT_PUBLIC_* são embutidas no bundle durante o build, então precisam
# existir aqui. Os valores reais entram por --build-arg; estes padrões só
# deixam o build passar. Nenhuma chave secreta entra nesta lista: as de servidor
# (service_role, senha do broker) são lidas em execução, como deve ser.
ARG NEXT_PUBLIC_SUPABASE_URL=https://exemplo.supabase.co
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=chave-anon-de-exemplo
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

# `build:sem-geradores` e não `build`: o script normal roda gerar-readme.mjs e
# gerar-codigos.mjs, que vivem em ../scripts — fora do contexto do Docker, que
# é a pasta web/. Os arquivos que eles produzem já estão versionados, então
# aqui basta o next build. Com o script normal, esta imagem não constrói.
RUN npm run build:sem-geradores

FROM node:22-alpine AS producao
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Usuário sem privilégio: contêiner que roda como root não tem por quê, e um
# dia isso vira a diferença entre um bug e um problema.
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

COPY --from=construcao /app/public ./public
COPY --from=construcao /app/.next ./.next
COPY --from=construcao /app/node_modules ./node_modules
COPY --from=construcao /app/package.json ./package.json

USER nextjs
EXPOSE 3000
CMD ["npm", "start"]
