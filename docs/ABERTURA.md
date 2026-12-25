# 14. Abertura do app: "O mergulho" (plano APROVADO em 25/12/2026)

Filme narrado de 86 segundos que apresenta o Faltei, em três versões: celular, tablet e desktop. Vai substituir a apresentação de 10 segundos na etapa D5. O dono aprovou o plano, liberou mais tempo e melhorias no texto.

**Situação:** D1 construída (cenas e voz), aguardando o dono. Efeitos e música entram na D2.

## Ideia
**O saldo de faltas é a água onde o mascote nada.** O filme é um mergulho só, sem corte: ele entra na água, passa por cada função e volta à superfície dentro do app. A narradora conduz; o mascote reage e não fala.

**Ideia central:** "quanto ainda posso faltar?", respondido antes do segundo 20. O resto mostra onde o app ajuda.

## Roteiro
Exemplo fictício: 64h, limite de 25% (16h), aulas de 2h. A regra real de cada matéria aparece no app.

| # | Início | Narração | Imagem | Som |
|---|---|---|---|---|
| 1 | 0 s | "Faltar faz parte. Reprovar por falta, não." | Mar ao amanhecer; a ponta magenta corta a água. Na segunda frase, ele salta e cobre a câmera | Água de um lado ao outro; salto; meio segundo de silêncio |
| 2 | 7,6 s | "Este é o Faltei. Ele transforma o limite de cada matéria em saldo." | Os olhos tomam a tela, abrem e sorriem. A câmera recua; "limite" cai na água e volta "saldo" | Duas bolhas; entra a música |
| 3 | 14,6 s | "Sessenta e quatro horas de aula? Você pode faltar dezesseis. A conta já vem pronta." | O 64h se parte em quatro; uma parte cai e enche a água até 16h | Tiques subindo; nota cheia no 16h |
| 4 | 22,4 s | "Faltou? Um toque, e o saldo desce. Errou? Outro toque, e ele volta. Esqueceu a semana passada? Ainda dá para acertar." | Toque em "Faltei": 14h. "Desfazer": 16h. A faixa de dias volta uma semana | Clique; gole descendo; gole ao contrário |
| 5 | 34 s | "E quando uma matéria aperta, você fica sabendo antes." | A água baixa: amarelo, rosa. Tudo para. Olhos arregalados: "Só mais 1 aula" | Pulsos graves; silêncio; uma nota |
| 6 | 40,6 s | "Quer emendar o feriado? Simule, e veja se pode." | Quinta é feriado; toque na sexta, 16h vira 14h; ele salta sobre os dias; "Pode" | Música volta; nota clara |
| 7 | 47,4 s | "O professor conta de outro jeito? Mude a regra, e tudo se refaz." | "25% de 64h" vira "3 vezes"; o saldo rola para 3 aulas | Encaixe macio |
| 8 | 54 s | "Suas provas vão para a agenda do celular, com lembrete." | As provas sobem da água como bolhas e pousam em uma tela bloqueada genérica | Uma bolha por prova; lembrete discreto |
| 9 | 60 s | "E o semestre que vem? Monte a grade antes da inscrição. Se o horário bate, ou falta um pré-requisito, você vê na hora." | Matérias caem na semana; duas batem e tremem; uma mostra o cadeado; trocando, tudo encaixa | Queda, batida, encaixe; acorde quando cabe |
| 10 | 70,6 s | "Funciona até sem internet. E nenhum colega vê as suas faltas." | O sinal some e o app segue; uma bolha fecha em volta dele | Música abafa e reabre |
| 11 | 77,4 s | "Seu semestre cabe aqui. Escolha o seu período, e mergulhe." | A água baixa, a marca se forma, o ponto magenta quica. Os períodos sobem como bolhas | Assinatura de duas notas |

Depois, o aluno entra, escolhe o período, e as matérias dele caem na semana real. Quem já tem matérias só volta ao app.

**Cuidados do texto:** não incentiva faltar, não promete aprovação, não fala em nome da UNIRIO, e a narradora não se apresenta como médica. "Nenhum colega vê" é o que o app garante; "ninguém vê" seria exagero, porque o banco tem um responsável técnico.

## Três versões, com direção própria
| | Celular (em pé) | Tablet (4:3 e em pé) | Desktop (deitado) |
|---|---|---|---|
| Movimento principal | vertical: descer e subir | diagonal | horizontal: atravessar a tela |
| Mascote | embaixo, perto do dedo | um terço da tela | grande, à esquerda, com sombra na água |
| Interface | uma peça por vez | uma peça grande e uma de apoio | duas ou três peças juntas, como o app real no computador |
| Cena 9 | três dias da semana | semana inteira | semana inteira e lista de matérias |
| Legenda | acima da área do polegar | embaixo, centralizada | embaixo, em uma linha |

Mesma voz, mesmos marcos, mesma história. Girar ou redimensionar reorganiza sem recomeçar.

