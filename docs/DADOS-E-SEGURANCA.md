# Dados, login e segurança

Esquema completo: `firebase-blueprint.json`. Regras: `firestore.rules`.

## Coleções
| Caminho | Quem lê | Quem grava |
|---|---|---|
| `/config/semestre_atual` | autenticado | admin |
| `/catalogo_disciplinas/{id}` | autenticado | admin |
| `/users/{uid}` e `materias`, `faltas`, `eventos`, `config` | **só o dono da conta** | só o dono da conta |
| `/users/{uid}/config/planejamento` | **só o dono da conta** | só o dono da conta: matérias em que passou e até três versões da próxima grade, sem notas |
| `disciplinas_comunidade`, `avisos_coletivos`, `sem_aula_consenso` | ninguém | ninguém (fora do lançamento) |

**Estas regras só valem depois que o dono publicar `firestore.rules` no Firebase.** Até lá vale a versão antiga, em que o administrador lê dados de alunos e salvar na nuvem a regra "número de faltas" e o teste da próxima grade é recusado (o plano se perde ao recarregar).

Testes: `regras-teste/firestore.test.mjs`, no emulador, pelo CI (exige Java 25, que o computador do dono não tem). Passam desde 25/12/2026.

Negação por padrão. Admin identificado por e-mail verificado fixo nas regras.

## Login hoje
Google ou e-mail e senha, **com qualquer domínio e sem verificação de e-mail**. O domínio de aluno é `@edu.unirio.br`; a página da DTIC informa que a conta inclui Google for Education.

## Lacunas conhecidas
1. Restringir a `@edu.unirio.br` verificado **nas regras**, com exceção para o admin. O parâmetro `hd` do Google é só conveniência visual.
2. A regra nova deixa o aluno apagar o próprio perfil; falta o botão em Ajustes (Fase C).
3. Aviso de privacidade e termos escritos em `juridico/`; faltam revisão, canal de contato e telas.
4. A chave web do Firebase é pública por desenho; precisa de restrição por domínio e por API no Google Cloud. Ação do dono.

## Gravação
`src/lib/gravacao.ts`: a tela é liberada em até 400 ms e o envio segue ao fundo. Recusa tardia aparece em aviso. Restaurar backup grava o novo antes de apagar o antigo e exige internet. O registro de erro não leva e-mail nem identificador do aluno.

## Cópia no aparelho
`faltei_copia_conta_v1` guarda a última situação da conta para a tela abrir na hora, só para leitura, enquanto o Firebase carrega. É apagada ao sair da conta ou ao entrar com outra.

## Compatibilidade
PWAs antigos seguem abertos por dias. Campo ou tipo novo exige: publicar regras primeiro, depois o app, e o app antigo precisa tolerar o valor novo.
