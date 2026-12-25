# faltei. — guia para o Claude

PWA de orçamento de faltas, exclusivo para Medicina da UNIRIO (1º ao 8º período e optativas). Código, textos e conversa em português do Brasil.

## Regras permanentes do dono do projeto
1. **Nenhuma funcionalidade ou mudança de comportamento entra sem aprovação explícita.** Ideia nova vai para `docs/ROADMAP.md` como "Proposto" e é apresentada antes.
2. **O contexto vive no repositório, não na conversa.** Toda decisão, regra ou descoberta relevante é gravada no MD correspondente, no mesmo commit da mudança.
3. Dentro de um protocolo aprovado, pode abrir pull request e corrigir sozinho os erros de CI/revisão dele. Merge é do dono.
4. O cálculo de faltas nunca muda sem teste cobrindo o caso.
5. **Rodar o app localmente e tirar prints antes de cada commit de interface**, e mostrar os prints ao dono.

## O que ler antes de mexer
| Assunto | Arquivo |
|---|---|
| Público, propósito, tom de voz | `PRODUCT.md` |
| Cores, tipografia, componentes | `DESIGN.md` |
| Redesenho: telas, cenas e etapas (proposta) | `docs/PROTOCOLO-DESIGN.md` |
| Animação (proposta) | `docs/MOTION.md` |
| O que aproveitar de cada referência visual | `docs/referencias/README.md` |
| Regras de falta, status, glossário | `docs/DOMINIO.md` |
| Datas letivas 2026.2, 2027.1, 2027.2 | `docs/CALENDARIO.md` |
| Disciplinas e carga horária | `docs/CATALOGO.md` |
| Módulos, fluxo de dados, tamanho dos arquivos | `docs/ARQUITETURA.md` |
| Firestore, login, segurança, privacidade | `docs/DADOS-E-SEGURANCA.md` |
| Rodar, testar, publicar | `docs/DESENVOLVIMENTO.md` |
| O que está aprovado, proposto e feito | `docs/ROADMAP.md` |
| Decisões tomadas e perguntas abertas | `docs/DECISOES.md` |
| Retrato do projeto para abrir outra conversa | `docs/PASSAGEM.md` |

## Armadilhas
- O app é estático com Firebase; não há servidor. `walkthrough.md` é registro histórico.
- `firestore.rules` neste repositório só vale depois de publicado no Firebase pelo dono.
- O repositório é público: não gravar e-mails, dados de alunos nem segredos.
- Skills em `.claude/skills` são de terceiros; procedência em `.claude/skills/THIRD_PARTY.md`.
