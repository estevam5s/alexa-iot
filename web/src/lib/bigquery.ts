import crypto from "node:crypto";
import type { Linha } from "@/lib/analise";

/**
 * Envio dos conjuntos para o BigQuery.
 *
 * Por que ele não é a fonte, e sim um destino: os dados nascem no Postgres do
 * Supabase, que é onde a placa escreve e de onde o painel lê com RLS. Hoje são
 * dezenas de milhares de linhas — volume que o Postgres resolve sem suar, e no
 * qual o BigQuery seria mais lento, porque ele cobra latência alta em troca de
 * escala que ainda não existe aqui.
 *
 * O BigQuery ganha quando o histórico cresce a ponto de a poda mensal doer: aí
 * dá para manter anos de telemetria fora do banco operacional e consultar sem
 * pesar no painel. Este arquivo é a ponte para esse dia.
 *
 * Precisa de três variáveis no servidor, nenhuma com NEXT_PUBLIC_:
 *
 *   GCP_PROJETO           id do projeto no Google Cloud
 *   GCP_DATASET           dataset já criado no BigQuery
 *   GCP_CONTA_SERVICO     o JSON da conta de serviço, inteiro, numa linha só
 *
 * A conta de serviço precisa do papel BigQuery Data Editor no dataset. Sem as
 * três, `configurado()` devolve false e o painel diz que está desligado em vez
 * de tentar e falhar com uma mensagem do Google que ninguém entende.
 *
 * ATENÇÃO: este caminho nunca foi exercitado contra um projeto real — não havia
 * conta GCP neste projeto quando ele foi escrito. Está implementado conforme a
 * API de streaming insert, e o primeiro envio de verdade é que vai dizer.
 */

type ContaServico = {
  client_email: string;
  private_key: string;
};

export function configurado() {
  return Boolean(
    process.env.GCP_PROJETO && process.env.GCP_DATASET && process.env.GCP_CONTA_SERVICO,
  );
}

function conta(): ContaServico {
  return JSON.parse(process.env.GCP_CONTA_SERVICO!) as ContaServico;
}

function base64url(entrada: Buffer | string) {
  return Buffer.from(entrada)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Troca a chave da conta de serviço por um token de acesso.
 *
 * Feito à mão com `node:crypto` em vez de arrastar a biblioteca do Google: são
 * trinta linhas contra dezenas de megabytes numa função serverless, e o fluxo
 * (assinar um JWT e trocá-lo por token) é estável há anos.
 */
async function token(): Promise<string> {
  const { client_email, private_key } = conta();
  const agora = Math.floor(Date.now() / 1000);

  const cabecalho = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = base64url(
    JSON.stringify({
      iss: client_email,
      scope: "https://www.googleapis.com/auth/bigquery.insertdata",
      aud: "https://oauth2.googleapis.com/token",
      iat: agora,
      exp: agora + 3600,
    }),
  );

  const assinatura = base64url(
    crypto.sign("RSA-SHA256", Buffer.from(`${cabecalho}.${corpo}`), private_key),
  );

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${cabecalho}.${corpo}.${assinatura}`,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!r.ok) throw new Error(`o Google recusou a conta de serviço (${r.status})`);
  const { access_token } = await r.json();
  return access_token as string;
}

export type ResultadoEnvio = { enviadas: number; tabela: string };

/**
 * Manda as linhas para uma tabela do dataset, por streaming insert.
 *
 * O `insertId` sai do conteúdo da linha: o BigQuery usa esse campo para
 * descartar duplicata numa janela de alguns minutos, então reenviar o mesmo
 * conjunto depois de um erro de rede não duplica o histórico.
 */
export async function enviar(tabela: string, linhas: Linha[]): Promise<ResultadoEnvio> {
  if (!configurado()) throw new Error("BigQuery não está configurado neste servidor");
  if (linhas.length === 0) return { enviadas: 0, tabela };

  const acesso = await token();
  const projeto = process.env.GCP_PROJETO!;
  const dataset = process.env.GCP_DATASET!;

  const url =
    `https://bigquery.googleapis.com/bigquery/v2/projects/${projeto}` +
    `/datasets/${dataset}/tables/${tabela}/insertAll`;

  // O limite prático do streaming insert é de 10 MB por requisição. Quinhentas
  // linhas ficam bem abaixo disso mesmo com mensagens longas.
  const lotes: Linha[][] = [];
  for (let i = 0; i < linhas.length; i += 500) lotes.push(linhas.slice(i, i + 500));

  let enviadas = 0;
  for (const lote of lotes) {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${acesso}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        kind: "bigquery#tableDataInsertAllRequest",
        rows: lote.map((l) => ({
          insertId: crypto.createHash("sha1").update(JSON.stringify(l)).digest("hex"),
          json: l,
        })),
      }),
      signal: AbortSignal.timeout(30000),
    });

    const corpo = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`BigQuery ${r.status}: ${JSON.stringify(corpo).slice(0, 300)}`);

    // Um 200 com insertErrors é resposta parcial, não sucesso: o BigQuery aceita
    // a requisição e recusa linhas individuais, quase sempre por tipo que não
    // bate com o esquema da tabela. Tratar como sucesso esconderia o problema.
    if (corpo.insertErrors?.length) {
      throw new Error(
        `o BigQuery recusou linhas: ${JSON.stringify(corpo.insertErrors[0]).slice(0, 300)}`,
      );
    }

    enviadas += lote.length;
  }

  return { enviadas, tabela };
}
