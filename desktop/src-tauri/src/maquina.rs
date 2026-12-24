//! O que só um aplicativo instalado consegue ver: as portas seriais do
//! computador e os nomes das redes Wi-Fi que ele já conhece.
//!
//! Duas decisões que valem estar escritas:
//!
//! **Sem biblioteca de porta serial.** Listar porta é ler o que o sistema já
//! expõe — `/dev` no Unix, o registro no Windows. Trazer uma dependência nativa
//! para isso custaria compilação e superfície nova em troca de nada.
//!
//! **Nunca lê senha de rede.** O sistema guarda as senhas de Wi-Fi no chaveiro,
//! e existe comando para tirá-las de lá. Este arquivo não usa nenhum: senha
//! salva pertence a quem digitou, e um aplicativo que a lê sozinho é um
//! aplicativo que a exfiltra sozinho. O que sai daqui é só o *nome* das redes,
//! que é o que faltava para não errar o SSID ao digitar — a senha continua indo
//! pelas mãos do usuário.

use std::process::Command;
use serde::Serialize;

#[derive(Serialize)]
pub struct Porta {
    caminho: String,
    /// Vendor ID em decimal, para casar com o catálogo de conversores no painel.
    vid: Option<u32>,
    pid: Option<u32>,
    descricao: Option<String>,
}

// ------------------------------------------------------------------- portas

#[cfg(target_os = "macos")]
fn listar_portas_do_sistema() -> Vec<Porta> {
    let mut portas = Vec::new();

    // No macOS cada conversor USB-serial aparece como /dev/cu.<algo>. O `cu`
    // (call-up) é o certo: o `tty` do mesmo aparelho bloqueia esperando o sinal
    // de carrier, que placas de kit não levantam.
    let dir = match std::fs::read_dir("/dev") {
        Ok(d) => d,
        Err(_) => return portas,
    };

    for entrada in dir.flatten() {
        let nome = entrada.file_name().to_string_lossy().to_string();
        if !nome.starts_with("cu.") {
            continue;
        }
        // Bluetooth e portas internas aparecem aqui e não interessam.
        if nome.contains("Bluetooth") || nome == "cu.debug-console" {
            continue;
        }
        portas.push(Porta {
            caminho: format!("/dev/{nome}"),
            vid: None,
            pid: None,
            descricao: None,
        });
    }

    completar_com_ioreg(&mut portas);
    portas
}

/// Pergunta ao `ioreg` qual chip está por trás de cada `/dev/cu.*`.
///
/// A saída lista, para cada aparelho USB, o nome do arquivo em `IOCalloutDevice`
/// e o `idVendor`/`idProduct` logo em volta. Percorrer o texto uma vez e casar
/// pelo caminho é mais barato que abrir cada porta para perguntar.
#[cfg(target_os = "macos")]
fn completar_com_ioreg(portas: &mut [Porta]) {
    let saida = match Command::new("ioreg")
        .args(["-r", "-c", "IOUSBHostDevice", "-l"])
        .output()
    {
        Ok(s) => s,
        Err(_) => return,
    };
    let texto = String::from_utf8_lossy(&saida.stdout);

    let mut vid_atual: Option<u32> = None;
    let mut pid_atual: Option<u32> = None;
    let mut nome_atual: Option<String> = None;

    for linha in texto.lines() {
        if let Some(v) = valor_numerico(linha, "\"idVendor\" = ") {
            vid_atual = Some(v);
        }
        if let Some(v) = valor_numerico(linha, "\"idProduct\" = ") {
            pid_atual = Some(v);
        }
        if let Some(v) = valor_texto(linha, "\"USB Product Name\" = ") {
            nome_atual = Some(v);
        }
        if let Some(caminho) = valor_texto(linha, "\"IOCalloutDevice\" = ") {
            for p in portas.iter_mut() {
                if p.caminho == caminho {
                    p.vid = vid_atual;
                    p.pid = pid_atual;
                    p.descricao = nome_atual.clone();
                }
            }
        }
    }
}

