# Movimento (PROPOSTA — não aprovada)

Tese: **o app respira como o orçamento.** Folga é fluida e ampla; risco é contido e preciso. O Cúmplice é o ator principal.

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
1. **Abertura:** o Cúmplice abre os olhos e o ponto magenta vira a interface. Completa só na primeira vez; depois, versão de até 400 ms.
2. **Grade montada:** as matérias importadas voam para seus horários na semana.
3. **Falta registrada:** as horas saem do saldo, a barra recua, o Cúmplice reage. Até 500 ms e sem bloquear a tela.
4. **Zona crítica:** o fundo desfoca e o foco fecha no saldo. Uma vez por matéria e por mudança de status.
5. **Encerrar semestre:** os cartões se arquivam em um só e a grade nova surge.
6. **Wrapped:** sequência em capítulos, no formato de stories.

## Famílias de microinteração
Navegação · abas · cartão que vira gaveta · números que rolam · barras · chips · formulários · calendário (mês, semana, dia) · simulador · listas · arrastar para fechar · carregamento · vazio · erro · offline · desfazer · avisos da turma · tema · Cúmplice (piscar, olhar, 5 humores e transições). Cada família tem entrada, saída, pressão, foco e sucesso/erro, o que resulta em mais de cem animações a partir de poucas regras.

## Limites
- Animação não atrasa o registro de falta.
- `transform` e `opacity` por padrão; desfoque só em áreas pequenas e curtas.
- 60 quadros por segundo em Android intermediário; se não segurar, simplifica.
- `prefers-reduced-motion`: sem deslocamento, só opacidade e cor.
- Nada em laço fora da tela.