## Voz
- **Direção (preferência do dono):** mulher adulta, com jeito de médica experiente explicando algo simples. Calma, segura, próxima, sorriso discreto, carioca leve. Sem tom de propaganda.
- **Escolhida pelo dono, ouvindo:** **Sulafat** ("achei bom por enquanto"). Recusadas: Gacrux, Tova e Zali.
- **Onde:** Google AI Studio, pelo Brave do dono, com a conta dele. Modelo Gemini 3.8 Flash TTS, no nível sem custo. As vozes brasileiras nativas da biblioteca pedem chave paga, que o dono não quer.
- **Sotaque:** só o dono pode julgar. Se incomodar na D2, regravar as frases ruins.
- **Arquivos:** gravações originais em `assets/narracao/` (pasta local). `scripts/abertura-voz.mjs` corta por frase, encaixa nos marcos e iguala o volume.
- **Estilo curto,** porque instrução longa faz a voz variar: "calm, warm, unhurried, subtle smile".
- Texto inteiro em uma tomada, duas tentativas, cortado por frase: a voz fica igual do começo ao fim.
- O Google pode usar texto e áudio do nível gratuito para melhorar produtos. O roteiro não tem dado pessoal. Os [termos](https://aistudio.google.com/docs/terms) não tratam direto de áudio publicado em app e vetam a menores apps que usem a API. O Faltei leva só o áudio pronto e não chama a API; confirmar na revisão jurídica.

## Som
- **Música:** cama eletrônica submarina, perto de 90 batidas por minuto, feita em JavaScript. Baixa sozinha quando a voz entra.
- **Efeitos:** uma família de sons de água e vidro macio, em camadas (ataque, corpo e eco), com posição esquerda e direita. Cada som marca algo que mudou na tela.
- **Se a água sintetizada soar artificial,** usar gravações de domínio público (CC0), com origem registrada. O dono aprova antes de baixar.
- Conferir em alto-falante de celular, fone e computador.

## Controles
- Tela inicial com dois botões: "Assistir com som" e "Sem som". O navegador exige o toque para liberar áudio.
- Sempre à vista: legenda, "Pular", pausar e linha de progresso com as 11 partes. No computador, espaço pausa e Esc pula.
- Aparece no primeiro uso e em Ajustes → "Rever apresentação".
- Quem desligou as animações vê 11 quadros parados, com o mesmo texto e voz opcional.
- Sem internet, ou se a voz demorar mais de 3 s, toca com legenda e efeitos.

## Técnica
- Canvas 2D e JavaScript puro, sem vídeo nem biblioteca, como na demo aprovada.
- Cada quadro é função do tempo: dá para pausar, fotografar e testar qualquer instante.
- Uma lista de marcos comanda voz, legenda, efeito e imagem. O relógio do áudio conduz.
- **Peso:** até 80 KB de cena, 70 KB de mascote (já existe) e cerca de 600 KB de voz. Nada entra na primeira tela nem na instalação do app.
- Pausa ao sair do app.

### Arquivos (`public/abertura/`)
| Arquivo | Papel |
|---|---|
| `marcos.js` | Início das cenas, frases, legendas e duração |
| `cena.js` | Desenha qualquer instante, em qualquer formato: `pinta(ctx, w, h, t)` |
| `tocar.js`, `index.html` | Relógio, voz, legenda, botões; `?t=38` mostra um quadro fixo |
| `voz.mp3` | Narração montada |

`node scripts/abertura-arquivo.mjs ../prototipo/abertura.html` gera um arquivo único para assistir fora do app.

### Regras aprendidas na D1
- Quadro bonito não garante passagem boa: fotografar também os meios segundos entre cenas.
- Os olhos ficam parados até o corpo encolher ao tamanho deles; sem isso, crescem de repente.
- Formato vem da proporção da tela: até 0,62 celular; até 1,42 tablet; acima, desktop.
- O mascote não cobre número nem botão, e nada útil fica atrás dele por mais de um instante.

- Voz que não carrega nunca falha calada: o filme segue com legenda e mostra um aviso. Pré-visualizações bloqueiam `fetch`; o arquivo único lê a voz sem ele.

### Falta para a D5
Tirar `public/abertura/` da instalação do app (o `vite.config.ts` inclui js, html, webp e woff2) e trocar a apresentação de 10 segundos.

## Cenas dentro do app
As curtas, já aprovadas, estão em `protocolos/13-cenas.md` e entram nesta fase com a mesma água e os mesmos sons.

## Etapas
| Etapa | Entrega | O dono aprova |
|---|---|---|
| D1 (feita, a aprovar) | 11 quadros nas três versões, com a voz | imagem, texto e voz |
| D2 | Filme completo de celular, fora do app | ritmo e som |
| D3 | Versões de tablet e desktop | composição |
| D4 | Cenas curtas dentro do app | prints e vídeo curto |
| D5 | Tudo no app, testes, documentação e `main` | aparelho real |

## Ferramentas e skills
| Para | Usar |
|---|---|
| Direção de movimento e ambição | impeccable: `animate`, `overdrive` |
| Primeira experiência e texto | impeccable: `onboard`, `clarify` |
| Três formatos | impeccable: `adapt` |
| Revisão do movimento, por um olhar novo | impeccable: revisor de movimento, uma vez no fim da D3 |
| Velocidade e acessibilidade | `react-performance`, `accessibility` |
| Conferência | `webapp-testing`, `verification-before-completion` |

## Pronto quando
- Quem nunca viu o app explica, depois do filme, o que é o saldo e como registrar uma falta.
- Voz, efeito e imagem com até 40 ms de diferença.
- 60 quadros por segundo no computador do dono com processador limitado, e sem travar em um Android intermediário real.
- Nada cortado em 320, 390, 820, 1280 e 1920 px, em pé e deitado.
- Testes: pular, pausar, rever, sem som, sem internet e animações desligadas.
- Conferido pelo dono em iPhone e Android, inclusive no modo silencioso.
