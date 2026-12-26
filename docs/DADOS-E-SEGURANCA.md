# Dados, login e segurança

Coleções, campos e como uma gravação acontece: `BACKEND.md`. Regras: `firestore.rules`.

**Regra central:** só o dono da conta lê os próprios dados. O administrador não tem exceção. O que não está liberado é negado.

**`firestore.rules` só vale depois que o dono publicar no Firebase.** Até lá vale a versão antiga, em que o administrador lê dados de alunos.

Testes: `regras-teste/firestore.test.mjs`, no emulador, pelo CI (exige Java 25, que o computador do dono não tem).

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

**Sinais de regras antigas:** na próxima grade, "Salvo neste aparelho"; na Administração, "Regras do Firebase desatualizadas" e a recusa de qualquer mudança. O que foi montado fica no aparelho e vai sozinho para a conta na primeira abertura depois da publicação.

## Apagar conta
`apagarConta` em `src/lib/firebase.ts`: confirma a identidade, apaga faltas, eventos, matérias, configurações e perfil, e por último a conta. Se cair no meio, repetir termina o serviço.

## Proteção contra uso automático
O código do App Check já existe e fica desligado até haver `VITE_RECAPTCHA_KEY` (chave reCAPTCHA v3, gratuita, criada pelo dono).

## Lacunas conhecidas
1. Nenhuma conta `@edu.unirio.br` real foi testada; a universidade pode bloquear aplicativos externos.
2. Falta revisão jurídica dos textos.
3. A chave web do Firebase é pública por desenho; precisa de restrição por domínio e por API no Google Cloud. Ação do dono.
4. O e-mail antigo do administrador saiu do código, mas continua no histórico do repositório.
