# 14. Abertura do app: filme, voz e som (PROPOSTO)

A demo de 10 segundos (`MOTION.md`) foi aprovada como estilo pelo dono em 25/12/2026. Esta é a versão completa: cerca de 56 s, menos corrida, com narração. **É a última a ser construída,** porque mostra telas que ainda vão mudar.

## Ideia
**O saldo de faltas é a água onde o mascote nada.** O aluno entende a regra olhando. A narradora conduz; o mascote reage, mas não fala, porque não tem boca.

## Três formatos (aprovado pelo dono em 25/12/2026)
O mesmo roteiro e a mesma narração, com três enquadramentos: **celular** (em pé), **tablet** (perto de 4:3) e **desktop** (deitado, tela cheia). Não é a versão de celular esticada: em cada um, o mascote, o número e os textos têm posição própria. A demo de 10 segundos não ganha versões; continua como está até esta cena existir.

## Quando aparece
Primeiro uso, e depois em Ajustes → "Rever apresentação". "Pular" sempre visível, levando direto à escolha do período. Começa com dois botões: **"Assistir com som"** e "Sem som"; o toque é exigido pelo navegador para liberar o áudio.

## Roteiro
Exemplo fictício: 64h, limite de 25% (16h), aulas de 2h.

| # | Tempo | Narração | Imagem | Som |
|---|---|---|---|---|
| 1 | 0–6 s | "Faltar faz parte. Reprovar por falta, não." | Mar calmo ao amanhecer. A ponta magenta cruza a tela. Na segunda frase, a água estremece e ele salta em direção à câmera | Água passando da direita para a esquerda; salto; meio segundo de silêncio |
| 2 | 6–13 s | "Este é o faltei. Ele transforma o limite de cada matéria em saldo." | Os olhos ocupam a tela, abrem e olham o aluno. A câmera se afasta, e a água onde ele flutua vira o topo do app | Duas bolhas nos olhos; entra a música |
| 3 | 13–20 s | "Uma matéria de sessenta e quatro horas deixa você faltar dezesseis." | O 64h se divide em quatro partes; uma cai na água e enche até 16h | Tiques subindo de tom; nota cheia no 16h |
| 4 | 20–28 s | "Faltou? Um toque, e o saldo desce. Errou? Outro toque, e ele volta." | Um dedo toca em "Faltei": 14h. Toca em "Desfazer": 16h. O mascote desce e sobe com a água | Clique; gole descendo; o mesmo gole ao contrário |
| 5 | 28–36 s | "Quando estiver chegando perto, você fica sabendo antes." | As semanas passam e a água baixa: 6h, amarelo; 2h, rosa. Tudo para. Ele arregala os olhos | Pulsos graves; música some; silêncio; uma nota |
| 6 | 36–43 s | "Quer emendar a sexta? Simule e veja quanto sobra." | O calendário emerge, a sexta se acende, os saldos mudam e aparece "Pode" | Música volta; clique; nota clara |
| 7 | 43–50 s | "O professor conta de outro jeito? Mude a regra, e a conta se refaz." | A frase "25% de 64h" vira "20% de 64h"; o saldo rola para 12,8h; as matérias se encaixam na semana | Troca de engrenagem macia; uma nota por matéria |
| 8 | 50–56 s | "Escolha o seu período. O resto já está pronto." | Os períodos sobem como bolhas; a marca se forma e o ponto magenta quica | Assinatura de duas notas |

Depois, o aluno toca no período. As matérias dele caem na semana real, e o último quadro **já é o app**.

A narração tem 84 palavras. Sobra respiro entre as frases: imagem e som nunca disputam com a voz.

## Voz
- **Direção:** mulher adulta, médica experiente explicando algo simples a um aluno. Calma, segura, próxima, com um sorriso discreto. Sem tom de propaganda.
- **Ferramenta:** Google AI Studio, modelo **Gemini 3.8 Flash TTS**, que tem [camada gratuita](https://ai.google.dev/gemini-api/docs/pricing) e [fala português](https://ai.google.dev/gemini-api/docs/speech-generation). O Google Flow não é necessário.
- **Vozes para testar:** Gacrux (madura), Sulafat (calorosa), Kore (firme). O dono escolhe ouvindo as três na mesma frase.
- Na camada gratuita, o Google pode usar o texto e o áudio para melhorar seus produtos. O roteiro não tem dado pessoal. Antes de publicar, conferir os [termos](https://ai.google.dev/gemini-api/terms) na data.
- A narradora nunca se apresenta como médica nem fala em nome da UNIRIO.

**Instrução para colar no AI Studio:**
```text
Leia em português do Brasil, sotaque carioca leve. Voz de mulher adulta, médica
experiente e acolhedora, explicando algo simples a um estudante. Ritmo calmo,
dicção clara, sorriso discreto. Sem tom de propaganda. Pausa curta entre frases.
"faltei" é o nome do app: diga como a palavra comum.
```
Gerar **uma frase por arquivo**, com três tentativas de cada. Assim cada fala entra no marco certo e uma frase pode ser trocada sem refazer as outras.

## Música
Cama eletrônica macia, submarina, cerca de 90 batidas por minuto, sem melodia que dispute com a voz. Fica bem abaixo da narração e baixa mais quando ela fala.
1. **Recomendado:** gerada em JavaScript, como na demo. Sem custo, sem arquivo e com sincronia exata.
2. Alternativa: Lyria, do Google, US$ 0,10 por música e sem camada gratuita. Só se a primeira parecer pobre no protótipo.

## Efeitos
Clique, bolha, gole, passagem, encaixe, alerta e assinatura. Mesma família de som, poucos e com função: cada um marca algo que mudou na tela. Se tirar o som e nada se perder, o efeito sai.

## Técnica
- Uma lista única de marcos comanda imagem, voz e efeitos. O relógio do áudio conduz; sem som, usa o da tela.
- Canvas 2D, como na demo. Sem vídeo, biblioteca 3D ou Remotion.
- **Peso:** voz de 56 s em MP3 mono, cerca de 450 KB. A cena, até 60 KB, e o mascote, 70 KB. A voz baixa enquanto a tela inicial aparece; se demorar mais de 3 s, começa sem ela, com legenda.
- **Legenda sempre visível,** com ou sem som.
- Pausa ao sair do app. "Pular" corta todos os sons.
- Com "reduzir movimento": oito quadros parados, mesmo texto, voz opcional.
- No computador e no tablet, a cena ocupa a tela toda, com composição própria; não é o celular no centro.

## Etapas
| Etapa | Entrega | Aprovação |
|---|---|---|
| 1 | Oito quadros parados com legenda | roteiro e imagem |
| 2 | Três vozes na mesma frase | voz |
| 3 | Filme completo, fora do app | ritmo e som |
| 4 | Dentro do app, com o período real | prints e aparelho real |

## Pronto quando
- Uma pessoa que nunca viu o app explica, depois do filme, o que é o saldo e como registrar uma falta.
- Voz, efeito e imagem com até 40 ms de diferença.
- 60 quadros por segundo em Android intermediário real.
- Conferida em iPhone e Android, com som, sem som e no modo silencioso.