#[cfg(target_os = "linux")]
fn listar_portas_do_sistema() -> Vec<Porta> {
    let mut portas = Vec::new();

    let dir = match std::fs::read_dir("/sys/class/tty") {
        Ok(d) => d,
        Err(_) => return portas,
    };

    for entrada in dir.flatten() {
        let nome = entrada.file_name().to_string_lossy().to_string();
        // Só interessa tty que tenha um aparelho USB atrás. As ttyS* de placa-mãe
        // existem sempre e nunca têm ESP32 do outro lado.
        let base = entrada.path();
        let link = match std::fs::read_link(base.join("device")) {
            Ok(l) => l,
            Err(_) => continue,
        };
        if !link.to_string_lossy().contains("usb") {
            continue;
        }

        // O VID e o PID ficam alguns níveis acima, no aparelho USB pai.
        let mut pasta = base.join("device");
        let mut vid = None;
        let mut pid = None;
        let mut descricao = None;
        for _ in 0..5 {
            pasta = pasta.join("..");
            if let Ok(v) = std::fs::read_to_string(pasta.join("idVendor")) {
                vid = u32::from_str_radix(v.trim(), 16).ok();
                pid = std::fs::read_to_string(pasta.join("idProduct"))
                    .ok()
                    .and_then(|p| u32::from_str_radix(p.trim(), 16).ok());
                descricao = std::fs::read_to_string(pasta.join("product"))
                    .ok()
                    .map(|d| d.trim().to_string());
                break;
            }
        }

        portas.push(Porta {
            caminho: format!("/dev/{nome}"),
            vid,
            pid,
            descricao,
        });
    }

    portas
}

#[cfg(target_os = "windows")]
fn listar_portas_do_sistema() -> Vec<Porta> {
    // O PowerShell entrega nome e identificador de hardware juntos; o
    // identificador traz VID e PID no formato USB\VID_1A86&PID_7523\...
    let saida = Command::new("powershell")
        .args([
            "-NoProfile",
            "-Command",
            "Get-CimInstance Win32_PnPEntity | Where-Object { $_.Name -match '\\(COM\\d+\\)' } \
             | ForEach-Object { $_.Name + '|' + ($_.HardwareID -join ',') }",
        ])
        .output();

    let saida = match saida {
        Ok(s) => s,
        Err(_) => return Vec::new(),
    };
    let texto = String::from_utf8_lossy(&saida.stdout);

    let mut portas = Vec::new();
    for linha in texto.lines() {
        let linha = linha.trim();
        if linha.is_empty() {
            continue;
        }
        let (nome, ids) = linha.split_once('|').unwrap_or((linha, ""));

        // O nome vem como "USB-SERIAL CH340 (COM4)"; a porta é o que está entre
        // parênteses, e é ela que o arduino-cli espera.
        let caminho = nome
            .rfind('(')
            .and_then(|i| nome[i + 1..].split(')').next())
            .unwrap_or("")
            .to_string();
        if caminho.is_empty() {
            continue;
        }

        portas.push(Porta {
            caminho,
            vid: extrair_hex(ids, "VID_"),
            pid: extrair_hex(ids, "PID_"),
            descricao: Some(nome.to_string()),
        });
    }

    portas
}

// ------------------------------------------------------------ apoio de texto

#[cfg(any(target_os = "macos", target_os = "windows"))]
#[allow(dead_code)]
fn valor_numerico(linha: &str, chave: &str) -> Option<u32> {
    let i = linha.find(chave)? + chave.len();
    linha[i..].trim().split_whitespace().next()?.parse().ok()
}

#[cfg(any(target_os = "macos", target_os = "windows"))]
#[allow(dead_code)]
fn valor_texto(linha: &str, chave: &str) -> Option<String> {
    let i = linha.find(chave)? + chave.len();
    let resto = linha[i..].trim();
    let sem_aspas = resto.trim_matches('"');
    if sem_aspas.is_empty() {
        None
    } else {
        Some(sem_aspas.to_string())
    }
}

#[cfg(target_os = "windows")]
fn extrair_hex(texto: &str, prefixo: &str) -> Option<u32> {
    let i = texto.find(prefixo)? + prefixo.len();
    let quatro: String = texto[i..].chars().take(4).collect();
    u32::from_str_radix(&quatro, 16).ok()
}

// ------------------------------------------------------------------- redes

