# Movimento

> No app desde a Fase B: menu com pílula líquida, água por mola, gotas, números que rolam, cartão que vira página, tema em círculo e entrada em sequência (`src/visual/movimento.ts`). "Desligadas" em Ajustes para tudo. Quem tem animações desligadas no aparelho começa sem elas e o app pergunta uma vez. O restante abaixo continua proposta.

Telas, cores e etapas: `PROTOCOLO-DESIGN.md`. Roteiro e som da abertura: `ABERTURA.md`.

Tese: **o app respira como o orçamento.** Folga é fluida e ampla; risco é contido e preciso. O mascote é o ator, no dia a dia e nas cenas.

## Tokens
| Nome | Valor | Uso |
|---|---|---|
| toque | 120 ms | pressão, seleção |
| estado | 220 ms | troca de estado, chip, número |
| painel | 360 ms | gaveta, aba, expansão |
| cena | 600 a 900 ms por plano | momentos cinematográficos |
| entrada | `cubic-bezier(.16,1,.3,1)` | chegar |
| saída | `cubic-bezier(.7,0,.84,0)` | sair, ~30% mais rápido |
| contínuo | `cubic-bezier(.65,0,.35,1)` | mover na tela |

## Cenas (puláveis com um toque)
1. **Abertura:** apresentação interativa em 6 planos, com som opcional, só no primeiro uso. Nas demais vezes, o mascote abre os olhos em até 400 ms, sem segurar a tela.
2. **Próxima grade (feito):** a matéria cai no horário e assenta; ao bater, os blocos tremem; quando tudo cabe, a água salta. **Grade montada:** as matérias importadas voam para seus horários na semana.
3. **Falta registrada:** as horas saem do saldo, a barra recua, o mascote reage. Até 500 ms e sem bloquear a tela.
4. **Zona crítica:** o fundo desfoca e o foco fecha no saldo. Uma vez por matéria e por mudança de status.
5. **Encerrar semestre:** os cartões se arquivam em um só e a grade nova surge.
6. **Wrapped:** sequência em capítulos, no formato de stories.

## Famílias de microinteração
Navegação · abas · cartão que vira gaveta · números que rolam · barras · chips · formulários · calendário (mês, semana, dia) · simulador · listas · arrastar para fechar · carregamento · vazio · erro · offline · desfazer · avisos da turma · tema · mascote (piscar, olhar, 5 humores e transições). Cada família tem entrada, saída, pressão, foco e sucesso/erro, o que resulta em mais de cem animações a partir de poucas regras.

## Movimentos vindos das referências
- **Dock:** o indicador se achata, desliza e volta à forma na nova aba.
- **Saldo:** só os algarismos que mudam rolam, com desfoque leve.
- **Cartão vira página:** o cartão tocado cresce até ocupar a tela; voltar faz o caminho inverso.
- **Pilha do dia:** cartões empilhados se afastam ao abrir um deles.
- **mascote em tela cheia:** cresce, cobre a tela e vira o cabeçalho. Só em cenas.

## Mascote em JavaScript
Testado em `assets/mascote/estudo.html` (pasta local). O corpo é imagem; tudo que expressa algo é código.

| Movimento | Como é feito | Valores |
|---|---|---|
| Humor | Cada olho é um traço SVG grosso com 3 pontos e espessura. Pílula, arco, risco e círculo são o mesmo traço, então um vira o outro | Mola: rigidez 260, amortecimento 24 |
| Piscar | O traço achata até virar linha e volta | 200 ms, a cada 2 a 5,5 s |
| Olhar | Os olhos seguem o dedo ou o cursor; o corpo inclina junto | Até 74 × 48 px da imagem; 3° |
| Respirar | Escala oposta na largura e na altura, com leve subida | 1,2%; ciclo de 3,3 s |
| Toque e troca de humor | Pulo com esticada e retorno | Mola: rigidez 190, amortecimento 11 |
| Crítico | Os olhos tremem; o corpo não | 5 px da imagem |
| Nadar de lado | A imagem é desenhada em fatias num canvas; a onda cresce da cabeça para a cauda | Amplitude 7,5% da largura, na ponta da cauda |

- As molas andam em passos fixos de 1/240 s, para o movimento ser igual em telas de 60 e 120 Hz.
- Com "reduzir movimento", o humor troca sem mola, pulo, tremor ou nado.
- Medido no computador do dono: 0,6 ms por quadro em geral, 1,9 ms nos piores 5%, com 53 quadros por segundo em uma amostra curta. Falta medir em celular.
- No app, parar o laço quando o mascote sair da tela.

## Demo de 10 segundos
`assets/mascote/demo-10s.html` (pasta local, 134 KB com imagens e letra). Prova de linguagem pedida pelo dono em 25/12/2026; não é a abertura final. **Estilo aprovado pelo dono em 25/12/2026.**

| Tempo | Cena | Referência |
|---|---|---|
| 0–2,2 s | Barbatana corta a água, ele salta, vira de frente e cobre a tela | `v5`: personagem que cobre a tela; `05`: luz granulada |
| 2,2–3 s | Olhos gigantes abrem, olham e sorriem | `v3`: rosto que muda |
| 3–7 s | O saldo rola até 16h; faltas caem, a água baixa, o fundo muda até o crítico | `v1`: número que rola; `v4`: etiquetas que caem |
| 7–8,5 s | A onda traz a semana e as matérias se encaixam | `v4` e `03`: folha e hachura |
| 8,5–10,2 s | A grade cai, ele pula e a marca se forma; o ponto magenta quica | Marca |

O que ela ensinou, e vale para as próximas cenas:
- **A cena é uma função do tempo.** Dado um instante, o quadro é sempre o mesmo: dá para pausar, fotografar e conferir.
- **Uma lista de marcos serve à imagem e ao som.** A falta que cai e o som da água leem o mesmo número.
- **Trocar de humor dentro de uma piscada** esconde a deformação dos olhos.
- **Ao fechar, o olho vira linha,** mantendo a largura; se encolher por igual, vira um pontinho.
- **Virar de lado para frente** pede troca suave entre as duas imagens; estreitar demais o deixa fino como papel.
- **Silêncio antes do aviso** pesa mais que qualquer som.
- Tudo em um canvas 2D, sem biblioteca. Medido no computador do dono, com tela de celular simulada: 60 quadros por segundo, inclusive com o processador limitado a um quarto (3,3 ms nos piores 5%). Falta celular real.

## Limites
- Animação não atrasa o registro de falta.
- `transform` e `opacity` por padrão; desfoque só em áreas pequenas e curtas.
- 60 quadros por segundo em Android intermediário; se não segurar, simplifica.
- `prefers-reduced-motion`: sem deslocamento, só opacidade e cor.
- Nada em laço fora da tela.
