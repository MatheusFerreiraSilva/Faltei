# Plano flagship (APROVADO pelo dono em 25/12/2026)

Pedido em 25/12/2026. **Fases A e B feitas em 25/12/2026;** detalhes em `ROADMAP.md`. Cada fase é mostrada em prints antes do commit.

## A régua
**Um app que faz uma coisa só, melhor que qualquer outro: dizer quanto ainda dá para faltar.** O acabamento de app caro vem de número sempre certo, resposta imediata, uma decisão por tela e movimento que explica. Recurso que não ajuda a responder a essa pergunta fica de fora.

| Medida | Hoje | Meta |
|---|---|---|
| Altura da aba Hoje no celular (390 px) | 3,7 telas | saldo e próxima aula sem rolar |
| Botões por aula na Hoje | até 6 | 1 principal e "Outras opções" |
| Controles menores que 44 px: Hoje / Grade | 29 de 44 / 82 de 89 | 0 |
| Textos abaixo de 12 px: Hoje / Grade | 71 / 305 | 0 |
| Código inicial comprimido | cerca de 365 KB | primeira tela com até 180 KB; o resto depois |
| Registrar falta | 1 toque, sem aviso para desfazer | 1 toque, com "Desfazer" por 6 s |

Medição de 25/12/2026, modo de exemplo com 10 matérias, Chrome sem interface.

## Problemas encontrados
1. **O semestre acabou e o app não sabe.** Em 25/12, feriado e depois do fim das aulas, a Hoje lista aulas e oferece "Faltei". O simulador responde "nenhuma aula afetada" sem explicar o motivo.
2. **O texto contradiz o número.** Com uma falta sobrando: "Se pisar fora de casa hoje, já era".
3. **Quatro réguas de risco.** O código usa 60, 75, 80 e 85% em lugares diferentes; a barra pode ficar rosa sem a etiqueta mudar.
4. **O lembrete noturno só dispara com o app aberto.** O aparelho é cadastrado para receber avisos, mas nada os envia.
5. **Qualquer e-mail entra,** sem confirmação.
6. **O administrador pode abrir faltas de alunos,** e quem votou nos avisos da turma pode ser identificado.
7. **Sem internet, a gravação espera o servidor.** A falta aparece, mas botões e mensagens que dependem da resposta podem ficar presos.
8. **No computador, a barra de abas cobre botões** e a tela é a do celular alargada. Instalado, o app fica preso na vertical.
9. **Atestado:** o protocolo antigo descontava a falta abonada. A PROGRAD informa que [atestado médico não abona faltas](https://www.unirio.br/pro-reitorias-1/prograd/orientacoes-aos-alunos/orientacoes-aos-discentes-1). Corrigido no protocolo 5.

## Protocolos
| # | Protocolo | O que o aluno percebe | Depende de |
|---|---|---|---|
| 1 | [Base do código](01-base-do-codigo.md) | Abre mais rápido e não trava sem internet | – |
| 2 | [Semestre e dados](02-semestre-e-dados.md) | O app sabe que é férias, vira o semestre e guarda o histórico | 1 |
| 3 | [Design e navegação](../PROTOCOLO-DESIGN.md) | Visual novo, legível, próprio para cada tela | 1 |
| 4 | [Hoje](04-hoje.md) | Saldo e próxima aula de relance | 2, 3 |
| 5 | [Matérias e regras](05-materias-e-regras.md) | Regra de falta editada em uma frase | 2, 3 |
| 6 | [Calendário](06-calendario.md) | Mês limpo, com provas e faltas | 3 |
| 7 | [Simulador](07-simulador.md) | "Posso faltar?" respondido com sim, cuidado ou não | 3, 5 |
| 8 | [Grade](08-grade.md) | A semana desenhada; editar no próprio desenho | 3 |
| 9 | [Login e privacidade](09-login-e-privacidade.md) | Entra com a conta da UNIRIO; pode apagar tudo | 1 |
| 10 | [Lembretes](10-lembretes.md) | Provas e aulas na agenda do aparelho, com alarme | 2 |
| 11 | [Turma](11-turma.md) | Fora do lançamento | decidido |
| 12 | [Aparelhos e instalação](12-aparelhos.md) | Funciona bem em iPhone, Android, tablet e computador | 3 |
| 13 | [Movimento e cenas](13-cenas.md) | O mascote reage nos momentos certos | 3 a 8 |
| 14 | [Abertura](../ABERTURA.md) | Filme narrado de 74 s, em três versões (versão 2, aguardando aprovação) | todos |
| 15 | [Testar a próxima grade](15-planejar-grade.md) (**feito**) | Escolhe matérias de vários períodos e vê o que bate ou pede pré-requisito | 8 |

## Ordem
| Fase | Protocolos | Termina com |
|---|---|---|
| A. Confiável | 1, 2 | número certo em férias, provas e virada de semestre |
| B. Bonito e claro | 3, 12, depois 4, 5, 8, 6, 7 | cinco abas novas, em todos os aparelhos |
| C. Pronto para a turma | 9, 10 | conta institucional, textos legais, exportar agenda |
| D. Inesquecível | 13, 14 | cenas e abertura |

A abertura fica por último, como o dono sugeriu: ela mostra telas reais, que ainda vão mudar. As aulas de 2027.1 começam em março, então A, B e o login vêm antes. **Se o prazo apertar, corta-se D, nunca A.**

Antes da fase B, um protótipo do uso diário fora do app (0B, em `PROTOCOLO-DESIGN.md`) confirma o visual.

## Regras para todos
- Uma pergunta por aba e uma ação principal por tela.
- Toda ação que muda o saldo pode ser desfeita.
- Cálculo só muda com teste antes.
- Pronto só depois de conferido em 360, 390, 820 e 1440 px, claro e escuro, sem internet e com movimento reduzido. 
- Um iPhone e um Android reais conferem cada fase.

## Fora do plano
Rede social, chat, notas, ranking, sequência de dias, loja, IA conversando com o aluno. Cada um afastaria o app da única pergunta que ele responde. O Wrapped (E1) continua em `ROADMAP.md`, para o fim de 2027.1.

## Respostas do dono (25/12/2026)
| Pergunta | Resposta |
|---|---|
| Turma no lançamento? | Não; "um pouco demais" |
| Mascote no lugar do Cúmplice e no ícone? | Sim |
| Aula cancelada diminui o limite? | Não |
| Já há alunos usando? | Não, só o dono |
| Plano pago do Firebase? | Não; lembrete com app fechado sai |
| Play Store? | Só se fosse grátis; como não é, PWA com porta de instalação |
| Nome | "Faltei", com F maiúsculo |

**Ainda aberto:** início de 2027.1 (01/03 ou 08/03) e o limite real das matérias de 2h por semana.
