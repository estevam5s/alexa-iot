/**
 * README do repositório, convertido em blocos.
 *
 * GERADO POR scripts/gerar-readme.mjs — não edite à mão. Para mudar o texto,
 * mude o README.md e rode o script; o build do painel já faz isso sozinho.
 */

export type Trecho =
  | { t: "texto"; v: string }
  | { t: "forte"; v: string }
  | { t: "codigo"; v: string }
  | { t: "link"; v: string; href: string };

export type Bloco =
  | { tipo: "subtitulo"; texto: string }
  | { tipo: "paragrafo"; texto: Trecho[] }
  | { tipo: "destaque"; texto: Trecho[] }
  | { tipo: "lista"; itens: Trecho[][] }
  | { tipo: "numerada"; itens: Trecho[][] }
  | { tipo: "codigo"; lingua: string; texto: string }
  | { tipo: "tabela"; cabecalho: Trecho[][]; linhas: Trecho[][][] };

export type SecaoReadme = { id: string; titulo: string; blocos: Bloco[] };

export const README: SecaoReadme[] = [
  {
    "id": "arquitetura",
    "titulo": "Arquitetura",
    "blocos": [
      {
        "tipo": "codigo",
        "lingua": "",
        "texto": "  Voz     ->  Echo  ->  nuvem Alexa  ->  nuvem Sinric  ->  WebSocket  ->  ESP32\n  Painel  ->  API na Vercel  ->  broker MQTT na VPS  ->  ESP32\n  App     ->  API na Vercel  ->  broker MQTT na VPS  ->  ESP32\n  ESP32   ->  Supabase  ->  Realtime  ->  painel e app"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Ligar pela voz atualiza o painel. Ligar pelo painel atualiza o app da Alexa. Nada disso exige abrir porta no roteador: quem inicia toda conexão é a placa."
          }
        ]
      }
    ]
  },
  {
    "id": "como-fica-montado",
    "titulo": "Como fica montado",
    "blocos": [
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Com módulo relé"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Com fita WS2812B"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Cafeteira, na rede elétrica"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "<img src=\"docs/img/setup-rele.jpg\" alt=\"Montagem com relé\">"
              }
            ],
            [
              {
                "t": "texto",
                "v": "<img src=\"docs/img/setup-ws2812.jpg\" alt=\"Montagem com fita endereçável\">"
              }
            ],
            [
              {
                "t": "texto",
                "v": "<img src=\"docs/img/setup-cafeteira.jpg\" alt=\"Relé chaveando a fase de uma tomada para a cafeteira\">"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Liga e desliga uma fita comum de 12V."
              }
            ],
            [
              {
                "t": "texto",
                "v": "Cor, brilho e efeitos por LED, em 5V."
              }
            ],
            [
              {
                "t": "texto",
                "v": "Só a fase passa pelo relé; neutro e terra vão direto."
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O painel traz as três montagens em "
          },
          {
            "t": "forte",
            "v": "maquete 3D"
          },
          {
            "t": "texto",
            "v": ", girável, com o passeio de uma ligação por vez: em "
          },
          {
            "t": "forte",
            "v": "Ligação"
          },
          {
            "t": "texto",
            "v": ", logo acima do diagrama elétrico."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "Fita WS2811 de 12V"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O que as lojas brasileiras vendem como \"fita digital 6803\" não é LPD6803: são três fios, então é "
          },
          {
            "t": "forte",
            "v": "WS2811 de 12V"
          },
          {
            "t": "texto",
            "v": ", com os LEDs em grupos de três. Continua sendo um fio de dados só, e o firmware é o mesmo — mudam a fonte, a fiação e a contagem de pixels."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "E a mesma ligação em ordem de montagem, com protoboard e os pinos que interessam no ESP32:"
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Escolha o chip em "
          },
          {
            "t": "forte",
            "v": "Dispositivos"
          },
          {
            "t": "texto",
            "v": ": o diagrama, a contagem de pixels e a lista de materiais mudam junto. No firmware, os defines ficam no topo de "
          },
          {
            "t": "codigo",
            "v": "firmware/luz-rgb/luz-rgb.ino"
          },
          {
            "t": "texto",
            "v": "."
          }
        ]
      }
    ]
  },
  {
    "id": "estado-do-projeto",
    "titulo": "Estado do projeto",
    "blocos": [
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Parte"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Situação"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "Firmware com Alexa, MQTT e Supabase"
              }
            ],
            [
              {
                "t": "texto",
                "v": "pronto, gravado e verificado na placa"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Painel Next.js com login e histórico"
              }
            ],
            [
              {
                "t": "texto",
                "v": "pronto, build limpo"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Banco Supabase com RLS e Realtime"
              }
            ],
            [
              {
                "t": "texto",
                "v": "aplicado no projeto "
              },
              {
                "t": "codigo",
                "v": "ijqddazeeghynbcuhjut"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Broker MQTT próprio na VPS"
              }
            ],
            [
              {
                "t": "texto",
                "v": "no ar, com autenticação e ACL por tópico"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Painel publicado na Vercel"
              }
            ],
            [
              {
                "t": "texto",
                "v": "https://iot-fita-led.vercel.app"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "App móvel publicado no Expo"
              }
            ],
            [
              {
                "t": "texto",
                "v": "@estevam5s/controle-iot, canal production"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Agenda e cenas"
              }
            ],
            [
              {
                "t": "texto",
                "v": "cron do banco executa mesmo com tudo fechado"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Firmware WS2812B com cor e efeitos"
              }
            ],
            [
              {
                "t": "texto",
                "v": "pronto, falta a fita chegar"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Cafeteira no segundo ESP32"
              }
            ],
            [
              {
                "t": "texto",
                "v": "firmware gravado, comando verificado"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Relé acionando a fita"
              }
            ],
            [
              {
                "t": "texto",
                "v": "GPIO comuta; falta completar a fiação do módulo"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Firmware fora do ESP32"
              }
            ],
            [
              {
                "t": "texto",
                "v": "rodando: cortina no Arduino UNO R4 WiFi, online e obedecendo"
              }
            ]
          ]
        ]
      }
    ]
  },
  {
    "id": "estrutura",
    "titulo": "Estrutura",
    "blocos": [
      {
        "tipo": "codigo",
        "lingua": "",
        "texto": "logo.png                arte original da marca, fora do versionamento\nweb/                    painel Next.js 16 (App Router, Tailwind 4, Supabase, MQTT)\nApp/                    app móvel React Native com Expo SDK 54\ndesktop/                app de computador em Tauri 2, reusando os componentes do painel\nsupabase/*.sql          schema, RLS, seed e realtime, aplicados por script\nfirmware/luz-rgb/       fita WS2812B: cor, brilho e efeitos, com Alexa e MQTT\nfirmware/cafeteira/     cafeteira no segundo ESP32, mesmo desenho do relé\nfirmware/diagnostico-rele/  varre os GPIOs para achar o pino do relé\nfirmware/diagnostico-fita/  varre os GPIOs para achar o pino de dados da fita\nfirmware/luz-completo/  relé com Alexa + MQTT + telemetria\nfirmware/luz-sinric/    relé só com Alexa, sem painel\nfirmware/luz-alexa/     relé só na rede local, emula Philips Hue, sem nuvem\nscripts/                setup, wifi, compilar, gravar, monitor, boot, sinric, supabase\ndocs/hardware.md        fiação, dimensionamento da fonte e cuidados\ndocs/alexa.md           os três caminhos para ligar a Alexa, com prós e contras\ndocs/mqtt.md            o broker na VPS: usuários, ACL, TLS e como voltar atrás\ndocs/trocar-conta-sinric.md  roteiro para migrar de conta do Sinric Pro e da Amazon\nhardware/caixa/          caixa impressa em 3D: OpenSCAD, STL prontos e o gerador que confere a malha\nfirmware/integracoes/   aparelhos para as placas que ainda vão chegar, com a base compartilhada"
      }
    ]
  },
  {
    "id": "como-rodar",
    "titulo": "Como rodar",
    "blocos": [
      {
        "tipo": "subtitulo",
        "texto": "Firmware"
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/setup.sh                 # arduino-cli, cores esp32 e renesas_uno, bibliotecas, pyserial\n./scripts/wifi.sh                  # grava SSID e senha nos arquivos de secrets\n./scripts/gravar.sh completo       # relé\n./scripts/gravar.sh rgb            # fita WS2812B endereçável\n./scripts/gravar.sh cafeteira      # a segunda placa\n./scripts/gravar.sh r4             # Arduino UNO R4 WiFi (só por cabo)\n./scripts/gravar.sh completo ota 192.168.0.50   # pela rede, sem cabo\npython3 scripts/boot.py            # reseta a placa e mostra o boot com tempos\nnode scripts/testar-rele.mjs       # alterna o relé para você ouvir o clique"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "As integrações que ainda esperam a placa usam o mesmo script:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/gravar.sh temperatura    # DHT22\n./scripts/gravar.sh presenca       # PIR\n./scripts/gravar.sh fechadura      # trava elétrica\n./scripts/gravar.sh tomada         # relé + PZEM-004T\n./scripts/gravar.sh ar             # ar-condicionado por infravermelho\n./scripts/gravar.sh ar-descobrir   # bancada: descobre o protocolo do controle\n./scripts/gravar.sh camera         # ESP32-CAM, outro perfil de placa"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Com duas placas ligadas ao mesmo computador, o script se recusa a adivinhar qual é. Diga a porta:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "ls /dev/cu.usbserial-*\nPORTA=/dev/cu.usbserial-10 ./scripts/gravar.sh cafeteira"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Depois de trocar de firmware, ajuste o tipo de saída em "
          },
          {
            "t": "forte",
            "v": "Ajustes"
          },
          {
            "t": "texto",
            "v": " no painel. É isso que decide se aparecem os controles de cor e qual pinagem a página de ligação mostra."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Boot esperado:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "",
        "texto": "[  0.81s] === Fita de LED: Alexa + MQTT + Supabase ===\n[  1.42s] Conectando em \"sua-rede\"..\n[  1.42s] IP: 192.168.1.105\n[  4.08s] [supabase] telemetria enviada, HTTP 200\n[  6.72s] [mqtt] conectado\n[  6.72s] [sinric] conectado a nuvem"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Se a gravação travar em "
          },
          {
            "t": "codigo",
            "v": "Connecting...."
          },
          {
            "t": "texto",
            "v": ", segure o botão "
          },
          {
            "t": "forte",
            "v": "BOOT"
          },
          {
            "t": "texto",
            "v": " da placa até a barra de progresso andar."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "Painel"
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "cd web\nnpm install\ncp .env.example .env.local     # e preencha\nnpm run dev"
      }
    ]
  },
  {
    "id": "o-que-o-painel-faz",
    "titulo": "O que o painel faz",
    "blocos": [
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Rota"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Conteúdo"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "codigo",
                "v": "/"
              }
            ],
            [
              {
                "t": "texto",
                "v": "landing com a explicação do projeto e o resumo da ligação"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/entrar"
              },
              {
                "t": "texto",
                "v": ", "
              },
              {
                "t": "codigo",
                "v": "/cadastrar"
              }
            ],
            [
              {
                "t": "texto",
                "v": "autenticação por e-mail e senha"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/painel"
              }
            ],
            [
              {
                "t": "texto",
                "v": "controle ao vivo, métricas e quatro gráficos"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/agenda"
              }
            ],
            [
              {
                "t": "texto",
                "v": "agendamentos por horário e cenas salvas"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/dispositivos"
              }
            ],
            [
              {
                "t": "texto",
                "v": "cadastro e configuração: Wi-Fi, Sinric, broker, GPIO e gerador do secrets.h"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/alexa"
              }
            ],
            [
              {
                "t": "texto",
                "v": "frases de voz que a Alexa entende e diagnóstico"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/hardware"
              }
            ],
            [
              {
                "t": "texto",
                "v": "guia completo: foto real, materiais, passo a passo, pinagem e diagnóstico"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/historico"
              }
            ],
            [
              {
                "t": "texto",
                "v": "comandos com a origem de cada um, e eventos do firmware"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "/configuracoes"
              }
            ],
            [
              {
                "t": "texto",
                "v": "credenciais do firmware e configuração do broker"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "API"
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Método"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Rota"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Autenticação"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "POST"
              }
            ],
            [
              {
                "t": "codigo",
                "v": "/api/comando"
              }
            ],
            [
              {
                "t": "texto",
                "v": "cookie do navegador ou "
              },
              {
                "t": "codigo",
                "v": "Authorization: Bearer <jwt>"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "GET"
              }
            ],
            [
              {
                "t": "codigo",
                "v": "/api/dispositivos"
              }
            ],
            [
              {
                "t": "texto",
                "v": "cookie do navegador ou Bearer"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "POST"
              }
            ],
            [
              {
                "t": "codigo",
                "v": "/api/telemetria"
              }
            ],
            [
              {
                "t": "codigo",
                "v": "device_token"
              },
              {
                "t": "texto",
                "v": " do firmware"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "POST"
              }
            ],
            [
              {
                "t": "codigo",
                "v": "/api/automacao"
              }
            ],
            [
              {
                "t": "texto",
                "v": "segredo compartilhado, usado pelo cron do banco"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O painel web manda a sessão em cookie; o app móvel manda o mesmo JWT no header. Nos dois casos o cliente roda sob RLS como o usuário logado."
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "curl -X POST http://localhost:3000/api/telemetria \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"token\":\"SEU_DEVICE_TOKEN\",\"ligado\":false,\"rssi\":-52,\"heap\":210000}'"
      }
    ]
  },
  {
    "id": "banco",
    "titulo": "Banco",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Aplicado pela Management API, sem precisar abrir o painel do Supabase:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/supabase.sh aplicar        # roda supabase/*.sql em ordem\n./scripts/supabase.sh tabelas\n./scripts/supabase.sh sql \"select * from devices\""
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Seis tabelas com RLS por usuário: "
          },
          {
            "t": "codigo",
            "v": "profiles"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "devices"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "device_pins"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "commands"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "telemetry"
          },
          {
            "t": "texto",
            "v": " e "
          },
          {
            "t": "codigo",
            "v": "events"
          },
          {
            "t": "texto",
            "v": ". Realtime habilitado em quatro delas."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O firmware não carrega a chave de serviço. Ele se identifica pelo "
          },
          {
            "t": "codigo",
            "v": "device_token"
          },
          {
            "t": "texto",
            "v": " e escreve através das funções "
          },
          {
            "t": "codigo",
            "v": "registrar_telemetria"
          },
          {
            "t": "texto",
            "v": " e "
          },
          {
            "t": "codigo",
            "v": "registrar_evento"
          },
          {
            "t": "texto",
            "v": ", que são "
          },
          {
            "t": "codigo",
            "v": "security definer"
          },
          {
            "t": "texto",
            "v": ". Um token vazado mexe em um dispositivo, não na base inteira."
          }
        ]
      }
    ]
  },
  {
    "id": "caminho-do-comando",
    "titulo": "Caminho do comando",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Quem publica no broker é sempre o servidor. A senha do MQTT viraria parte do bundle se o navegador publicasse direto, e bundle é público mesmo em rota protegida. Então painel e app chamam "
          },
          {
            "t": "codigo",
            "v": "/api/comando"
          },
          {
            "t": "texto",
            "v": ", que publica com a credencial guardada nas variáveis de ambiente da Vercel."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "A volta é o Realtime do Supabase, que roda sobre o JWT do próprio usuário e respeita as mesmas policies de RLS. O firmware avisa o banco em até 2,5 s depois de cada mudança, além do ciclo normal de um minuto."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Medido em produção: a API responde em cerca de 0,7 s e a confirmação chega em 1,6 s. Como esperar mesmo 1,6 s deixa o botão com cara de travado, a interface aplica a intenção na hora e a substitui quando a confirmação chega. Se nada chegar em 12 s, o estado volta ao real e aparece um aviso, em vez de a tela continuar mostrando algo que não aconteceu."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Em desenvolvimento, definir "
          },
          {
            "t": "codigo",
            "v": "NEXT_PUBLIC_MQTT_URL"
          },
          {
            "t": "texto",
            "v": " no "
          },
          {
            "t": "codigo",
            "v": ".env.local"
          },
          {
            "t": "texto",
            "v": " religa o MQTT direto do navegador: latência menor e útil para depurar o firmware. Essa variável não existe em produção, de propósito."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O estado é publicado com retain no broker, e a presença usa o Last Will: se a placa cair sem se despedir, o broker publica "
          },
          {
            "t": "codigo",
            "v": "offline"
          },
          {
            "t": "texto",
            "v": " no lugar dela."
          }
        ]
      }
    ]
  },
  {
    "id": "seguranca",
    "titulo": "Segurança",
    "blocos": [
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "codigo",
              "v": ".env"
            },
            {
              "t": "texto",
              "v": ", "
            },
            {
              "t": "codigo",
              "v": "web/.env.local"
            },
            {
              "t": "texto",
              "v": " e os "
            },
            {
              "t": "codigo",
              "v": "secrets-*.h"
            },
            {
              "t": "texto",
              "v": " estão no "
            },
            {
              "t": "codigo",
              "v": ".gitignore"
            },
            {
              "t": "texto",
              "v": "."
            }
          ],
          [
            {
              "t": "texto",
              "v": "A chave "
            },
            {
              "t": "codigo",
              "v": "service_role"
            },
            {
              "t": "texto",
              "v": " e o token "
            },
            {
              "t": "codigo",
              "v": "sbp_"
            },
            {
              "t": "texto",
              "v": " ficam apenas no servidor. Nada de"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "codigo",
            "v": "NEXT_PUBLIC_"
          },
          {
            "t": "texto",
            "v": " neles."
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "texto",
              "v": "RLS ativo em todas as tabelas, com policies por dono do dispositivo."
            }
          ],
          [
            {
              "t": "texto",
              "v": "O broker é o Mosquitto da VPS, com autenticação obrigatória e ACL por tópico."
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Detalhes em "
          },
          {
            "t": "link",
            "v": "docs/mqtt.md",
            "href": "docs/mqtt.md"
          },
          {
            "t": "texto",
            "v": "."
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "texto",
              "v": "Nenhuma credencial de MQTT vai para o bundle do painel nem do app. Auditado no"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "build publicado: os chunks não contêm senha de broker, service_role nem token   de gerenciamento."
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "texto",
              "v": "O usuário "
            },
            {
              "t": "codigo",
              "v": "iot_painel"
            },
            {
              "t": "texto",
              "v": " existe para o modo de desenvolvimento e é limitado por"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "ACL aos tópicos "
          },
          {
            "t": "codigo",
            "v": "estagio/#"
          },
          {
            "t": "texto",
            "v": ", sem alcance ao Home Assistant."
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "texto",
              "v": "O tráfego do ESP32 até o broker é MQTT em texto claro na porta 1883, dentro da"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "internet. Para uma fita de LED isso é aceitável; para algo que importe, use o   listener TLS em 8883 com o certificado da VPS."
          }
        ]
      }
    ]
  },
  {
    "id": "hardware",
    "titulo": "Hardware",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "A pinagem completa fica em "
          },
          {
            "t": "link",
            "v": "docs/hardware.md",
            "href": "docs/hardware.md"
          },
          {
            "t": "texto",
            "v": " e também dentro do painel, em "
          },
          {
            "t": "codigo",
            "v": "/hardware"
          },
          {
            "t": "texto",
            "v": ", lida do banco."
          }
        ]
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Pino do ESP32"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Vai para"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Função"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "GPIO26"
              }
            ],
            [
              {
                "t": "texto",
                "v": "IN do módulo relé"
              }
            ],
            [
              {
                "t": "texto",
                "v": "aciona o relé"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "5V (VIN)"
              }
            ],
            [
              {
                "t": "texto",
                "v": "VCC do módulo relé"
              }
            ],
            [
              {
                "t": "texto",
                "v": "alimenta a bobina"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "GND"
              }
            ],
            [
              {
                "t": "texto",
                "v": "GND do relé e da fonte"
              }
            ],
            [
              {
                "t": "texto",
                "v": "referência comum"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "COM do relé"
              }
            ],
            [
              {
                "t": "texto",
                "v": "positivo da fonte 12V"
              }
            ],
            [
              {
                "t": "texto",
                "v": "entrada de potência"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "NO do relé"
              }
            ],
            [
              {
                "t": "texto",
                "v": "positivo da fita"
              }
            ],
            [
              {
                "t": "texto",
                "v": "saída chaveada"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Use o contato "
          },
          {
            "t": "forte",
            "v": "NO"
          },
          {
            "t": "texto",
            "v": ", nunca o NC: assim a fita fica apagada se o ESP32 estiver desligado ou reiniciando."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "Em que placas isto roda"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O projeto nasceu de ESP32, e por muito tempo essa era a resposta inteira. Ela deixou de ser: painel, aplicativo, broker e banco nunca souberam qual placa está do outro lado, e quem sabia era a biblioteca comum do firmware. O que dependia da placa — reiniciar, medir a RAM livre, ler o MAC, abrir a conexão TLS — foi para "
          },
          {
            "t": "codigo",
            "v": "firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h"
          },
          {
            "t": "texto",
            "v": ", e placa nova é um bloco novo lá."
          }
        ]
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Placa"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Estado"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Painel e app"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Voz sem ponte"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Gravar pela rede"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "ESP32 (WROOM, DevKit)"
              }
            ],
            [
              {
                "t": "texto",
                "v": "em produção"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "ESP32-CAM"
              }
            ],
            [
              {
                "t": "texto",
                "v": "compila, nunca gravada"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Arduino UNO R4 WiFi"
              }
            ],
            [
              {
                "t": "texto",
                "v": "gravada na placa"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "não"
              }
            ],
            [
              {
                "t": "texto",
                "v": "não"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "ESP8266"
              }
            ],
            [
              {
                "t": "texto",
                "v": "prevista, nunca compilada"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "UNO R4 Minima, Uno, Nano, Mega"
              }
            ],
            [
              {
                "t": "texto",
                "v": "não tem rádio"
              }
            ],
            [
              {
                "t": "texto",
                "v": "—"
              }
            ],
            [
              {
                "t": "texto",
                "v": "—"
              }
            ],
            [
              {
                "t": "texto",
                "v": "—"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Os dois \"não\" do UNO R4 WiFi não são trabalho por fazer. A SinricPro, que leva a voz direto ao firmware, declara suportar "
          },
          {
            "t": "codigo",
            "v": "esp8266"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "esp32"
          },
          {
            "t": "texto",
            "v": " e "
          },
          {
            "t": "codigo",
            "v": "rp2040"
          },
          {
            "t": "texto",
            "v": "; a gravação pela rede é o "
          },
          {
            "t": "codigo",
            "v": "ArduinoOTA"
          },
          {
            "t": "texto",
            "v": ", que vem no core do ESP. Em ambos falta do lado da biblioteca de terceiros, não do lado desta placa — e o comando pelo painel continua igual, porque esse caminho é MQTT."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O UNO R4 WiFi é dois chips: o sketch roda num Renesas RA4M1 (Cortex-M0+, 32 KB de RAM) e o Wi-Fi é um ESP32-S3 ao lado. Na prática isso dá pinos de 5 V, que ligam em módulo de relé sem conversor de nível, TLS validado de verdade, e uma matriz de 12x8 LEDs na própria placa que o firmware usa como painel de estado. Em troca, a RAM é dez vezes menor: o "
          },
          {
            "t": "codigo",
            "v": "Serial"
          },
          {
            "t": "texto",
            "v": " dela não tem "
          },
          {
            "t": "codigo",
            "v": "printf"
          },
          {
            "t": "texto",
            "v": ", e a base usa "
          },
          {
            "t": "codigo",
            "v": "placaLog"
          },
          {
            "t": "texto",
            "v": " com buffer de pilha por causa disso."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Ligação do relé de 5 V no UNO R4 WiFi:"
          }
        ]
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Pino do UNO R4"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Vai para"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "D7"
              }
            ],
            [
              {
                "t": "texto",
                "v": "IN do módulo relé"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "5V"
              }
            ],
            [
              {
                "t": "texto",
                "v": "VCC do módulo relé"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "GND"
              }
            ],
            [
              {
                "t": "texto",
                "v": "GND do relé e da fonte"
              }
            ]
          ]
        ]
      }
    ]
  },
  {
    "id": "publicacao",
    "titulo": "Publicação",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O painel roda em <https://iot-fita-led.vercel.app>. O repositório é "
          },
          {
            "t": "codigo",
            "v": "estevam5s/alexa-iot"
          },
          {
            "t": "texto",
            "v": ", privado, e a Vercel está ligada a ele: "
          },
          {
            "t": "forte",
            "v": "todo push na branch `main` publica em produção automaticamente"
          },
          {
            "t": "texto",
            "v": "."
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "git add -A\ngit commit -m \"o que mudou\"\ngit push"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Branches diferentes de "
          },
          {
            "t": "codigo",
            "v": "main"
          },
          {
            "t": "texto",
            "v": " geram deploy de prévia, com URL própria, sem tocar em produção. Útil para experimentar sem risco."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "As variáveis de ambiente vivem no projeto da Vercel, não no repositório. Só duas são públicas: a URL do Supabase e a chave anon. "
          },
          {
            "t": "codigo",
            "v": "SUPABASE_SERVICE_ROLE_KEY"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "MQTT_URL"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "MQTT_USER"
          },
          {
            "t": "texto",
            "v": " e "
          },
          {
            "t": "codigo",
            "v": "MQTT_PASS"
          },
          {
            "t": "texto",
            "v": " estão marcadas como encrypted e existem apenas no servidor."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "A raiz do projeto na Vercel aponta para "
          },
          {
            "t": "codigo",
            "v": "web/"
          },
          {
            "t": "texto",
            "v": ", já que o repositório guarda o painel, o aplicativo e o firmware juntos."
          }
        ]
      }
    ]
  },
  {
    "id": "agenda-e-cenas",
    "titulo": "Agenda e cenas",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "Agendamentos"
          },
          {
            "t": "texto",
            "v": " rodam no banco, com "
          },
          {
            "t": "codigo",
            "v": "pg_cron"
          },
          {
            "t": "texto",
            "v": " a cada minuto. Valem com o navegador fechado e o celular desligado. O horário é o de Brasília, convertido na hora de comparar."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "Cenas"
          },
          {
            "t": "texto",
            "v": " são combinações salvas de cor, brilho e efeito, aplicadas em um toque. Elas não disparam sozinhas: para isso, crie um agendamento."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "A entrega até a placa passa por "
          },
          {
            "t": "codigo",
            "v": "pg_net"
          },
          {
            "t": "texto",
            "v": ": o cron chama "
          },
          {
            "t": "codigo",
            "v": "/api/automacao"
          },
          {
            "t": "texto",
            "v": ", que valida um segredo guardado em "
          },
          {
            "t": "codigo",
            "v": "public.config_automacao"
          },
          {
            "t": "texto",
            "v": " e publica no broker. Sem esse elo o banco ficaria coerente e a fita não mudaria, que é o pior dos mundos."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Verificado na bancada: um agendamento criado para dali a 100 segundos disparou sozinho e a placa registrou "
          },
          {
            "t": "codigo",
            "v": "{\"ligado\":true,\"cor\":\"#00ff88\",\"brilho\":55}"
          },
          {
            "t": "texto",
            "v": " no serial, sem nenhum navegador aberto."
          }
        ]
      }
    ]
  },
  {
    "id": "app-movel",
    "titulo": "App móvel",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Publicado como "
          },
          {
            "t": "codigo",
            "v": "@estevam5s/controle-iot"
          },
          {
            "t": "texto",
            "v": ". Para atualizar sem passar pela loja:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "cd App\nCI=1 npx eas-cli update --branch production --environment production -m \"o que mudou\""
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Gerar um APK instalável:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "CI=1 npx eas-cli build --platform android --profile preview"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "As variáveis do app vivem no EAS, não no repositório. Só as "
          },
          {
            "t": "codigo",
            "v": "EXPO_PUBLIC_*"
          },
          {
            "t": "texto",
            "v": " entram no bundle, e nenhuma delas é segredo."
          }
        ]
      }
    ]
  },
  {
    "id": "marca",
    "titulo": "Marca",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O logo vive em "
          },
          {
            "t": "codigo",
            "v": "logo.png"
          },
          {
            "t": "texto",
            "v": ", na raiz. Os assets derivados foram gerados a partir dele e ficam versionados:"
          }
        ]
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Arquivo"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Uso"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "codigo",
                "v": "web/src/app/favicon.ico"
              }
            ],
            [
              {
                "t": "texto",
                "v": "aba do navegador, 16/32/48 px"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "web/src/app/icon.png"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ícone de 512 px, PWA e navbar"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "web/src/app/apple-icon.png"
              }
            ],
            [
              {
                "t": "texto",
                "v": "atalho na tela de início do iOS"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "web/src/app/opengraph-image.png"
              }
            ],
            [
              {
                "t": "texto",
                "v": "prévia ao compartilhar o link"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "App/assets/icon.png"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ícone do app"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "App/assets/adaptive-icon.png"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ícone adaptativo do Android"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "App/assets/splash-icon.png"
              }
            ],
            [
              {
                "t": "texto",
                "v": "tela de abertura"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Duas decisões que valem registro. O favicon usa um recorte fechado na casa com o anel da Alexa: o logo inteiro vira um borrão azul em 16 px. E a marca aparece sempre dentro de um quadrado preto próprio, porque é neon sobre preto e sumiria no tema claro."
          }
        ]
      }
    ]
  },
  {
    "id": "configurando-sem-editar-arquivo",
    "titulo": "Configurando sem editar arquivo",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Rede Wi-Fi, credenciais do Sinric e endereço do broker mudam com o tempo. Em "
          },
          {
            "t": "forte",
            "v": "Dispositivos"
          },
          {
            "t": "texto",
            "v": " dá para editar tudo isso pelo painel ou pelo app, e o botão "
          },
          {
            "t": "codigo",
            "v": "secrets.h"
          },
          {
            "t": "texto",
            "v": " monta o arquivo pronto para colar em "
          },
          {
            "t": "codigo",
            "v": "firmware/"
          },
          {
            "t": "texto",
            "v": ". Isso evita erro de digitação e garante que o namespace MQTT e o token batem com o cadastro."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O que fica no banco é a configuração desejada; a placa continua com a cópia gravada nela. Depois de mudar algo, gere o arquivo e regrave."
          }
        ]
      }
    ]
  },
  {
    "id": "entrega-dos-agendamentos",
    "titulo": "Entrega dos agendamentos",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O caminho normal é push: o cron do banco chama a API, que publica no broker. Só que MQTT não garante entrega, e uma assinatura caída sem a placa perceber faz a mensagem sumir em silêncio. Foi o que aconteceu num teste real: o "
          },
          {
            "t": "codigo",
            "v": "pg_net"
          },
          {
            "t": "texto",
            "v": " registrou HTTP 200, o broker aceitou a publicação, e mesmo assim a fita não mudou."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Por isso existe uma segunda camada, por pull: junto de cada telemetria o firmware pergunta se ficou algum comando de automação para trás e aplica o mais recente. A rota "
          },
          {
            "t": "codigo",
            "v": "/api/automacao"
          },
          {
            "t": "texto",
            "v": " marca o comando como aplicado quando o push dá certo, então o pull não repete o que já foi entregue."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Comandos com mais de dez minutos são descartados: ninguém quer a luz acendendo sozinha porque um agendamento antigo ficou pendurado na fila."
          }
        ]
      }
    ]
  },
  {
    "id": "quando-a-fita-nao-acende",
    "titulo": "Quando a fita não acende",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "!"
          },
          {
            "t": "link",
            "v": "Três fios, três destinos diferentes",
            "href": "docs/img/ligacao-fita-3-fios.png"
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "A confusão mais comum é tratar energia e dado como a mesma coisa. A fita precisa das duas, e elas vêm de lugares diferentes: os 12V da fonte, o dado do ESP32. O ESP32 não tem 12V para dar e nunca vai ter — sem a fonte, nenhuma cor acende."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O vermelho da fita "
          },
          {
            "t": "forte",
            "v": "nunca"
          },
          {
            "t": "texto",
            "v": " encosta no ESP32. O único fio que os dois compartilham é o terra, e compartilhar o terra não é detalhe: o dado é uma tensão, e tensão só existe comparada com alguma coisa. Sem terra em comum, a fita recebe sinal sem referência e ignora tudo."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Duas causas já aconteceram neste projeto, e nenhuma das duas dá erro em lugar nenhum — é o que torna as duas difíceis."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "A placa estava com o firmware do relé."
          },
          {
            "t": "texto",
            "v": " O "
          },
          {
            "t": "codigo",
            "v": "luz-completo"
          },
          {
            "t": "texto",
            "v": " liga e desliga um GPIO; ele nunca emite dados de WS2811. Com ele gravado, nenhuma fiação faz a fita responder. O jeito de conferir é o banner no boot:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "",
        "texto": "=== Fita de LED: Alexa + MQTT + Supabase ===   -> relé,  errado para a fita\n=== Fita endereçável: cor, brilho e efeitos ===  -> certo"
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "python3 scripts/boot.py     # reseta e mostra o banner\n./scripts/gravar.sh rgb     # grava o certo"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "A FastLED estava no driver errado."
          },
          {
            "t": "texto",
            "v": " A versão está presa em 3.7.8 no "
          },
          {
            "t": "codigo",
            "v": "setup.sh"
          },
          {
            "t": "texto",
            "v": ", e a versão importa. Da 3.9 em diante ela decide se pode usar a RMT do ESP32 assim:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "c",
        "texto": "#define FASTLED_ESP32_HAS_RMT SOC_RMT_SUPPORTED"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "codigo",
            "v": "SOC_RMT_SUPPORTED"
          },
          {
            "t": "texto",
            "v": " nasceu no ESP-IDF 5. No core 2.0.17 o "
          },
          {
            "t": "codigo",
            "v": "soc_caps.h"
          },
          {
            "t": "texto",
            "v": " tem "
          },
          {
            "t": "codigo",
            "v": "SOC_RMT_GROUPS"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "SOC_RMT_CHANNELS_PER_GROUP"
          },
          {
            "t": "texto",
            "v": " e mais uma dúzia de irmãos, mas não esse. Num "
          },
          {
            "t": "codigo",
            "v": "#if"
          },
          {
            "t": "texto",
            "v": ", macro que não existe vale zero: a FastLED conclui que a placa não tem RMT e cai num controlador que gera os pulsos batendo o pino na unha. WS2811 lê cada bit pelo tempo que a linha fica alta, em centenas de nanossegundos, e um laço em C interrompido pelo Wi-Fi não segura isso — a fita fica apagada e o firmware acha que escreveu. Escreveu mesmo; ninguém do outro lado entendeu."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O aviso aparece no boot, e é só ele:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "",
        "texto": "WARN: Using GENERIC fallback clockless controller - platform-specific driver not available!"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Definir a macro na mão destrava a detecção, mas aí aparece o motivo real de ela estar quebrada: o driver RMT4 da 3.10 não compila — referencia "
          },
          {
            "t": "codigo",
            "v": "ChannelEngineRMT4::create()"
          },
          {
            "t": "texto",
            "v": ", que não existe. Esse caminho apodreceu porque o IDF 4 saiu de suporte. Subir a FastLED só vale junto com o core 3.x, que usa RMT5."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "Descobrir em que pino o dado está"
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/gravar.sh diagnostico-fita\n./scripts/monitor.sh"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Registra a fita em 17 GPIOs e acende um de cada vez, dois segundos e meio cada, anunciando no serial qual está ativo. Você olha para a fita; quando ela acender, o pino escrito na tela é onde o fio realmente está. Não usa Wi-Fi, MQTT nem banco: se acender aqui, o problema estava na configuração; se não acender em nenhum pino, o problema é físico."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "A cor é branco de propósito — branco é os três canais no máximo, então independe da ordem de cores. A segunda rodada acende só três pixels: se a fita reagir nela e ficar apagada na primeira, o dado chega e o que falta é corrente."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Terminado, volte para o firmware de verdade com "
          },
          {
            "t": "codigo",
            "v": "./scripts/gravar.sh rgb"
          },
          {
            "t": "texto",
            "v": "."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "Testar sem depender do painel"
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "node scripts/testar-fita.mjs"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Publica vermelho, verde, azul, arco-íris e branco pleno, três segundos cada. A ordem é proposital: as cores puras revelam ordem de cores trocada (se o painel manda vermelho e sai azul, é "
          },
          {
            "t": "codigo",
            "v": "ORDEM_CORES"
          },
          {
            "t": "texto",
            "v": " no "
          },
          {
            "t": "codigo",
            "v": "luz-rgb.ino"
          },
          {
            "t": "texto",
            "v": "), e o branco no fim é o teste de fonte, porque é o estado que mais puxa corrente."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Se a sequência rodar até o fim e a fita continuar apagada, o que falta está no fio ou na fonte:"
          }
        ]
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Sintoma"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Onde olhar"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "nada acende"
              }
            ],
            [
              {
                "t": "texto",
                "v": "os 12V da fita, e o terra comum entre fonte e ESP32"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "acende na cor errada"
              }
            ],
            [
              {
                "t": "codigo",
                "v": "ORDEM_CORES"
              },
              {
                "t": "texto",
                "v": " no "
              },
              {
                "t": "codigo",
                "v": "luz-rgb.ino"
              },
              {
                "t": "texto",
                "v": ": BRG, RGB ou GRB"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "só os primeiros LEDs"
              }
            ],
            [
              {
                "t": "texto",
                "v": "fonte fraca, ou "
              },
              {
                "t": "codigo",
                "v": "NUM_LEDS"
              },
              {
                "t": "texto",
                "v": " menor que a fita"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "pisca no branco"
              }
            ],
            [
              {
                "t": "texto",
                "v": "fonte no limite; baixe "
              },
              {
                "t": "codigo",
                "v": "LIMITE_MILIAMPERES"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O terra comum é o esquecimento mais comum: o dado do ESP32 só faz sentido para a fita se os dois compartilharem o GND. Só o fio de dados não basta."
          }
        ]
      }
    ]
  },
  {
    "id": "quando-o-rele-nao-aciona",
    "titulo": "Quando o relé não aciona",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O módulo tem três pinos: "
          },
          {
            "t": "forte",
            "v": "IN, GND e VCC"
          },
          {
            "t": "texto",
            "v": ". Os três precisam estar ligados. LED aceso significa apenas que VCC e GND estão bons; se o IN estiver solto, o relé nunca comuta e nada no software resolve."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Para descobrir onde o fio de sinal está de fato:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/gravar.sh diagnostico\npython3 scripts/boot.py"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O firmware varre os GPIOs seguros um a um, anunciando cada um no serial e alternando o nível. Quando o relé clicar, o pino anunciado é onde o fio está, e o texto diz se ele aciona em nível alto ou baixo."
          }
        ]
      }
    ]
  },
  {
    "id": "varios-aparelhos",
    "titulo": "Vários aparelhos",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O projeto controla mais de um ESP32 ao mesmo tempo. Cada aparelho tem namespace MQTT próprio, token próprio e device próprio na Alexa; o painel troca entre eles por um seletor, e a agenda, o histórico e a telemetria são separados."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Hoje estão cadastrados a "
          },
          {
            "t": "forte",
            "v": "Fita de LED"
          },
          {
            "t": "texto",
            "v": " e a "
          },
          {
            "t": "forte",
            "v": "Cafeteira"
          },
          {
            "t": "texto",
            "v": ". A conta gratuita do Sinric Pro permite três aparelhos com voz."
          }
        ]
      }
    ]
  },
  {
    "id": "aparelhos-com-firmware-pronto",
    "titulo": "Aparelhos com firmware pronto",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Seis integrações já têm código escrito, compilando e gravável por um comando — só falta comprar a placa. Elas vivem em "
          },
          {
            "t": "codigo",
            "v": "firmware/integracoes/"
          },
          {
            "t": "texto",
            "v": ", cada uma na própria pasta, e "
          },
          {
            "t": "forte",
            "v": "nenhuma altera o firmware que já está gravado"
          },
          {
            "t": "texto",
            "v": " na fita e na cafeteira."
          }
        ]
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Pasta"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Aparelho"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Placa"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Componente"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Alexa"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "codigo",
                "v": "sensor-temperatura"
              }
            ],
            [
              {
                "t": "texto",
                "v": "temperatura e umidade"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ESP32 ou ESP8266"
              }
            ],
            [
              {
                "t": "texto",
                "v": "DHT22"
              }
            ],
            [
              {
                "t": "texto",
                "v": "Temperature Sensor"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "sensor-presenca"
              }
            ],
            [
              {
                "t": "texto",
                "v": "presença"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ESP32 ou ESP8266"
              }
            ],
            [
              {
                "t": "texto",
                "v": "HC-SR501 ou RCWL-0516"
              }
            ],
            [
              {
                "t": "texto",
                "v": "Motion Sensor"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "fechadura"
              }
            ],
            [
              {
                "t": "texto",
                "v": "fechadura elétrica"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ESP32 ou ESP8266"
              }
            ],
            [
              {
                "t": "texto",
                "v": "solenoide 12V por relé"
              }
            ],
            [
              {
                "t": "texto",
                "v": "Lock"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "tomada-medida"
              }
            ],
            [
              {
                "t": "texto",
                "v": "tomada medindo consumo"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ESP32"
              }
            ],
            [
              {
                "t": "texto",
                "v": "relé + PZEM-004T v3"
              }
            ],
            [
              {
                "t": "texto",
                "v": "Switch + Power Sensor"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "ar-condicionado"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ar-condicionado"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ESP32 ou ESP8266"
              }
            ],
            [
              {
                "t": "texto",
                "v": "LED infravermelho"
              }
            ],
            [
              {
                "t": "texto",
                "v": "Window AC Unit"
              }
            ]
          ],
          [
            [
              {
                "t": "codigo",
                "v": "camera"
              }
            ],
            [
              {
                "t": "texto",
                "v": "câmera"
              }
            ],
            [
              {
                "t": "texto",
                "v": "ESP32-CAM"
              }
            ],
            [
              {
                "t": "texto",
                "v": "OV2640 embutido"
              }
            ],
            [
              {
                "t": "texto",
                "v": "Camera"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Existe ainda "
          },
          {
            "t": "codigo",
            "v": "ar-descobrir"
          },
          {
            "t": "texto",
            "v": ", que não controla nada: é um sketch de bancada que lê o controle remoto original e imprime o nome do protocolo do seu aparelho, para colocar no sketch do ar-condicionado."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "A parte que não se repete"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Wi-Fi com reconexão, MQTT com *last will*, telemetria no Supabase e gravação pela rede são iguais em todo aparelho do projeto. Isso virou a biblioteca "
          },
          {
            "t": "codigo",
            "v": "firmware/integracoes/biblioteca/AlexaIotBase"
          },
          {
            "t": "texto",
            "v": ", e cada sketch implementa só duas funções — o que fazer com um comando que chegou e o que acrescentar à telemetria — ficando com umas quarenta linhas próprias."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Ela é header-only de propósito: assim enxerga o "
          },
          {
            "t": "codigo",
            "v": "secrets.h"
          },
          {
            "t": "texto",
            "v": " do sketch, que é justamente o arquivo que não vai para o repositório."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "O que foi verificado e o que não foi"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Os sete sketches compilam sem aviso para "
          },
          {
            "t": "codigo",
            "v": "esp32:esp32:esp32"
          },
          {
            "t": "texto",
            "v": " com o core 2.0.17, C++17 e "
          },
          {
            "t": "codigo",
            "v": "min_spiffs"
          },
          {
            "t": "texto",
            "v": " (a câmera usa o perfil "
          },
          {
            "t": "codigo",
            "v": "esp32cam"
          },
          {
            "t": "texto",
            "v": "). O maior é o ar-condicionado, com 1,09 MB — 55% da partição."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "Nada foi testado em hardware"
          },
          {
            "t": "texto",
            "v": ", porque as placas ainda não foram compradas. Compilar prova que o código está correto para o compilador, não que o fio está no pino certo."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "Nada foi compilado para ESP8266"
          },
          {
            "t": "texto",
            "v": ": o core não está instalado nesta máquina. A base trata as diferenças ("
          },
          {
            "t": "codigo",
            "v": "ESP8266WiFi.h"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "WiFi.hostname"
          },
          {
            "t": "texto",
            "v": ", "
          },
          {
            "t": "codigo",
            "v": "SoftwareSerial"
          },
          {
            "t": "texto",
            "v": " no PZEM), mas isso é cuidado de escrita, não verificação."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Arduino Uno, Nano e Mega não servem: não têm rede, e a base inteira depende disso. O "
          },
          {
            "t": "codigo",
            "v": "#error"
          },
          {
            "t": "texto",
            "v": " no topo da biblioteca avisa em vez de deixar o erro aparecer mais tarde e confuso."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "Antes do primeiro fio"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Duas dessas integrações merecem leitura antes da chave de fenda. A "
          },
          {
            "t": "forte",
            "v": "tomada com medição"
          },
          {
            "t": "texto",
            "v": " mexe com 127 ou 220 V, e o transformador de corrente do PZEM abraça o fio de fase em vez de cortá-lo. A "
          },
          {
            "t": "forte",
            "v": "fechadura"
          },
          {
            "t": "texto",
            "v": " tem consequência de falha diferente do resto: um comando perdido numa luz é irrelevante, numa porta não — mantenha a fechadura mecânica funcionando, porque falta de luz é o caso normal e não a exceção. O cabeçalho de cada sketch traz a lista completa."
          }
        ]
      }
    ]
  },
  {
    "id": "reconhecer-a-placa-conectada",
    "titulo": "Reconhecer a placa conectada",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Em "
          },
          {
            "t": "forte",
            "v": "Dispositivos"
          },
          {
            "t": "texto",
            "v": " existe um cartão que diz qual placa está espetada no computador. Nenhum ESP32 aparece como \"ESP32\": o que o sistema enxerga é o conversor USB-serial soldado nela, e são poucos modelos — CH340, CH9102, CP2102, FT232 ou o USB nativo da Espressif. Do par VID/PID sai o chip, o palpite de qual placa é, o driver que o sistema pode pedir e a porta a passar para o script."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "As três plataformas resolvem isso de forma diferente, e a diferença está dita na tela:"
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "forte",
              "v": "Aplicativo de computador"
            },
            {
              "t": "texto",
              "v": ": o lado Rust lista as portas e os nomes de rede"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "direto do sistema, sem pedir nada, e revarre a cada dois segundos. Espetar o   cabo faz a placa aparecer sozinha."
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "forte",
              "v": "Painel no navegador"
            },
            {
              "t": "texto",
              "v": ": a Web Serial exige que você escolha a porta num"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "diálogo, uma vez. Isso não é limitação a contornar — sem esse passo, qualquer   página aberta saberia o que está espetado na sua USB. Funciona em Chrome, Edge   e Opera; Firefox e Safari não implementam."
          }
        ]
      },
      {
        "tipo": "lista",
        "itens": [
          [
            {
              "t": "forte",
              "v": "Celular"
            },
            {
              "t": "texto",
              "v": ": não tem. No iOS não existe serial para aplicativo comum e no"
            }
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Android o USB host não passa pelo Expo Go. O que a tela mostra é o que o   celular sabe de verdade e sabe bem: em que rede a placa entrou, com que IP e   com que sinal — que responde de qualquer lugar, e é a pergunta real na maioria   das vezes."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "As redes salvas, e o que não é lido"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O aplicativo de computador lista os "
          },
          {
            "t": "forte",
            "v": "nomes"
          },
          {
            "t": "texto",
            "v": " das redes Wi-Fi que a máquina já conhece ("
          },
          {
            "t": "codigo",
            "v": "networksetup"
          },
          {
            "t": "texto",
            "v": " no macOS, "
          },
          {
            "t": "codigo",
            "v": "netsh wlan"
          },
          {
            "t": "texto",
            "v": " no Windows, "
          },
          {
            "t": "codigo",
            "v": "nmcli"
          },
          {
            "t": "texto",
            "v": " no Linux), com a rede atual em primeiro. Clicar numa delas abre o cadastro com o SSID preenchido: errar o nome da rede é o motivo mais comum de a placa sumir depois de uma troca de configuração."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "forte",
            "v": "As senhas não são lidas."
          },
          {
            "t": "texto",
            "v": " Elas estão no chaveiro do sistema e existe comando para tirá-las de lá; nenhum é usado. Senha salva pertence a quem digitou, e um aplicativo que a lê sozinho é um aplicativo que a exfiltra sozinho. A senha continua indo pelas suas mãos, no campo logo abaixo."
          }
        ]
      }
    ]
  },
  {
    "id": "configurar-sem-cabo",
    "titulo": "Configurar sem cabo",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Depois da primeira gravação, mudanças de rede, credenciais e broker chegam sozinhas na placa. Você edita em "
          },
          {
            "t": "forte",
            "v": "Dispositivos"
          },
          {
            "t": "texto",
            "v": " e a placa aplica em até um minuto, reiniciando por conta própria."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Como funciona: cada alteração nos campos que o firmware usa incrementa uma versão no banco. A placa pergunta essa versão junto da telemetria e, quando muda, baixa a configuração inteira, grava na memória não volátil e reinicia. Ao subir de novo, confirma para o banco qual versão está rodando, e o painel mostra isso no cartão do aparelho."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O "
          },
          {
            "t": "codigo",
            "v": "secrets.h"
          },
          {
            "t": "texto",
            "v": " continua existindo como padrão de fábrica: é o que vale no primeiro boot de uma placa nova e para onde ela volta se algo der errado."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "O que protege contra ficar sem acesso"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Uma rede Wi-Fi errada salva no painel deixaria a placa órfã: sem rede, ela não buscaria a correção. Por isso o Wi-Fi novo entra em teste e só vira definitivo depois de conectar de fato. Se falhar, a placa volta sozinha para a última rede que funcionou e marca a configuração como recusada, em vez de tentar de novo em laço."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Isso não é teoria: aconteceu num teste real. A senha estava nula no banco, o firmware a tratou como vazia, a conexão falhou por trinta segundos e o retorno automático devolveu a placa à rede boa. O bug foi corrigido — campo vazio agora significa \"não informado\", nunca \"apagar\" — e a rede de segurança provou que funciona."
          }
        ]
      },
      {
        "tipo": "subtitulo",
        "texto": "O que ainda precisa de cabo"
      },
      {
        "tipo": "tabela",
        "cabecalho": [
          [
            {
              "t": "texto",
              "v": "Mudança"
            }
          ],
          [
            {
              "t": "texto",
              "v": "Precisa de cabo"
            }
          ]
        ],
        "linhas": [
          [
            [
              {
                "t": "texto",
                "v": "Cor, brilho, efeito"
              }
            ],
            [
              {
                "t": "texto",
                "v": "não, é instantâneo pelo MQTT"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Wi-Fi, Sinric, broker, GPIO, número de LEDs"
              }
            ],
            [
              {
                "t": "texto",
                "v": "não, chega em até um minuto"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Firmware novo, com código diferente"
              }
            ],
            [
              {
                "t": "texto",
                "v": "não, se a placa estiver ligada e na mesma rede"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Trocar entre firmwares diferentes"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim, uma vez"
              }
            ]
          ],
          [
            [
              {
                "t": "texto",
                "v": "Placa nova, primeira gravação"
              }
            ],
            [
              {
                "t": "texto",
                "v": "sim"
              }
            ]
          ]
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Para atualizar o código pela rede, sem cabo, o script grava por OTA. O IP aparece no painel, no cartão do aparelho:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/gravar.sh completo ota 192.168.0.50\n./scripts/gravar.sh rgb ota 192.168.1.111\n./scripts/gravar.sh cafeteira ota 192.168.1.120"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Ele compila e envia com o "
          },
          {
            "t": "codigo",
            "v": "espota.py"
          },
          {
            "t": "texto",
            "v": " do core, lendo a senha do OTA do próprio "
          },
          {
            "t": "codigo",
            "v": ".ino"
          },
          {
            "t": "texto",
            "v": " para não haver duas cópias do valor. Quem recebe é o firmware que já está rodando, então uma placa travada ou fora da rede só aceita cabo."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O painel monta esse comando pronto para cada aparelho, em "
          },
          {
            "t": "forte",
            "v": "Ligação → Mudei a configuração: preciso regravar a placa?"
          }
        ]
      }
    ]
  },
  {
    "id": "repositorio-e-deploy",
    "titulo": "Repositório e deploy",
    "blocos": [
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O código vive em "
          },
          {
            "t": "codigo",
            "v": "estevam5s/alexa-iot"
          },
          {
            "t": "texto",
            "v": ", privado. A Vercel está ligada a esse repositório: "
          },
          {
            "t": "forte",
            "v": "todo push na `main` publica em produção"
          },
          {
            "t": "texto",
            "v": ", e qualquer outra branch gera apenas uma prévia com URL própria."
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "git add -A\ngit commit -m \"o que mudou\"\ngit push          # a Vercel constrói e publica sozinha"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "O aplicativo continua com ciclo próprio, porque o Expo não passa pela Vercel:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "cd App\nnpm run publicar                                   # canal production\nCI=1 npx eas-cli update --branch preview --environment preview -m \"...\""
      },
      {
        "tipo": "subtitulo",
        "texto": "O que nunca entra no repositório"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Senhas de Wi-Fi, credenciais do Sinric, senha do broker, chave "
          },
          {
            "t": "codigo",
            "v": "service_role"
          },
          {
            "t": "texto",
            "v": ", tokens de gerenciamento e a arte original. Os arquivos "
          },
          {
            "t": "codigo",
            "v": ".example"
          },
          {
            "t": "texto",
            "v": " ao lado mostram o formato esperado, sem os valores."
          }
        ]
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Como o secret scanning do GitHub só existe em plano Enterprise para repositório privado, há uma verificação local instalada como hook de pre-commit:"
          }
        ]
      },
      {
        "tipo": "codigo",
        "lingua": "bash",
        "texto": "./scripts/verificar-segredos.sh                    # à mão, quando quiser\nln -sf ../../scripts/verificar-segredos.sh .git/hooks/pre-commit   # já instalado"
      },
      {
        "tipo": "paragrafo",
        "texto": [
          {
            "t": "texto",
            "v": "Ela procura formatos de credencial, não valores específicos: um segredo rotacionado continuaria sendo detectado. Se acusar falso positivo, ajuste o padrão no próprio script."
          }
        ]
      }
    ]
  }
];
