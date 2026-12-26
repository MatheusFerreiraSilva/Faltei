# Faltei — passagem de contexto

Situação em 25/12/2026. Serve para continuar o projeto em outra conversa do Claude, inclusive no computador do dono. É um retrato: em caso de divergência, valem os outros arquivos de `docs/` e o Git.

## 1. O que é
PWA que trata falta como orçamento: **"quanto ainda posso faltar nesta matéria?"**. Exclusivo para Medicina da UNIRIO, do 1º ao 8º período e optativas. Código, textos e conversa em português do Brasil.

- **Repositório (público):** https://github.com/MatheusFerreiraSilva/Faltei
- **Branch padrão:** `main`
- **Branch de trabalho:** uma por fase, criada a partir da `main` (a última foi `fase/d-abertura`)
- **Pull request 1:** aceito em 25/12/2026.
- **Tecnologia:** React 19, TypeScript, Vite, Tailwind 4, Firebase (login, Firestore, notificações). Sem servidor próprio.

A `main` tem as Fases A a D. Cada fase nova parte dela.

## 2. Como o dono quer trabalhar
1. **Nada é construído sem aprovação explícita.** Primeiro o plano; aprova-se uma etapa por vez.
2. Contexto e decisões ficam em MD no repositório, no mesmo commit da mudança.
3. Rodar o app localmente e mostrar prints **antes** de cada commit de interface.
4. Pode abrir PR e corrigir sozinho os erros dele. Ao concluir cada fase, com testes passando e prints mostrados ao dono, atualizar a `main` no GitHub: é a branch que o dono usa no Google AI Studio (decisão de 25/12/2026). Fase incompleta não vai para a `main` sem o dono pedir.
5. O cálculo de faltas só muda com teste.
6. Só skills de repositórios com mais de 50 mil estrelas.
7. O repositório é público: sem e-mails, dados de alunos, segredos ou mídia de terceiros.

## 3. O que já foi feito
**Fase 1 (A2 Blindagem), aprovada e na `main`:**
- Usar 100% da cota é CRÍTICO; ESTOURADO só ao passar dela.
- Toque duplo não duplica falta; testado no emulador com as regras do Firestore.
- A data vira sozinha à meia-noite.
- Ícones do app, que eram imagens em branco, refeitos.
- `npm install` funciona sem opções extras; CI com tipos, testes e build.
- Código dividido em `src/stores/`, `components/hoje/` e `components/calendario/`; pacote do app de 677 para 509 kB.
- 33 testes passando. 46 telas comparadas com a versão antiga, sem mudança visual.

**Não testado:** login com conta real e instalação em iPhone e Android físicos.

**Também feito:** análise do app, leitura do Calendário 2027 e do Mapa de Aulas 2026.2, análise de 6 imagens e 5 vídeos de referência, protocolo de design.

## 4. Onde paramos
O **plano flagship** está aprovado (`docs/protocolos/README.md`) e as **Fases A, B, C e D estão feitas**. O app já tem o desenho novo, o mascote e as animações. Também está feito o teste da próxima grade, com matérias de vários períodos, choque de horário e pré-requisito (`docs/protocolos/15-planejar-grade.md`; inscrição abre em 11/01). A C trouxe entrada só com `@edu.unirio.br`, termos, apagar conta e agenda do celular; **o dono precisa criar o registro de administrador e publicar as regras** (`docs/DADOS-E-SEGURANCA.md`). A D trouxe o filme narrado de abertura e as cenas curtas (`docs/ABERTURA.md`, `docs/protocolos/13-cenas.md`). **Falta conferir em iPhone e Android reais.** Em seguida vieram a tela de administração (`docs/ADMINISTRACAO.md`) e a simulação com 10 alunos, cujos itens 2 a 6 já estão no app; atestado foi recusado (`docs/SIMULACAO.md`). Erros avisados por alunos ficam em `erros/`. O que o banco recusar por permissão fica no aparelho até as regras serem publicadas (`docs/BACKEND.md`). O que ficou de fora da B está em `docs/ROADMAP.md`.

