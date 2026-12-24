# ---------------------------------------------------------------------------
# O bot do Telegram, para rodar na VPS.
#
# Contexto de build é a RAIZ do repositório, não esta pasta: a lógica vive em
# web/src/lib/telegram e é compartilhada com a rota do painel. Copiar em vez de
# duplicar é o que impede os dois lados de divergirem.
#
#   docker build -t alexaiot-bot -f bot/Dockerfile .
#   docker run -d --restart unless-stopped --env-file bot/.env --name alexaiot-bot alexaiot-bot
#
# Long-polling: nenhuma porta é exposta, nenhum domínio é necessário.
# ---------------------------------------------------------------------------

FROM node:22-alpine
WORKDIR /app

COPY bot/package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY bot/index.mjs ./
# Os tipos são removidos em execução pelo --experimental-strip-types do Node 22,
# então os .ts vão como estão: um passo de compilação a menos e nenhum artefato
# intermediário para sair de sincronia com a fonte.
COPY web/src/lib/telegram ./lib/telegram
COPY web/src/lib/tipos.ts ./lib/tipos.ts
# A tela de /projetos lê o mesmo catálogo de integrações que o painel mostra.
COPY web/src/lib/projeto.ts ./lib/projeto.ts

# O Next resolve import sem extensão; o Node em ESM exige a extensão explícita.
# A reescrita acontece aqui, na imagem, e não na fonte: assim o painel continua
# escrito do jeito que o Next espera e ninguém precisa lembrar de uma regra
# esquisita ao editar aqueles arquivos.
RUN find ./lib -name '*.ts' -exec \
      sed -i -E 's#(from ")(\.{1,2}/[^"]+)(")#\1\2.ts\3#g; s#\.ts\.ts"#.ts"#g' {} +

# Sem privilégio: o usuário node já vem na imagem.
USER node

CMD ["node", "--experimental-strip-types", "index.mjs"]
