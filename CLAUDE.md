# Faltei — guia para o Claude

PWA de orçamento de faltas, exclusivo para Medicina da UNIRIO (1º ao 8º período e optativas). Código, textos e conversa em português do Brasil.

## Regras permanentes do dono do projeto
1. **Nenhuma funcionalidade ou mudança de comportamento entra sem aprovação explícita.** Ideia nova vai para `docs/ROADMAP.md` como "Proposto" e é apresentada antes.
2. **O contexto vive no repositório, não na conversa.** Toda decisão, regra ou descoberta relevante é gravada no MD do assunto na mesma sessão em que surge, e entra no mesmo commit da mudança.
3. Dentro de um protocolo aprovado, pode abrir pull request e corrigir sozinho os erros de CI/revisão dele. Ao concluir cada fase, com testes passando e prints mostrados ao dono, atualizar a `main` no GitHub: é a branch que o dono usa no Google AI Studio (decisão de 25/12/2026). Fase incompleta não vai para a `main` sem o dono pedir.
4. O cálculo de faltas nunca muda sem teste cobrindo o caso.
5. **Rodar o app localmente e tirar prints antes de cada commit de interface**, e mostrar os prints ao dono.

## O que ler antes de mexer
Índice completo e como manter: `docs/README.md`.

| Assunto | Arquivo |
|---|---|
| Público, propósito, tom de voz | `PRODUCT.md` |
| Cores, tipografia, componentes | `DESIGN.md` |
| **Plano flagship: 14 protocolos, ordem e decisões (aprovado)** | `docs/protocolos/README.md` |
| Redesenho: hierarquia, cores e etapas (histórico) | `docs/PROTOCOLO-DESIGN.md` |
| Protótipo da Fase B (aprovado e construído) | `docs/PROTOTIPO.md` |
| Linguagem: voz, vocabulário, avisos e erros | `docs/LINGUAGEM.md` |
| Animação | `docs/MOTION.md` |
| Abertura: roteiro, voz, som e arquivos (feita) | `docs/ABERTURA.md` |
| Mascote: visual, humores, como gerar poses | `docs/MASCOTE.md` |
| O que aproveitar de cada referência visual | `docs/referencias/README.md` |
| Regras de falta, status, glossário | `docs/DOMINIO.md` |
| Datas letivas 2026.2, 2027.1, 2027.2 | `docs/CALENDARIO.md` |
| Disciplinas e carga horária | `docs/CATALOGO.md` |
| Front-end: telas, navegação, dados no aparelho, PWA, peso | `docs/FRONTEND.md` |
| Back-end: Firebase, coleções, campos, gravação, recusa do servidor | `docs/BACKEND.md` |
| Mapa do código: papel de cada arquivo | `docs/ARQUITETURA.md` |
| Login, segurança, privacidade, publicar as regras | `docs/DADOS-E-SEGURANCA.md` |
| Administração: funções e quem entra | `docs/ADMINISTRACAO.md` |
| Simulação com 10 alunos e plano (proposto) | `docs/SIMULACAO.md` |
| **Erros avisados por alunos: como resolver e quando apagar** | `erros/README.md` |
| Leis, termos e privacidade | `docs/juridico/README.md` |
| Patrocínio (proposta) | `docs/PATROCINIO.md` |
| Rodar, testar, publicar | `docs/DESENVOLVIMENTO.md` |
| O que está aprovado, proposto e feito | `docs/ROADMAP.md` |
| Decisões tomadas e perguntas abertas | `docs/DECISOES.md` |
| Retrato do projeto para abrir outra conversa | `docs/PASSAGEM.md` |

## Armadilhas
- O app é estático com Firebase; não há servidor. `walkthrough.md` é registro histórico.
- `firestore.rules` neste repositório só vale depois de publicado no Firebase pelo dono. Gravação nova precisa funcionar também com as regras antigas (`docs/BACKEND.md`).
- O repositório é público: não gravar e-mails, dados de alunos nem segredos.
- Skills em `.claude/skills` são de terceiros; procedência em `.claude/skills/THIRD_PARTY.md`.
