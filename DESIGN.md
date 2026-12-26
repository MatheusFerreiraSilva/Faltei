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

## Tipografia
Só Nunito, de 500 a 900. Números com algarismos de largura fixa (`.num`). Nada abaixo de 12 px. Tamanhos em `rem`, para acompanhar a letra do aparelho; só os números gigantes e o que mora em sete colunas têm teto. O `<meta name="text-scale">` faz o Chrome do Android repassar essa escolha; o iPhone ainda não repassa.

## Forma
Folhas com 32 px de canto, botões em pílula ou 18 a 24 px. Sem sombra em cartão; sombra e vidro só no que flutua (menu, aviso).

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
