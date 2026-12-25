---
name: faltei.
description: Orçamento de faltas da Medicina UNIRIO
colors:
  marinho: "#0E1A59"
  magenta: "#EC1580"
  magenta-escuro: "#FF4DA6"
  azul-acao-escuro: "#2563EB"
  fundo-claro: "#E6E9F0"
  superficie-clara: "#FFFFFF"
  borda-clara: "#CBD5E1"
  texto-secundario-claro: "#475569"
  fundo-escuro: "#060B26"
  superficie-escura: "#0D1644"
  superficie-escura-alta: "#142263"
  borda-escura: "#24368A"
  texto-escuro: "#F8FAFC"
  texto-secundario-escuro: "#A5B4FC"
typography:
  body:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
rounded:
  card: "24px"
---
# Design System: faltei.

> Descreve o que **existe** no código em 25/12/2026. O redesenho proposto está em `docs/ROADMAP.md` (F1) e só substitui este arquivo depois de aprovado e construído.

## Overview
Cartões arredondados sobre fundo cinza-azulado, marinho dominante e magenta de destaque. Mascote geométrico. Clima amigável e um pouco irreverente.

## Colors
As cores estão escritas direto nos componentes: 58 hexadecimais distintos em `src/components`, sem tokens.

**Contraste medido** (mínimo AA para texto normal: 4,5:1)

| Par | Razão | Texto normal |
|---|---|---|
| marinho / branco | 16,02 | passa |
| marinho / fundo claro | 13,18 | passa |
| texto secundário / branco | 7,58 | passa |
| texto secundário escuro / superfície escura | 8,67 | passa |
| magenta escuro `#FF4DA6` / superfície escura | 5,65 | passa |
| texto claro / azul de ação `#2563EB` | 4,94 | passa |
| **magenta / branco (e branco / magenta)** | **4,21** | **falha** |
| **magenta / superfície escura** | **4,10** | **falha** |
| **magenta / marinho** | **3,80** | **falha** |
| **magenta / fundo claro** | **3,47** | **falha** |

O magenta puro só serve para texto grande (24px, ou 18,66px em negrito), ícones e preenchimentos. Candidato para texto pequeno no claro: `#C70F69` (5,67 no branco).

**Meta 60/30/10 (proposta):** 60% neutros, 30% marinho, 10% magenta. Magenta marca a ação principal ou o risco, nunca decoração.

## Typography
Nunito (600–900) em interface; JetBrains Mono em horários e números. Vêm do Google Fonts. Há cerca de 200 usos de texto entre 9 e 11px, pequenos demais para uso em movimento.

## Layout
Coluna única até `max-w-5xl`, dock inferior fixo com 5 abas em todos os tamanhos. Tablet e desktop só alargam o layout do celular. No desktop o dock cobre ações dos cartões.

## Elevation & Depth
`.bento-card`: borda de 1,5px e sombra `0 4px 16px -2px rgba(14,26,89,.08)`; no escuro, `0 8px 24px -4px rgba(2,4,18,.65)`.

## Shapes
Cartões de 24px, botões de 12 a 16px, chips e dock em pílula. Cartão de aula com faixa lateral colorida.

## Components
- **Dock** (`BottomDock`): pílula ativa animada; é o único uso da biblioteca `motion`.
- **Cartão de aula** (`TabHoje`): até 6 ações visíveis.
- **Cartão de matéria** (`TabMaterias`): status, saldo, barra de consumo.
- **Cúmplice** (`CumpliceIcon`): SVG estático por humor.

Na aba Hoje, em 390px, 27 de 42 controles têm menos de 44px.

## Do's and Don'ts
### Do:
- **Do** mostrar horas e equivalente em aulas juntos.
- **Do** acompanhar cor de risco com texto ou ícone.
### Don't:
- **Don't** usar `#EC1580` em texto pequeno.
- **Don't** criar novos hexadecimais soltos.
