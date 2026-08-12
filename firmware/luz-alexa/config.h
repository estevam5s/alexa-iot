#pragma once

// ---------------------------------------------------------------------------
// Configuração de hardware e identidade do dispositivo.
// Credenciais de Wi-Fi ficam em secrets.h (fora do versionamento).
// ---------------------------------------------------------------------------

// Pino ligado à entrada IN do módulo relé.
// GPIO26 é seguro no ESP32-WROOM: não é strapping pin, não é usado pelo flash
// e não faz parte do ADC2 (que conflita com o Wi-Fi).
#define PINO_RELE 26

// A maioria dos módulos relé de 1 canal com optoacoplador é ACTIVE LOW:
// o relé fecha quando a entrada IN recebe nível LOW.
// Se a sua fita acender com o comando "desligar", troque para false.
#define RELE_ATIVO_EM_LOW true

// LED azul embutido na placa Freenove ESP32-WROOM. Serve de indicador:
// piscando = conectando ao Wi-Fi, aceso fixo = conectado.
#define PINO_LED_STATUS 2

// Nome que a Alexa vai reconhecer por voz.
// Evite nomes com números ou palavras que a Alexa usa em comandos próprios.
#define NOME_ALEXA "fita de led"

// Hostname na rede local: acessível em http://luz-esp32.local
#define HOSTNAME "luz-esp32"

// Senha para atualizações OTA (pelo ar, sem cabo USB).
#define SENHA_OTA "otaLuz2026"

// Restaura o último estado após queda de energia.
// Com false, a fita sempre inicia desligada.
#define RESTAURAR_ESTADO true
