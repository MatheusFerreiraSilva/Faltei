# 3. Design e navegação (PROPOSTO)

Parte do [plano flagship](protocolos/README.md). Base: `referencias/README.md`. Movimento em detalhe: `MOTION.md`. O estado atual continua descrito em `DESIGN.md`.

## Ideia central
**Um banco de horas com um cúmplice dentro.** O app abre no saldo, como um app de banco, e o rosto do Cúmplice diz em um instante se a semana está folgada ou perigosa.

## Direções consideradas
| Direção | Como seria | Risco |
|---|---|---|
| A. Banco de horas | Saldo grande em marinho, folha clara com as aulas | Correta, mas fria sozinha |
| B. Cúmplice em cena | Rosto ocupa a tela, a cor muda com o risco | Cansa no uso diário e empurra o número |
| C. Agenda editorial | Data gigante, dias em blocos de cor | Vira agenda comum e perde o orçamento |

**Recomendada:** A como estrutura de todas as telas, B só nos momentos especiais, C apenas no Calendário.

## Hierarquia
Cada aba responde a uma pergunta, e nada aparece em duas abas.

| Aba | Pergunta | Detalhe |
|---|---|---|
| Hoje | O que tenho agora e quanto posso gastar? | `protocolos/04-hoje.md` |
| Calendário | Quando? | `protocolos/06-calendario.md` |
| Matérias | Quanto sobra em cada uma? | `protocolos/05-materias-e-regras.md` |
| Simulador | Posso faltar? | `protocolos/07-simulador.md` |
| Grade | Como é a minha semana? | `protocolos/08-grade.md` |

**Muda de lugar:** a semana desenhada sai do Calendário e vira a Grade; tema, conta, lembretes, backup e administração vão para Ajustes; o topo fica só com marca, mascote e Ajustes.

**Botões:** um principal por tela, preenchido em marinho no claro e em azul no escuro. O secundário é contornado. Excluir é texto, com desfazer. Magenta marca o que pede atenção, e não todo botão.

**Leitura em três níveis:** o número (56 a 72 px), a tradução em aulas (16 a 20 px) e o apoio (14 px). O que não couber nesses níveis fica no detalhe.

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
O rosto que mostra o risco, em cinco humores que se transformam um no outro. Pisca, olha para o que foi tocado e reage ao registro.

## Mascote
Bot azul com barbatana, criado para o faltei. e escolhido pelo dono em 25/12/2026. Visual, humores e regras: `MASCOTE.md`. **Proposta:** ele passa a ser o próprio Cúmplice, em vez de o app ter dois personagens.

| Momento | O que ele faz |
|---|---|
| Abertura | Apresenta o app: o saldo é a água onde ele nada |
| Grade montada | Passa nadando e as matérias se encaixam no rastro |
| Zona crítica | A água fica rasa e ele se assusta junto, com o aviso escrito ao lado |
| Carregando e tela vazia | Barbatana cruzando a linha d'água |
| Encerrar semestre | Leva a grade antiga para o fundo e a nova emerge |
| Wrapped | Apresenta os capítulos |

No registro diário de falta ele só reage no topo da tela, sem atrasar a ação.

## Cenas
Gatilhos, duração e frequência: `protocolos/13-cenas.md`. Abertura: `ABERTURA.md`.

## Técnica
- JavaScript, com a biblioteca `motion`, que já está no projeto, mais CSS e SVG. Nada de vídeo: pesa, não acompanha o tema e não usa os dados do aluno.
- **Remotion não entra no app:** ele gera vídeos prontos (MP4), e as cenas daqui respondem ao toque e aos dados do aluno. Serve para divulgação: vídeo de lançamento, Reels e Stories.
- Cenas em arquivos separados, baixados só quando necessários; aumento máximo de 60 KB comprimidos na abertura, som incluído.
- Animar posição, escala e opacidade. Desfoque animado só em áreas pequenas, como o número.
- Meta de 60 quadros por segundo em Android intermediário. O modo de economia do aparelho pode limitar a 30.
- Com "reduzir movimento", as cenas viram telas paradas com o mesmo conteúdo.

## Dispositivos
Navegação e composição por tamanho: `protocolos/12-aparelhos.md`. Toda etapa já sai pronta em celular, tablet e computador, em claro e escuro.

## Etapas
| # | Entrega | Aprovação do dono |
|---|---|---|
| 0B | Protótipo do uso diário, fora do app: Hoje, registrar falta, menu e mascote | visual e ritmo |
| 1 | Fundação: cores, tipografia, vidro, menu, mascote e navegação por tamanho | prints |
| 2 | Hoje | prints e vídeo |
| 3 | Matérias e regras | prints e vídeo |
| 4 | Grade, Calendário e Simulador | prints e vídeo |

Depois vêm login, lembretes, cenas e abertura, na ordem de `protocolos/README.md`. Cada etapa é um PR separado, e o app continua utilizável entre elas.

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
