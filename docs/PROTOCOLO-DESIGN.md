# F1 — Protocolo de design (PROPOSTA, não aprovada)

Base: `referencias/README.md`. Movimento em detalhe: `MOTION.md`. O estado atual continua descrito em `DESIGN.md`.

## Ideia central
**Um banco de horas com um cúmplice dentro.** O app abre no saldo, como um app de banco, e o rosto do Cúmplice diz em um instante se a semana está folgada ou perigosa.

## Direções consideradas
| Direção | Como seria | Risco |
|---|---|---|
| A. Banco de horas | Saldo grande em marinho, folha clara com as aulas | Correta, mas fria sozinha |
| B. Cúmplice em cena | Rosto ocupa a tela, a cor muda com o risco | Cansa no uso diário e empurra o número |
| C. Agenda editorial | Data gigante, dias em blocos de cor | Vira agenda comum e perde o orçamento |

**Recomendada:** A como estrutura de todas as telas, B só nos momentos especiais, C apenas no Calendário.

## Telas
- **Hoje:** saldo da matéria mais próxima do limite e o Cúmplice no alto; folha com as aulas do dia em cartões empilhados. O cartão da próxima aula vem aberto, com uma ação principal: "Faltei". Parcial, programar e sem aula ficam em "Outras opções".
- **Matérias:** lista por urgência; o cartão tocado se expande e vira a página da matéria, com histórico e regra.
- **Calendário:** data como título; Dia, Semana e Mês trocam no mesmo lugar; o mês mostra quantas faltas e provas há em cada dia.
- **Simulador:** ao escolher os dias, o saldo rola e o rosto muda na hora.
- **Grade:** blocos encaixados na semana, com hachura no horário livre.

## Cor (60/30/10)
| Parte | Claro | Escuro |
|---|---|---|
| 60% neutros | `#E6E9F0` e branco | `#060B26` e `#0D1644` |
| 30% marinho | `#0E1A59`: topo, dock ativo, texto | `#142263` |
| 10% magenta | `#EC1580` em formas; `#C70F69` em texto e botão com texto branco | `#FF4DA6` |

**Cores de humor**, só atrás do Cúmplice e nas cenas, sempre com texto marinho: folga `#BFE3D0` (11,5:1), atenção `#FFD27A` (11,3:1), crítico `#FF8FC4` (7,6:1), programado `#B9C4FF` (9,5:1). O status também aparece escrito.

## Tipografia
Nunito continua. Saldo de 56 a 72px; título 28; corpo 16; apoio 14; mínimo 12. Números com largura fixa, para não pular ao rolar. Fontes servidas pelo próprio app, para abrir igual sem internet.

## Vidro (Liquid Glass adaptado à web)
- Só no que flutua: dock, barra do topo, gavetas e botões soltos. É a mesma regra da Apple: vidro na navegação, nunca no conteúdo.
- Feito com desfoque, transparência, brilho na borda e sombra, o que funciona em iPhone e Android.
- A distorção de lente do iOS não funciona no Safari; não será usada, para o app ser igual em todos.
- No máximo duas superfícies de vidro visíveis. Com "reduzir transparência" ou sem suporte, vira cor sólida.

## Cúmplice
Um único desenho com olhos, sobrancelha e boca que se transformam entre os 5 humores existentes. Pisca de vez em quando, olha para o que foi tocado e reage ao registro. O rosto atual e o magenta são mantidos.

## Tubarão da Medicina UNIRIO
Pedido do dono em 25/12/2026. Mascote da atlética do curso (AAARD, Associação Atlética Acadêmica Reinaldo Dias).

**Sabido:** o mascote é um tubarão (portfólio de João Faraco, 2010, `cargocollective.com/jpfaraco/Medicina-UniRio`; os perfis da atlética usam "Shark").
**Falta ver:** desenho atual, cores, traço e acessórios. Nada será desenhado como sendo o mascote oficial antes disso.

**Papéis:** o Cúmplice é o rosto do dia a dia e mostra o risco; o tubarão é a estrela das cenas. Os dois não competem na mesma tela de uso comum.

