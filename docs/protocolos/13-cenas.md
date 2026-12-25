# 13. Movimento e cenas dentro do app (FEITO em 25/12/2026)

Curvas, tempos e técnica: `../MOTION.md`. Estilo aprovado pelo dono na demo de 10 segundos.

**Muda para o aluno:** o app se move como uma coisa só, e o mascote aparece quando há algo a dizer.

## Uma ideia em tudo: o saldo é água
O nível da água no topo é o saldo. Desce ao faltar, sobe ao desfazer, balança ao trocar de matéria.

## Movimento do dia a dia
| Momento | Movimento | Duração |
|---|---|---|
| Trocar de aba | A bolha do menu desliza; o conteúdo entra do lado certo | 260 ms |
| Abrir matéria | A linha cresce e vira a página | 380 ms |
| Registrar falta | Botão confirma, água e número descem | 600 ms, sem bloquear |
| Desfazer | O mesmo ao contrário | 400 ms |
| Gaveta | Segue o dedo e pode ser solta no meio | mola |

## Cenas com gatilho
| Gatilho | Cena | Duração | Frequência |
|---|---|---|---|
| Grade montada | Ele nada e as matérias se encaixam no rastro | 3 s | uma por semestre |
| Primeira falta | A água baixa e aparece "Errou? É só desfazer" | 2 s | uma vez |
| Matéria vira crítica | Silêncio, água rasa, olhos arregalados: "Só mais 1 aula" | 2 s | uma por matéria |
| Saldo chega a zero | A água acaba; ele fica parado: "Não dá mais para faltar" | 2 s | uma por matéria |
| Passou do limite | Sem piada: mensagem e próximo passo | sem cena | – |
| Simulador diz "Pode" para emenda | Ele salta de um dia ao outro | 1,5 s | uma por simulação |
| Dia sem aula | Ele boia, de olhos fechados | contínua, leve | ao abrir a Hoje |
| Última aula do semestre | Resumo e mergulho | 5 s | uma por semestre |
| Novo semestre | A água enche de novo | 3 s | uma por semestre |

## Regras
- **A ação vem primeiro:** a falta já está gravada quando a cena começa.
- No máximo uma cena por abertura do app; a mais importante vence.
- Qualquer toque pula. "Voltar" também.
- Ajustes → Cenas: todas, só avisos importantes, nenhuma.
- Sem som no dia a dia; som só na abertura e, se o aluno ligar, nas cenas.
- Nunca comemorar falta nem brincar com reprovação.
- "Reduzir movimento" troca a cena por um quadro parado com o mesmo texto.
- Tudo em JavaScript, cada cena em arquivo próprio, baixado depois da primeira tela.

## Como ficou
| Cena | Onde | Diferença do plano |
|---|---|---|
| Crítica, saldo zero, grade montada, semestre novo, fim do semestre | `components/cenas/CenaCurta.tsx` | – |
| Primeira falta | Aviso no pé da tela | Não cobre a tela: "Errou? É só desfazer" fica junto do botão. Só para quem nunca registrou nada |
| Emenda | `TabSimulador.tsx` | O mascote salta sobre os próprios dias |
| Dia sem aula | `HeroiHoje.tsx` | Já existia |

- Quem pode tocar e a ordem de importância: `utils/cenas.ts`, com teste. Uma por abertura; só uma mais importante passa na frente.
- "Desfazer" continua à mão durante a cena.
- Com animações desligadas, só os avisos (crítica e zero) viram quadro parado; as outras não dizem nada que a tela já não mostre.
- Som desligado de início; liga em Ajustes → Cenas curtas.

## Pronto quando
60 quadros por segundo em Android intermediário real, nenhuma cena atrasa um toque e o texto é entendido sem a animação.