#[cfg(target_os = "macos")]
fn listar_redes_do_sistema() -> Vec<String> {
    // A interface do Wi-Fi nem sempre é en0: em Mac com Ethernet ou Thunderbolt
    // ela escorrega para en1. Perguntar qual é evita uma lista vazia sem motivo.
    let hardware = Command::new("networksetup")
        .arg("-listallhardwareports")
        .output()
        .ok();

    let mut interface = String::from("en0");
    if let Some(h) = hardware {
        let texto = String::from_utf8_lossy(&h.stdout).to_string();
        let linhas: Vec<&str> = texto.lines().collect();
        for (i, l) in linhas.iter().enumerate() {
            if l.contains("Wi-Fi") || l.contains("AirPort") {
                if let Some(dev) = linhas.get(i + 1).and_then(|d| d.strip_prefix("Device: ")) {
                    interface = dev.trim().to_string();
                    break;
                }
            }
        }
    }

    let saida = Command::new("networksetup")
        .args(["-listpreferredwirelessnetworks", &interface])
        .output();

    match saida {
        Ok(s) => String::from_utf8_lossy(&s.stdout)
            .lines()
            .skip(1) // a primeira linha é o cabeçalho
            .map(|l| l.trim().to_string())
            .filter(|l| !l.is_empty())
            .collect(),
        Err(_) => Vec::new(),
    }
}

#[cfg(target_os = "linux")]
fn listar_redes_do_sistema() -> Vec<String> {
    let saida = Command::new("nmcli")
        .args(["-t", "-f", "NAME,TYPE", "connection", "show"])
        .output();

    match saida {
        Ok(s) => String::from_utf8_lossy(&s.stdout)
            .lines()
            .filter_map(|l| {
                let (nome, tipo) = l.rsplit_once(':')?;
                if tipo.contains("wireless") {
                    Some(nome.to_string())
                } else {
                    None
                }
            })
            .collect(),
        Err(_) => Vec::new(),
    }
}

#[cfg(target_os = "windows")]
fn listar_redes_do_sistema() -> Vec<String> {
    let saida = Command::new("netsh")
        .args(["wlan", "show", "profiles"])
        .output();

    match saida {
        Ok(s) => String::from_utf8_lossy(&s.stdout)
            .lines()
            // As linhas úteis são "    Perfil de Todos os Usuários : nome-da-rede".
            // O rótulo muda com o idioma do Windows, o separador não.
            .filter(|l| l.contains(':') && l.trim_start().starts_with(char::is_alphabetic))
            .filter_map(|l| l.split_once(':').map(|(_, v)| v.trim().to_string()))
            .filter(|v| !v.is_empty() && !v.contains('='))
            .collect(),
        Err(_) => Vec::new(),
    }
}

// ------------------------------------------------------------------ comandos

/// Portas seriais visíveis agora. Chamada a cada poucos segundos pelo painel,
/// então precisa ser barata — e é: lê diretório e um comando do sistema.
#[tauri::command]
pub fn listar_portas() -> Vec<Porta> {
    listar_portas_do_sistema()
}

/// Nomes das redes Wi-Fi que este computador já conhece. Só os nomes.
#[tauri::command]
pub fn listar_redes_conhecidas() -> Vec<String> {
    let mut redes = listar_redes_do_sistema();
    redes.dedup();
    redes
}

/// Nome da rede em que o computador está agora, quando dá para saber.
///
/// Serve para o painel sugerir a rede certa em vez de uma lista sem ordem: na
/// prática, a placa vai para a mesma rede do computador em quase todo caso.
#[tauri::command]
pub fn rede_atual() -> Option<String> {
    #[cfg(target_os = "macos")]
    {
        // O `airport -I` saiu do macOS 14. O caminho que sobrou e funciona em
        // todas as versões é perguntar ao networksetup pela interface do Wi-Fi.
        let saida = Command::new("networksetup")
            .args(["-getairportnetwork", "en0"])
            .output()
            .ok()?;
        let texto = String::from_utf8_lossy(&saida.stdout);
        return texto
            .split_once(": ")
            .map(|(_, nome)| nome.trim().to_string())
            .filter(|n| !n.is_empty());
    }

    #[cfg(target_os = "linux")]
    {
        let saida = Command::new("nmcli")
            .args(["-t", "-f", "ACTIVE,SSID", "device", "wifi"])
            .output()
            .ok()?;
        return String::from_utf8_lossy(&saida.stdout)
            .lines()
            .find_map(|l| l.strip_prefix("sim:").or_else(|| l.strip_prefix("yes:")))
            .map(|s| s.to_string());
    }

    #[cfg(target_os = "windows")]
    {
        let saida = Command::new("netsh")
            .args(["wlan", "show", "interfaces"])
            .output()
            .ok()?;
        let texto = String::from_utf8_lossy(&saida.stdout).to_string();
        return texto
            .lines()
            .find(|l| l.trim_start().starts_with("SSID") && !l.contains("BSSID"))
            .and_then(|l| l.split_once(':'))
            .map(|(_, v)| v.trim().to_string())
            .filter(|v| !v.is_empty());
    }

    #[allow(unreachable_code)]
    None
}

