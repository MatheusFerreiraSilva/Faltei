# Dados, login e segurança

Esquema completo: `firebase-blueprint.json`. Regras: `firestore.rules`.

## Coleções
| Caminho | Quem lê | Quem grava |
|---|---|---|
| `/config/semestre_atual` | autenticado | admin |
| `/catalogo_disciplinas/{id}` | autenticado | admin |
| `/users/{uid}` e `materias`, `faltas`, `eventos`, `config` | dono; admin em parte | dono |
| `/disciplinas_comunidade/{key}` e `inscritos` | autenticado / dono | inscrito |
| `/avisos_coletivos/{id}` e `confirmacoes` | autenticado | inscrito, autor, admin |
| `/sem_aula_consenso/{id}` e `votos` | autenticado | autenticado |

Negação por padrão. Admin identificado por e-mail verificado fixo nas regras.

## Login hoje
Google ou e-mail e senha, **com qualquer domínio e sem verificação de e-mail**. O domínio de aluno é `@edu.unirio.br`; a página da DTIC informa que a conta inclui Google for Education.

## Lacunas conhecidas
1. Restringir a `@edu.unirio.br` verificado **nas regras**, com exceção para o admin. O parâmetro `hd` do Google é só conveniência visual.
2. Votar "sem aula" não exige inscrição na disciplina.
3. Aluno não consegue apagar a própria conta: as regras só permitem ao admin.
4. Não há aviso de privacidade (LGPD).
5. A chave web do Firebase é pública por desenho; precisa de restrição por domínio e por API no Google Cloud. Ação do dono.

## Compatibilidade
PWAs antigos seguem abertos por dias. Campo ou tipo novo exige: publicar regras primeiro, depois o app, e o app antigo precisa tolerar o valor novo.
