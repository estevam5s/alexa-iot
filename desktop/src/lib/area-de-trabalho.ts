/**
 * O que o aplicativo faz por ser um aplicativo, e não uma aba.
 *
 * Bandeja com atalho para ligar sem abrir a janela, notificação quando uma
 * placa cai, iniciar junto com o sistema e o respiro do semáforo no macOS. Tudo
 * aqui é opcional por natureza: se um plugin não estiver disponível — durante o
 * `vite dev` no navegador, por exemplo —, a função devolve silêncio em vez de
 * derrubar a interface.
 */

import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

/** Verdadeiro só dentro da janela do Tauri, falso no `npm run dev` do navegador. */
export const naJanela = () => {
  try {
    return isTauri();
  } catch {
    return false;
  }
};

/**
 * Ajustes que só existem depois que a janela existe.
 *
 * No macOS o semáforo fica sobre o conteúdo, para a barra lateral encostar no
 * topo como nos aplicativos nativos. Isso exige um respiro de 28px que nenhum
 * outro sistema precisa, então ele vira uma variável de CSS em vez de um valor
 * fixo espalhado pelo layout.
 */
export async function prepararJanela() {
  if (!naJanela()) return;

  try {
    const { platform } = await import("@tauri-apps/plugin-os");
    if (platform() === "macos") {
      document.documentElement.style.setProperty("--altura-titulo", "28px");
      document.documentElement.dataset.sistema = "macos";
    } else {
      document.documentElement.dataset.sistema = platform();
    }
  } catch {
    // Sem o plugin de sistema o layout usa o padrão, que é o de Windows e Linux.
  }

  // A janela nasce escondida no tauri.conf.json para o usuário não ver o
  // primeiro quadro sem estilo. Mostrar aqui é o equivalente honesto de
  // "terminei de montar".
  try {
    await getCurrentWindow().show();
  } catch {
    // Janela já visível.
  }
}

/** Fecha para a bandeja em vez de encerrar, como faz um aplicativo residente. */
export async function esconderJanela() {
  if (!naJanela()) return;
  try {
    await getCurrentWindow().hide();
  } catch {
    // Sem janela para esconder.
  }
}

export async function abrirExterno(url: string) {
  if (!naJanela()) {
    window.open(url, "_blank", "noopener");
    return;
  }
  try {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } catch {
    window.open(url, "_blank", "noopener");
  }
}

/**
 * Aviso do sistema.
 *
 * Pede permissão na primeira vez. Numa janela que fica aberta o dia todo, a
 * notificação é o que faz o aplicativo valer mais que a aba: você fica sabendo
 * que a cafeteira caiu sem estar olhando para a tela.
 */
export async function avisar(titulo: string, corpo: string) {
  if (!naJanela()) return;
  try {
    const notificacao = await import("@tauri-apps/plugin-notification");
    let permitido = await notificacao.isPermissionGranted();
    if (!permitido) permitido = (await notificacao.requestPermission()) === "granted";
    if (permitido) notificacao.sendNotification({ title: titulo, body: corpo });
  } catch {
    // Sistema sem suporte a notificação, ou usuário negou.
  }
}

/** Iniciar junto com o sistema. Devolve o estado real depois da mudança. */
export async function autostart(ligar: boolean): Promise<boolean> {
  if (!naJanela()) return false;
  try {
    const a = await import("@tauri-apps/plugin-autostart");
    if (ligar) await a.enable();
    else await a.disable();
    return await a.isEnabled();
  } catch {
    return false;
  }
}

export async function autostartLigado(): Promise<boolean> {
  if (!naJanela()) return false;
  try {
    const a = await import("@tauri-apps/plugin-autostart");
    return await a.isEnabled();
  } catch {
    return false;
  }
}

/** Versão vinda do Cargo.toml, para a tela de versão não repetir o número. */
export async function versaoDoAplicativo(): Promise<string | null> {
  if (!naJanela()) return null;
  try {
    const { getVersion } = await import("@tauri-apps/api/app");
    return await getVersion();
  } catch {
    return null;
  }
}
