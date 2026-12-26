# Dados, login e segurança

Esquema completo: `firebase-blueprint.json`. Regras: `firestore.rules`.

## Coleções
| Caminho | Quem lê | Quem grava |
|---|---|---|
| `/admins/{uid}` | a própria conta | ninguém: só pelo console |
| `/config/semestre_atual` | quem pode entrar | admin |
| `/relatos/{id}` | admin | aluno só cria, sem identificação; admin muda o estado; apagar, só depois de resolvido |
| `/config/aviso` | quem pode entrar | admin: recado para todos |
| `/catalogo_disciplinas/{id}` | quem pode entrar | admin |
| `/users/{uid}` e `materias`, `faltas`, `eventos`, `config` | **só o dono da conta** | só o dono da conta |
| `/users/{uid}/config/planejamento` | **só o dono da conta** | só o dono da conta: matérias em que passou e até três versões da próxima grade, sem notas |
| `disciplinas_comunidade`, `avisos_coletivos`, `sem_aula_consenso` | ninguém | ninguém (fora do lançamento) |

**Estas regras só valem depois que o dono publicar `firestore.rules` no Firebase.** Até lá vale a versão antiga, em que o administrador lê dados de alunos e salvar na nuvem a regra "número de faltas" e o teste da próxima grade é recusado (o plano se perde ao recarregar).

Testes: `regras-teste/firestore.test.mjs`, no emulador, pelo CI (exige Java 25, que o computador do dono não tem). Passam desde 25/12/2026.

Negação por padrão. Administrador identificado por registro em `/admins`, que ninguém grava pelo app.

## Quem entra (Fase C)
| Conta | O que acontece |
|---|---|
| `@edu.unirio.br` com e-mail confirmado | Lê o resumo dos termos, aceita e entra |
| `@edu.unirio.br` sem confirmar (e-mail e senha) | Tela "Confirme seu e-mail" |
| Registro em `/admins/{uid}` | Administrador, se a conta não for da UNIRIO |
| Outra | Recusada, com "Trocar conta" |

A decisão da tela está em `src/utils/acesso.ts` e `src/stores/useSessionStore.ts`; a que vale é a de `firestore.rules` (`podeEntrar`). "Explorar sem conta" guarda tudo só no aparelho.

## Publicar as regras, nesta ordem (dono)
1. No console do Firebase, em **Authentication**, copiar o UID da conta do administrador. A tela de conta recusada também mostra, em "É o administrador?".
2. Em **Firestore**, criar a coleção `admins` com um documento cujo ID é esse UID. Qualquer campo serve, como `nome`.
3. Publicar `firestore.rules`.

Sem o passo 2, o próprio dono fica de fora com o Gmail. Enquanto as regras antigas valerem, a conta antiga só continua no aparelho em que já era usada.

**Sintoma de regras antigas:** "O servidor recusou a última mudança", ao salvar regra por número de faltas, próxima grade ou qualquer coisa da Administração.

## Apagar conta
`apagarConta` em `src/lib/firebase.ts`: confirma a identidade, apaga faltas, eventos, matérias, configurações e perfil, e por último a conta. Se cair no meio, repetir termina o serviço.

## Proteção contra uso automático
O código do App Check já existe e fica desligado até haver `VITE_RECAPTCHA_KEY` (chave reCAPTCHA v3, gratuita, criada pelo dono).

## Lacunas conhecidas
1. Nenhuma conta `@edu.unirio.br` real foi testada; a universidade pode bloquear aplicativos externos.
2. Falta revisão jurídica dos textos.
3. A chave web do Firebase é pública por desenho; precisa de restrição por domínio e por API no Google Cloud. Ação do dono.
4. O e-mail antigo do administrador saiu do código, mas continua no histórico do repositório.

## Gravação
`src/lib/gravacao.ts`: a tela é liberada em até 400 ms e o envio segue ao fundo. Recusa tardia aparece em aviso. Restaurar backup grava o novo antes de apagar o antigo e exige internet. O registro de erro não leva e-mail nem identificador do aluno.

## Cópia no aparelho
`faltei_copia_conta_v1` guarda a última situação da conta para a tela abrir na hora, só para leitura, enquanto o Firebase carrega. É apagada ao sair da conta ou ao entrar com outra.

## Compatibilidade
PWAs antigos seguem abertos por dias. Campo ou tipo novo exige: publicar regras primeiro, depois o app, e o app antigo precisa tolerar o valor novo.