O dono aprovou o mascote e o estilo da demo de 10 segundos.

## 5. Design, em resumo
O que existe está em `DESIGN.md`; movimento em `docs/MOTION.md`; textos em `docs/LINGUAGEM.md`; mascote em `docs/MASCOTE.md`. Código: `docs/FRONTEND.md` e `docs/BACKEND.md`.

- **Ideia:** um app que só responde quanto ainda dá para faltar. O saldo é a água onde o mascote nada.
- **Cinco abas, uma pergunta cada.** Um botão principal por tela e desfazer em tudo que muda o saldo.
- **Cor 60/30/10:** neutros, marinho `#0E1A59`, magenta `#EC1580` (em texto, `#C70F69`).
- **Vidro** só no que flutua. **Cenas** com gatilho, nunca atrasando o registro.
- **Abertura:** 86 s, narrada (voz Sulafat, Google AI Studio), em três versões. No app.

## 6. Fases (aprovadas; uma por vez)
| Fase | Entrega |
|---|---|
| A. Confiável | Base do código, semestre e dados |
| B. Bonito e claro | Protótipo, design, aparelhos e as cinco abas |
| C. Pronto para a turma | Login `@edu.unirio.br`, textos legais, exportar agenda |
| D. Inesquecível | Cenas e abertura |

## 7. Perguntas abertas
1. 2027.1 começa em 01/03 (proposto) ou 08/03? O documento oficial traz as duas.
2. Onde o app está publicado e quem publica as regras do Firebase?
3. São Jorge (23/04) é dia sem aula na Medicina?
4. Quem não tem e-mail institucional pode usar o modo local?
5. Quando sai o mapa de aulas de 2027.1?

**Tarefa do dono:** restringir a chave web do Firebase no Google Cloud aos domínios do app.

## 8. Skills
Já estão em `.claude/skills` e são carregadas ao abrir o Claude Code na pasta do app. Procedência em `.claude/skills/THIRD_PARTY.md`.

| Uso | Skills |
|---|---|
| Design | impeccable, ui-ux-pro-max, frontend-design, accessibility |
| Planejamento | brainstorming, writing-plans, domain-modeling, codebase-design |
| Código | react-patterns, react-performance, test-driven-development, systematic-debugging |
| Verificação | webapp-testing, e2e-testing, verification-before-completion |
| Dados e segurança | ecc-security-review, database-migrations, backend-patterns |

## 9. Montar no computador
Precisa de Git e Node 22 ou mais novo.

```
faltei/                    pasta na área de trabalho
├── PASSAGEM.md            cópia deste arquivo
├── referencias/
│   ├── README.md          o que aproveitar de cada uma
│   ├── midia/             6 imagens e 5 vídeos
│   └── tubarao/           anotações do mascote
├── assets/mascote/        imagens do mascote e estudo animado
└── app/                   repositório clonado, com CLAUDE.md e docs/
```

`referencias/` fica **fora** de `app/` para a mídia de terceiros não ir ao repositório público. Os MD de trabalho são os de `app/docs/`; não manter cópias paralelas.

Dentro da pasta `faltei`:

```bash
git clone https://github.com/MatheusFerreiraSilva/Faltei.git app
```
```bash
cd app && npm install && npm run check
```
```bash
npm run dev
```

Abrir `http://localhost:3000/?autostart=1` para entrar com dados de exemplo.

Trabalho novo sai em outra branch, criada a partir da `main`, para não haver duas conversas gravando na mesma.

## 10. Mensagem para iniciar a nova conversa
> Este é o projeto faltei. Leia `PASSAGEM.md` nesta pasta e depois `app/CLAUDE.md`, o índice da documentação. Se `app/` não existir, monte a pasta como na seção 9. Rode o app, me mostre um print da tela Hoje e diga em poucas linhas onde paramos. Não construa nada sem a minha aprovação.
