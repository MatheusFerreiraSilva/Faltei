# Protótipo da Fase B (APROVADO em 25/12/2026)

> Já construído no app. Este arquivo explica o porquê das escolhas; o que vale hoje está em `DESIGN.md`.

Etapa 0B de `PROTOCOLO-DESIGN.md`. Fica em `prototipo/`, na pasta local, fora do repositório. Abrir `prototipo/index.html`; `?semcena` pula a apresentação. HTML, CSS e JavaScript puros, com dados fictícios. **As contas dele são simplificadas: no app vale o cálculo já testado.**

## O que mostra
As cinco abas, a página da matéria com a regra editável, Ajustes, o resumo da semana e duas cenas. Em Ajustes há três dias para testar: comum, quase no limite e feriado.

## Decisões de desenho 
| Ponto | No protótipo | Por quê |
|---|---|---|
| Topo da Hoje | Cor do humor, e não marinho como no protocolo 4 | O mascote é azul e some no marinho |
| Saldo | O nível da água acompanha o saldo e o mascote boia nela | Mesma linguagem da demo aprovada |
| Animações | "Completas" ou "Desligadas" em Ajustes; quem usa "reduzir movimento" no aparelho começa com elas desligadas | Pedido do dono |
| Mapa de cor | Fundos, azuis e rosa em cerca de 61/31/6 na Hoje, contando a cor do humor como fundo | Regra 60/30/10 |

## Cartão e resumo da semana (pedidos pelo dono)
- **Cartão na Hoje:** a matéria mais perto do limite, fora a que já está no topo, e as faltas da semana. Substitui a lista "Perto do limite".
- **Resumo em três partes:** faltas da semana, as três matérias com menos saldo, e provas e feriados da semana seguinte. Abre só quando o aluno toca.
- **Sincronização:** os dois são calculados dos registros na hora, sem dado próprio guardado. Mudou a falta, muda tudo; no app, isso segue a conta entre aparelhos sem gravação extra.
- **Widget na tela inicial do celular não existe para PWA** em iPhone e Android. O cartão fica dentro do app.
- Nunca comemora falta. Sem ranking nem comparação com colegas.

## Cenas
- **Apresentação:** a demo de 10 segundos, na primeira abertura, com som opcional e "Pular". A versão longa com narração (`ABERTURA.md`) continua para a Fase D.
- **Matéria vira crítica:** 2,6 s, uma vez por matéria, depois de a falta já estar gravada. Qualquer toque pula.

## Medido em 25/12/2026, no computador do dono
- 390 e 360 px, tablet de 820 px e computador de 1440 px: sem rolagem lateral e sem erro nas telas testadas, em claro ou escuro.
- Menor contraste de texto encontrado: 5,1:1. Nenhum controle abaixo de 44 px.
- 60 quadros por segundo parado, 59 ao registrar falta e ao trocar de aba com o processador limitado a um quarto.
- Com animações desligadas, nenhuma animação roda ao registrar.
- **Falta:** celular de verdade, som ouvido por uma pessoa e leitor de tela.

## Fora do protótipo
Aula em dois turnos, editar horário na grade, exportar agenda, login e instalação.

## O que ensinou
- O corpo do mascote precisa ser imagem em camada própria, movida por CSS; dentro do SVG, o navegador redesenha tudo a cada quadro.
- Trocar de cor com um círculo que nasce no mascote liga o humor ao fundo sem piscar a tela.
- No computador do dono (2 núcleos), testar no máximo duas páginas ao mesmo tempo; mais que isso dá falha falsa.