| Momento | O que o tubarão faz |
|---|---|
| Abertura | A barbatana cruza a tela marinho, o tubarão emerge e o ponto magenta vira o Cúmplice |
| Grade montada | Passa nadando e as matérias se encaixam no rastro |
| Zona crítica | Só a barbatana circula o saldo, com o aviso escrito ao lado |
| Carregando e tela vazia | Barbatana cruzando a linha d'água |
| Encerrar semestre | Engole a grade antiga e a nova aparece |
| Wrapped | Apresenta os capítulos |

No registro diário de falta ele não aparece, para não atrasar nem cansar.

**Uso da marca:** o desenho pertence à atlética. Antes de publicar, obter autorização por escrito, ou criar um tubarão próprio do faltei., sem copiar o escudo.

## Cenas
| Cena | Quando | Duração | Etapa |
|---|---|---|---|
| Abertura | Primeiro uso; depois em "Rever apresentação" | até 25 s | 5 |
| Grade montada | Ao importar o período | até 2 s | 5 |
| Zona crítica | Matéria muda para crítico, uma vez por mudança | até 1,5 s | 5 |
| Encerrar semestre | Virada | até 3 s | com D1 |
| Wrapped | Fim do semestre | por toque | com E1 |

**Roteiro da abertura** (o aluno toca para avançar; "Pular" sempre visível):
1. Tela marinho. Um ponto magenta pisca, e o Cúmplice abre os olhos. *"Oi. Eu guardo suas faltas."*
2. O ponto vira um número: *"Você tem 25% para gastar em cada matéria."* A barra enche até o limite.
3. O aluno registra uma falta de mentira. O saldo rola e o rosto muda. Ele aprende fazendo.
4. O rosto fica crítico e o fundo muda: *"Eu aviso antes de dar ruim."*
5. O aluno escolhe o período; as matérias caem e se encaixam na semana. A última tela já é o app.

As horas do passo 3 são fictícias e não são gravadas.

## Técnica
- JavaScript, com a biblioteca `motion`, que já está no projeto, mais CSS e SVG. Nada de vídeo: pesa, não acompanha o tema e não usa os dados do aluno.
- **Remotion não entra no app:** ele gera vídeos prontos (MP4), e as cenas daqui respondem ao toque e aos dados do aluno. Serve para divulgação: vídeo de lançamento, Reels e Stories.
- Cenas em arquivos separados, baixados só quando necessários; aumento máximo de 40 KB comprimidos na abertura.
- Animar posição, escala e opacidade. Desfoque animado só em áreas pequenas, como o número.
- Meta de 60 quadros por segundo em Android intermediário. O modo de economia do aparelho pode limitar a 30.
- Com "reduzir movimento", as cenas viram telas paradas com o mesmo conteúdo.

## Dispositivos
| Tamanho | Navegação | Conteúdo |
|---|---|---|
| Celular | Dock de vidro | Uma coluna |
| Tablet | Dock ou barra lateral, conforme a orientação | Lista e detalhe lado a lado |
| Desktop | Barra lateral | Três áreas; atalhos de teclado |

Toda etapa já sai pronta nos três, em claro e escuro.

## Etapas
| # | Entrega | Aprovação do dono |
|---|---|---|
| 0 | Protótipo navegável, fora do app: Hoje, registrar falta, dock, Cúmplice e primeiros passos da abertura, com o tubarão | visual e ritmo |
| 1 | Fundação: cores, tipografia, vidro, dock, Cúmplice e navegação por tamanho de tela | prints |
| 2 | Hoje e registro de falta com desfazer | prints e vídeo |
| 3 | Matérias e página da matéria | prints e vídeo |
| 4 | Calendário, Simulador e Grade | prints e vídeo |
| 5 | Login, abertura e demais cenas | vídeo |

Cada etapa é um PR separado. O app continua utilizável entre elas.

## Não fazer
- Cena que atrase o registro de falta ou que se repita sem o aluno pedir.
- Vidro ou gradiente atrás de texto corrido.
- Troféu, sequência ou comemoração por faltar.
- Copiar ilustração, personagem ou tela das referências.

## Pronto quando
- O saldo é lido em até 3 segundos e a falta é registrada em um toque.
- Contraste AA, alvos de 44px e nada abaixo de 12px.
- 60 quadros por segundo medidos nas telas principais, com o processador limitado para simular um Android intermediário, e conferidos pelo dono em um aparelho real.
- Testes do cálculo continuam passando sem alteração.