// ---------------------------------------------------------------------------
// Digispark
//
// Ele não é uma porta serial. O USB dele é feito em software (V-USB) e ele se
// apresenta como HID, então varrer /dev/cu.* ou COM nunca acha nada — é por
// isso que o painel web e o aplicativo de celular não conseguem detectar a
// placa, e só o aplicativo de computador consegue.
//
// A identificação é pelo par fabricante/produto do bootloader micronucleus,
// 16d0:0753. Isso vale enquanto o bootloader está no ar, que é a janela de
// poucos segundos depois de plugar; passada ela, o sketch assume e o aparelho
// costuma sumir da lista. Encontrar nada aqui não quer dizer "não está
// plugado", quer dizer "não está pronto para receber gravação agora".
// ---------------------------------------------------------------------------

const DIGISPARK_VID: &str = "16d0";
const DIGISPARK_PID: &str = "0753";

#[derive(serde::Serialize)]
pub struct Digispark {
    pub presente: bool,
    /// Como o sistema descreve o aparelho, quando descreve.
    pub descricao: Option<String>,
    /// Onde procuramos, para a tela poder explicar um resultado negativo.
    pub metodo: String,
}

#[cfg(target_os = "macos")]
fn procurar_digispark() -> Digispark {
    let saida = Command::new("system_profiler")
        .args(["SPUSBDataType", "-detailLevel", "mini"])
        .output();

    let texto = match saida {
        Ok(s) => String::from_utf8_lossy(&s.stdout).to_lowercase(),
        Err(_) => String::new(),
    };

    let achou = texto.contains(&format!("0x{DIGISPARK_VID}"))
        && texto.contains(&format!("0x{DIGISPARK_PID}"));

    Digispark {
        presente: achou,
        descricao: if achou {
            Some("bootloader micronucleus (16d0:0753)".into())
        } else {
            None
        },
        metodo: "system_profiler SPUSBDataType".into(),
    }
}

#[cfg(target_os = "linux")]
fn procurar_digispark() -> Digispark {
    let saida = Command::new("lsusb").output();

    let texto = match saida {
        Ok(s) => String::from_utf8_lossy(&s.stdout).to_lowercase(),
        Err(_) => String::new(),
    };

    let alvo = format!("{DIGISPARK_VID}:{DIGISPARK_PID}");
    let achou = texto.contains(&alvo);

    Digispark {
        presente: achou,
        descricao: if achou {
            Some(format!("bootloader micronucleus ({alvo})"))
        } else {
            None
        },
        metodo: "lsusb".into(),
    }
}

#[cfg(target_os = "windows")]
fn procurar_digispark() -> Digispark {
    // O Windows escreve o par no identificador do dispositivo, em maiúsculas.
    let consulta = format!(
        "Get-PnpDevice | Where-Object {{ $_.InstanceId -like '*VID_{}&PID_{}*' }} | Select-Object -First 1 -ExpandProperty FriendlyName",
        DIGISPARK_VID.to_uppercase(),
        DIGISPARK_PID.to_uppercase()
    );

    let saida = Command::new("powershell")
        .args(["-NoProfile", "-Command", &consulta])
        .output();

    let texto = match saida {
        Ok(s) => String::from_utf8_lossy(&s.stdout).trim().to_string(),
        Err(_) => String::new(),
    };

    Digispark {
        presente: !texto.is_empty(),
        descricao: if texto.is_empty() { None } else { Some(texto) },
        metodo: "Get-PnpDevice".into(),
    }
}

#[tauri::command]
pub fn detectar_digispark() -> Digispark {
    procurar_digispark()
}

/// Se o gravador está instalado. Sem ele não há como gravar, e é melhor dizer
/// isso antes da pessoa plugar e ficar esperando a janela do bootloader passar.
#[tauri::command]
pub fn tem_micronucleus() -> bool {
    Command::new("micronucleus")
        .arg("--help")
        .output()
        .map(|s| s.status.success() || !s.stdout.is_empty() || !s.stderr.is_empty())
        .unwrap_or(false)
}
