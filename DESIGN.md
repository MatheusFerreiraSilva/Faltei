---
name: Faltei
description: Orçamento de faltas da Medicina UNIRIO
colors:
  tinta: "#0E1A59"
  magenta: "#EC1580"
  alerta: "#C70F69"
  agua: "#3448B5"
  fundo-claro: "#E6E9F0"
  folha-clara: "#FFFFFF"
  apoio-claro: "#475569"
  folga: "#BFE3D0"
  programado: "#B9C4FF"
  atencao: "#FFD27A"
  critico: "#FF8FC4"
  fundo-escuro: "#060B26"
  folha-escura: "#0D1644"
  acao-escura: "#2F62F0"
  apoio-escuro: "#B4C0FC"
typography:
  body:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
rounded:
  folha: "32px"
---
# Design System: Faltei

> Descreve o que **existe** no código desde a Fase B (25/12/2026).

## Ideia
O saldo é água e o mascote boia nela. Faltou, a água desce. A cor do topo diz a situação antes do texto.

## Onde está
| Arquivo | O que tem |
|---|---|
| `src/visual/visual.css` | Todas as cores com nome (`:root` e `.dark`), formas e telas maiores |
| `src/visual/movimento.ts` | Ligar e desligar animações, mola, gotas, entrada em sequência |
| `src/visual/` | Peças: `Mascote`, `Numero`, `Janela` e `Gaveta`, `Aviso`, `Menu`, `Icone` |

## Cores
- **60%** neutros e a cor do humor; **30%** marinho e água; **10%** magenta.
- **Humor**, só atrás do mascote e nas cenas, sempre com texto marinho: folga (verde), programado (lilás), atenção (amarelo), crítico (rosa).
- Magenta puro não serve para texto pequeno; usar `--alerta`.
- Cor nova só como variável em `visual.css`. Nunca hexadecimal solto em componente.

| Variável | Claro | Escuro | Para quê |
|---|---|---|---|
| `--fundo` | `#E6E9F0` | `#060B26` | Atrás de tudo |
| `--folha` | `#FFFFFF` | `#0D1644` | Folhas e painéis |
| `--alto` | `#EEF1F7` | `#17246B` | Campo e botão dentro da folha |
| `--tinta` | `#0E1A59` | `#F8FAFC` | Texto |
| `--apoio` | `#475569` | `#B4C0FC` | Texto secundário |
| `--linha` | `#D9DFEA` | `#24368A` | Divisórias e contorno |
| `--acao` | `#0E1A59` | `#2F62F0` | Botão cheio e item escolhido |
| `--alerta` | `#C70F69` | `#FF7DBD` | Texto de risco |
| `--magenta` | `#EC1580` | `#FF4DA6` | Marca, prova, linha do agora |
| `--agua` | `#3448B5` | `#5B73F2` | Nível do saldo e foco do teclado |
| `--folga` | `#BFE3D0` | `#8CC7AC` | Humor |
| `--programado` | `#B9C4FF` | `#94A3F5` | Humor |
| `--atencao` | `#FFD27A` | `#E9B653` | Humor |
| `--critico` | `#FF8FC4` | `#F07FB2` | Humor |

O tema segue o aparelho até a pessoa escolher em Ajustes. A classe `.dark` troca só as variáveis.

## Tipografia
Só Nunito, de 500 a 900. Números com algarismos de largura fixa (`.num`). Nada abaixo de 12 px.

| Papel | Tamanho | Peso |
|---|---|---|
| Saldo no topo | 64 a 80 px; 104 em telas maiores | 900 |
| Título da página | 32 a 44 px | 900 |
| Saldo na lista | 30 px | 900 |
| Nome da matéria aberta | 26 px | 900 |
| Título de gaveta | 24 px | 900 |
| Aula e botão principal | 18 a 20 px | 800 |
| Texto | 16 px | 500 |
| Apoio | 14 px | 600 |

Tamanhos em `rem`, para acompanhar a letra do aparelho; só os números gigantes e o que mora em sete colunas têm teto. O `<meta name="text-scale">` faz o Chrome do Android repassar essa escolha; o iPhone ainda não repassa.

## Forma e espaço
- Folhas com 32 px de canto; botões com 18 a 24 px ou em pílula. Sem sombra em cartão; sombra e vidro só no que flutua (menu, aviso).
- Margem lateral de 20 px no celular e 32 px a partir de 768.
- Hachura diagonal quer dizer "sem aula": horário livre e feriado. Gota quer dizer falta; ponto magenta, prova.
- Ícones próprios em `src/visual/Icone.tsx`: traço de 2 px, 24 × 24, cantos redondos. Não misturar com outra família.

## Peças
| Peça | Onde | Quando usar |
|---|---|---|
| Topo com água | `.heroi` | Responder a pergunta da tela, com mascote e saldo |
| Folha e painel | `.folha`, `.painel` | Conteúdo |
| Botão cheio | `.cheio` | A ação principal, uma por bloco |
| Botão de contorno | `.contorno` | Segunda opção |
| Botão de texto | `.texto` | Desfazer e ações raras; `.perigo` ao apagar |
| Seletor | `.seg` | Dois ou três modos da mesma tela |
| Tanque | `.tanque` | Nível do saldo de uma matéria na lista |
| Gaveta | `Gaveta` em `Janela.tsx` | Tarefa curta; sobe no celular, fica no centro em telas maiores |
| Aviso | `avisar()` em `Aviso.tsx` | Confirmar uma ação por 6 s, com "Desfazer" |
| Mascote | `MascoteVivo` no topo, `Mascote` parado no resto | Dar humor ao saldo (`docs/MASCOTE.md`) |

Gaveta dentro de painel: estilo de cabeçalho usa filho direto (`.det>header`), para não vazar para a gaveta de dentro.

## Telas
| Largura | Navegação | Conteúdo |
|---|---|---|
| até 767 px | Barra inferior de vidro | Uma coluna |
| 768 a 1199 px | Barra lateral estreita | Duas colunas |
| 1200 px ou mais | Barra lateral com nomes | Duas colunas e a matéria em foco à direita |

## Regras
- Um botão cheio por bloco; o resto é contorno ou texto sublinhado.
- Todo controle tem pelo menos 44 px.
- Tudo que muda o saldo tem "Desfazer" no aviso e continua desfazível depois.
- Cor de risco sempre acompanhada de texto.
- Textos curtos e diretos; o app não explica o próprio desenho.

## Acessibilidade
Meta: WCAG 2.2 AA.
- Contraste de 4,5:1 em texto, nos dois temas.
- Foco do teclado visível: contorno de 3 px na cor da água.
- Janelas em `<dialog>` nativo: prendem o foco, fecham no Esc e devolvem o foco.
- Desenho decorativo sai do leitor de tela com `aria-hidden`; o saldo é lido por extenso.
- "Reduzir movimento" e "reduzir transparência" do aparelho são respeitados.
- Falta conferir com leitor de tela em aparelho real.

## Como conferir
Prints em 360, 390, 768 e 1280 px, claro e escuro. `uso-teste/` cobra as cinco abas sem erro nem rolagem lateral.

Texto do app: `docs/LINGUAGEM.md`. Movimento: `docs/MOTION.md`.
