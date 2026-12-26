# Back-end

Não há servidor próprio: o app fala direto com o Firebase, no plano gratuito. Quem protege os dados é `firestore.rules`. Quem entra, privacidade e **como publicar as regras**: `DADOS-E-SEGURANCA.md`.

| Peça | Uso | Onde |
|---|---|---|
| Authentication | Conta Google ou e-mail e senha, `@edu.unirio.br` | `src/lib/firebase.ts`, `stores/useSessionStore.ts` |
| Firestore | Todos os dados, com cópia no aparelho e uso sem internet | `src/lib/nuvem.ts` é a única porta |
| Messaging | Desligado (`LEMBRETE_NOTURNO_ATIVO` em `src/config.ts`) | `stores/useNotificationStore.ts` |
| App Check | Pronto, desligado até haver chave | `src/lib/firebase.ts` |
| Hosting | Configuração em `firebase.json`; o endereço usado hoje não está registrado | `DECISOES.md`, pergunta 4 |

## Coleções
| Caminho | Quem lê | Quem grava |
|---|---|---|
| `/admins/{uid}` | a própria conta | ninguém: só pelo console |
| `/config/semestre_atual` | quem pode entrar | admin |
| `/config/aviso` | quem pode entrar | admin: recado para todos |
| `/catalogo_disciplinas/{id}` | quem pode entrar | admin |
| `/relatos/{id}` | admin | aluno só cria, sem identificação; admin muda o estado; apagar, só depois de resolvido |
| `/users/{uid}` e o que há dentro | **só o dono da conta** | só o dono da conta |
| `disciplinas_comunidade`, `avisos_coletivos`, `sem_aula_consenso` | ninguém | ninguém (fora do lançamento) |

O resto é negado por padrão.

## Campos
Os tipos estão em `src/types/domain.ts`, e o esquema em `firebase-blueprint.json`. Aqui, os limites que as regras cobram. Campo fora da lista faz a gravação inteira ser recusada.

| Documento | Campos | Limites |
|---|---|---|
| `users/{uid}` | `uid`, `email`, `displayName`, `role`, `periodoAtual`, `percentualPadrao`, `tema`, `termosVersao`, `termosEm` | porcentagem de 1 a 99; ninguém muda o próprio `role` |
| `…/materias/{id}` | `nome`, `periodo`, `local`, `horarios`, `blocosAula`, `semestreId`, `catalogoId`, `disciplinaKey` | 1 a 7 horários; até 14 blocos |
| regra, na matéria | `regraModo`, `cargaHorariaTotal`, `percentualLimite`, `cotaIsoladaPorDia`, `encontrosTotaisSemestre`, `limiteFaltas`, `horasSemanais` | modos em `DOMINIO.md`; `limite_fixo` exige `limiteFaltas`, de 0 a 100 |
| `…/faltas/{id}` | `materiaId`, `data`, `diaSemana`, `horas`, `tipo`, `tipoFalta`, `horasAbatidas`, `blocoId`, `observacao` | a matéria precisa existir; 0,5 a 24 h; segunda a sábado |
| `…/eventos/{id}` | `disciplinaNome`, `materiaId`, `data`, `tipo`, `titulo`, `detalhes`, `grupo`, `horario` | título de 2 a 160 letras |
| `…/config/planejamento` | `para`, `feitas`, `planos` (A, B e C), `aberto`, `fotos`, `usado` | 40 matérias por versão; sem notas |
| `relatos/{id}` | `data`, `tipo`, `texto`, `semestreId`, `materia`, `catalogoId`, `status` | texto de 5 a 400 letras; nunca quem enviou |

Todo documento leva `updatedAt` com a hora do servidor.

## Como uma gravação acontece
1. O Firestore grava no aparelho e a tela muda na hora.
2. `gravar`, em `src/lib/gravacao.ts`, libera a tela em até 400 ms e o envio segue ao fundo.
3. Sem internet, a mudança espera e vai sozinha depois.
4. Se o servidor recusar, o Firestore desfaz a mudança. Aí há dois caminhos:

| Recusa | O que o app faz |
|---|---|
| Próxima grade, limite por número de faltas, "Achei um erro" | **Guarda no aparelho** e tenta de novo a cada abertura |
| Qualquer outra | Avisa "O servidor recusou a última mudança, e ela foi desfeita" |

Restaurar backup grava o novo antes de apagar o antigo e exige internet. O registro técnico de erro não leva e-mail nem identificador do aluno.

## Reserva no aparelho
Código em `src/utils/reserva.ts`, chave `faltei_reserva_{uid}`. Existe porque as regras do banco são publicadas à mão: o app pode chegar antes delas, e o que a pessoa montou não pode sumir por isso.

- **Só entra o que foi recusado por permissão.** Outra falha segue o aviso normal.
- **Próxima grade:** a tela diz "Salvo neste aparelho". Se a conta tiver uma versão mais nova, ela vale.
- **Limite por número de faltas:** só os campos da regra ficam na reserva, por cima da matéria. O cálculo é o mesmo, e nome, sala e horário seguem os da conta. Matéria nova, cópia restaurada e migração vão numa versão que as regras antigas aceitam, com a regra escolhida na reserva.
- **Ao ser aceita, a reserva some.** Excluir a matéria ou restaurar uma cópia também a apaga.
- **Limite conhecido:** enquanto está na reserva, a mudança não aparece em outro aparelho.

Campo novo no banco precisa responder: o que acontece se as regras publicadas ainda forem as antigas?

## Mudar o banco
1. Campo ou tipo novo entra em `types/domain.ts`, `firestore.rules`, `firebase-blueprint.json` e neste arquivo.
2. Teste em `regras-teste/firestore.test.mjs`: o que passa, o que é recusado e o que `regras-teste/regras-antigas.rules` faz com ele.
3. Publicar as regras **antes** do app. App já instalado segue aberto por dias e precisa tolerar o valor novo.

## Qual regra está no ar
O app não consegue ler as regras publicadas. Os sinais de regra antiga são a tela "Salvo neste aparelho" na próxima grade e o aviso "Regras do Firebase desatualizadas" na Administração.
