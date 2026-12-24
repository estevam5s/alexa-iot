//! AlexaIoT para computador.
//!
//! A interface inteira é a mesma do painel web, servida de dentro do
//! executável. O que este lado em Rust acrescenta é o que uma aba de navegador
//! não consegue fazer: viver na bandeja do sistema, avisar quando uma placa
//! cai, abrir junto com o sistema e lembrar onde a janela estava.

mod maquina;

use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, WindowEvent,
};

/// Mostra a janela e traz para a frente, criando de novo se preciso.
///
/// Depois de fechar para a bandeja a janela continua existindo, só escondida.
/// Mas em alguns ambientes de Linux ela pode ter sido destruída, então vale
/// conferir antes de assumir.
fn revelar(app: &tauri::AppHandle) {
    if let Some(janela) = app.get_webview_window("principal") {
        let _ = janela.show();
        let _ = janela.unminimize();
        let _ = janela.set_focus();
    }
}

/// Bandeja do sistema.
///
/// É o motivo de o aplicativo existir em vez de uma aba: ele fica fora do
/// caminho e continua acompanhando os aparelhos. Clicar no ícone alterna a
/// janela; o menu de contexto tem o que sobra.
fn montar_bandeja(app: &tauri::AppHandle) -> tauri::Result<()> {
    let abrir = MenuItem::with_id(app, "abrir", "Abrir o AlexaIoT", true, None::<&str>)?;
    let painel = MenuItem::with_id(app, "painel", "Ir para o painel", true, None::<&str>)?;
    let separador = PredefinedMenuItem::separator(app)?;
    let sair = MenuItem::with_id(app, "sair", "Sair", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&abrir, &painel, &separador, &sair])?;

    TrayIconBuilder::with_id("principal")
        .icon(app.default_window_icon().unwrap().clone())
        // No macOS o ícone precisa acompanhar o tema da barra, senão fica um
        // quadrado colorido no meio de ícones monocromáticos.
        .icon_as_template(cfg!(target_os = "macos"))
        .tooltip("AlexaIoT")
        .menu(&menu)
        // O menu abriria também no clique esquerdo, e aí não sobraria gesto
        // para simplesmente mostrar a janela.
        .show_menu_on_left_click(false)
        .on_menu_event(|app, evento| match evento.id.as_ref() {
            "abrir" => revelar(app),
            "painel" => {
                revelar(app);
                if let Some(janela) = app.get_webview_window("principal") {
                    // A rota é por hash: dá para navegar sem recarregar nada.
                    let _ = janela.eval("window.location.hash = '#/painel'");
                }
            }
            "sair" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|bandeja, evento| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = evento
            {
                let app = bandeja.app_handle();
                if let Some(janela) = app.get_webview_window("principal") {
                    // Alterna: clicar de novo esconde, que é o que se espera de
                    // um ícone de bandeja.
                    if janela.is_visible().unwrap_or(false) {
                        let _ = janela.hide();
                    } else {
                        revelar(app);
                    }
                }
            }
        })
        .build(app)?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut construtor = tauri::Builder::default();

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        // Segunda execução não abre outra janela: traz a que já existe para a
        // frente. Sem isto, clicar no atalho duas vezes deixaria dois ícones na
        // bandeja e duas conexões de tempo real com o banco.
        construtor = construtor.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            revelar(app);
        }));

        construtor = construtor
            .plugin(tauri_plugin_window_state::Builder::default().build())
            .plugin(tauri_plugin_autostart::init(
                tauri_plugin_autostart::MacosLauncher::LaunchAgent,
                // Abrir recolhido: quem liga o autostart quer os avisos, não uma
                // janela na cara toda vez que o computador liga.
                Some(vec!["--oculto"]),
            ));
    }

    construtor
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            maquina::listar_portas,
            maquina::listar_redes_conhecidas,
            maquina::rede_atual,
            maquina::detectar_digispark,
            maquina::tem_micronucleus,
        ])
        .setup(|app| {
            montar_bandeja(app.handle())?;

            // Iniciado pelo sistema: fica só na bandeja.
            let oculto = std::env::args().any(|a| a == "--oculto");
            if !oculto {
                if let Some(janela) = app.get_webview_window("principal") {
                    let _ = janela.show();
                }
            }

            Ok(())
        })
        .on_window_event(|janela, evento| {
            if let WindowEvent::CloseRequested { api, .. } = evento {
                // Fechar recolhe para a bandeja. Encerrar de verdade é pelo
                // menu da bandeja, e é o que mantém os avisos funcionando.
                api.prevent_close();
                let _ = janela.hide();
            }
        })
        .build(tauri::generate_context!())
        .expect("falha ao iniciar o AlexaIoT")
        .run(|app, evento| {
            // No macOS, clicar no ícone do Dock de um aplicativo já rodando não
            // cria processo novo: manda um "reopen". Sem tratar isso, quem
            // fechasse a janela para a bandeja não conseguiria trazê-la de
            // volta pelo Dock nem pelo Launchpad — só pelo ícone da bandeja,
            // que é justamente onde alguém não pensa em procurar.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen {
                has_visible_windows,
                ..
            } = evento
            {
                if !has_visible_windows {
                    revelar(app);
                }
            }

            #[cfg(not(target_os = "macos"))]
            {
                let _ = (app, evento);
            }
        });
}
