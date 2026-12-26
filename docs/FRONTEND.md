# Front-end

App de página única em React 19, TypeScript, Vite 8 e Tailwind 4, instalável como PWA. Qual arquivo faz o quê: `ARQUITETURA.md`. Aparência: `../DESIGN.md`. Movimento: `MOTION.md`. Textos: `LINGUAGEM.md`.

## Telas
| Aba | Pergunta | Arquivo |
|---|---|---|
| Hoje | O que tenho agora e quanto ainda posso gastar? | `TabHoje.tsx` |
| Calendário | Quando? | `TabCalendario.tsx` |
| Matérias | Quanto sobra em cada uma? | `TabMaterias.tsx` |
| Simulador | Posso faltar? | `TabSimulador.tsx` |
| Grade | Como é a minha semana? E a do próximo semestre? | `TabGrade.tsx`, `grade/PlanejarGrade.tsx` |

O porquê de cada uma está em `protocolos/04` a `08` e `15`.

| Fora das abas | Quando aparece |
|---|---|
| Convite para instalar | Primeira visita em celular ou tablet |
| Entrada e conta barrada | Sem conta; ou conta de fora, sem confirmar ou sem aceite |
| Filme de abertura | Primeiro uso, e em Ajustes |
| Página da matéria | Toque em uma matéria; no computador, painel à direita |
| Ajustes | Botão no topo: tema, animações, cenas, conta, cópia, privacidade, "Achei um erro" |
| Administração | Só para o dono (`ADMINISTRACAO.md`) |

## Caminho do dado
1. `useFalteiStore` junta as stores em um objeto.
2. `contexto.tsx` entrega esse objeto e as ações com aviso e "Desfazer".
3. A tela lê com `useApp()` e pede contas a funções puras de `src/utils`.

Regras:
- Tela não calcula limite nem fala com o Firebase.
- Mudança que mexe no saldo passa pelas ações do contexto, para ganhar "Desfazer".
- Todo saldo em texto ou cor vem de `utils/situacao.ts`. É uma régua só.
- Ação de botão com espera usa a trava de `utils/singleFlight.ts`: dois toques valem um.

## Navegação
Por estado, sem roteador. O endereço só vale na abertura: `?tab=hoje|calendario|materias|simulador|grade`, `?materiaId=` e `?autostart=1`, que abre com dados de exemplo. O botão voltar do Android fecha janelas, mas não troca de aba.

No computador: F registra a falta, Z desfaz, setas e Esc funcionam nas janelas.

## Modos
| Modo | Onde ficam os dados |
|---|---|
| Com conta | Firestore, com cópia no aparelho |
| Sem conta | Só no aparelho; migra ao entrar |

## O que fica no aparelho
| Chave | Conteúdo |
|---|---|
| `faltei_preview_state_v1` | Tudo de quem usa sem conta |
| `faltei_copia_conta_v1` | Última situação da conta, para abrir na hora, só leitura; some ao sair ou trocar de conta |
| `faltei_reserva_{uid}` | O que o servidor recusou (`BACKEND.md`) |
| `faltei_termos_v1`, `faltei_sem_conta`, `faltei_instalar` | Aceite, entrada sem conta e convite de instalação |
| `faltei_theme`, `faltei_animacoes`, `faltei_cenas`, `faltei_cenas_som` | Preferências |
| `faltei_apresentacao`, `faltei_cenas_vistas`, `faltei_cena_critica`, `faltei_semestre` | O que já foi visto |
| `faltei_recado_lido`, `faltei_horario_mantido` | Recado lido; horário que a pessoa preferiu manter |

"Apagar conta" remove todas. Chave nova começa com `faltei` para entrar nessa limpeza. Todo acesso ao armazenamento tolera bloqueio do navegador.

## Instalação, versão nova e uso sem internet
- `vite-plugin-pwa` guarda os arquivos do app. O filme de abertura fica fora e só baixa quando toca.
- O app avisa "Tem versão nova" e espera o toque. Sem o toque, ela entra na próxima abertura. Nunca recarrega no meio de um registro.
- A Nunito mora dentro do app (`@fontsource-variable`, licença OFL). Quando vinha do Google, uma falha na busca deixava a tela em branco.
- Ícones: `node docs/imagens/icones.mjs` faz todos a partir do mascote, inclusive o selo da notificação.

## Peso
- Primeira tela: até 180 KB comprimidos, cobrado no CI. Hoje tem 143.
- Só a aba Hoje vem no início; o resto usa `React.lazy`.
- O Firebase (cerca de 205 KB) baixa depois da primeira tela.
- Biblioteca nova precisa valer o peso. Animação, sons e gráficos são feitos em casa.

## Tela nova, passo a passo
1. Aprovação do dono.
2. Conta em `src/utils`, com teste.
3. Tela com as peças de `src/visual` e cores de `visual.css`.
4. Textos conforme `LINGUAGEM.md`; estados vazio, carregando, erro e sem internet.
5. Roteiro em `uso-teste/`; prints em 360, 390, 768 e 1280 px, claro e escuro.
6. Documentar no arquivo do assunto, no mesmo commit.
