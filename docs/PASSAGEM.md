# faltei. — passagem de contexto

Situação em 25/12/2026. Serve para continuar o projeto em outra conversa do Claude, inclusive no computador do dono. É um retrato: em caso de divergência, valem os outros arquivos de `docs/` e o Git.

## 1. O que é
PWA que trata falta como orçamento: **"quanto ainda posso faltar nesta matéria?"**. Exclusivo para Medicina da UNIRIO, do 1º ao 8º período e optativas. Código, textos e conversa em português do Brasil.

- **Repositório (público):** https://github.com/MatheusFerreiraSilva/Faltei
- **Branch padrão:** `main`
- **Branch de trabalho:** `claude/fervent-mccarthy-tzab6c`
- **Pull request aberto:** https://github.com/MatheusFerreiraSilva/Faltei/pull/1 (Fase 1 e documentação; verificação automática passando; merge é do dono)
- **Tecnologia:** React 19, TypeScript, Vite, Tailwind 4, `motion`, Firebase (login, Firestore, notificações). Sem servidor próprio.

Enquanto o PR 1 não for aceito, a `main` **não tem** o `CLAUDE.md`, os documentos, as skills nem as correções. Comece pela branch de trabalho.

## 2. Como o dono quer trabalhar
1. **Nada é construído sem aprovação explícita.** Primeiro o plano; aprova-se uma etapa por vez.
2. Contexto e decisões ficam em MD no repositório, no mesmo commit da mudança.
3. Rodar o app localmente e mostrar prints **antes** de cada commit de interface.
4. Pode abrir PR e corrigir sozinho os erros dele. Merge é do dono.
5. O cálculo de faltas só muda com teste.
6. Só skills de repositórios com mais de 50 mil estrelas.
7. O repositório é público: sem e-mails, dados de alunos, segredos ou mídia de terceiros.

## 3. O que já foi feito
**Fase 1 (A2 Blindagem), aprovada e pronta no PR 1:**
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
O design está **proposto, não aprovado**. Faltam duas respostas do dono:
1. Pode construir o **protótipo navegável, fora do app**?
2. Vai mandar os prints do tubarão da atlética, ou o protótipo usa um tubarão próprio?

## 5. Protocolo de design, em resumo
Completo em `docs/PROTOCOLO-DESIGN.md`; movimento em `docs/MOTION.md`; referências em `docs/referencias/README.md`.

- **Ideia:** um banco de horas com um cúmplice dentro. Saldo grande no alto, folha com as aulas, rosto que mostra o risco.
- **Cor 60/30/10:** neutros, marinho `#0E1A59`, magenta `#EC1580` (em texto, `#C70F69`). Cores de humor só atrás do Cúmplice e nas cenas.
- **Vidro:** só em dock, topo, gavetas e botões soltos. Sem a distorção de lente, que não funciona no Safari.
- **Cúmplice:** mascote atual (`src/components/CumpliceIcon.tsx`), 5 humores que passam a se transformar um no outro.
- **Tubarão:** mascote da Medicina UNIRIO (atlética AAARD, `@atleticamedunirio`), estrela das cenas. O desenho oficial ainda não foi visto: o Instagram exigiu login. Usar o oficial depende de autorização da atlética.
- **Cenas:** apresentação interativa do primeiro uso (até 25 s, com "Pular"), grade montada, zona crítica, encerrar semestre, Wrapped. Nunca atrasam o registro de falta.
- **Técnica:** `motion`, CSS e SVG; meta de 60 fps; respeita "reduzir movimento". Remotion só para vídeo de divulgação, fora do app.
- **Etapas:** 0 protótipo · 1 fundação · 2 Hoje · 3 Matérias · 4 Calendário, Simulador e Grade · 5 login, abertura e cenas.

## 6. Próximas fases (todas propostas)
| Fase | Entrega |
|---|---|
| D1 | Virada de semestre sem perder dados e calendário 2027 |
| S1 | Login com `@edu.unirio.br` e privacidade |
| F1 | Redesenho acima |
| B2 | Turma, aulas puxadas e abonos |
| C1 | Avisos da turma com proporção e lembretes no calendário |
| E1 | Wrapped em aba própria com imagens para redes |

Detalhes e critérios em `docs/ROADMAP.md`.

## 7. Perguntas abertas
1. 2027.1 começa em 01/03 (proposto) ou 08/03? O documento oficial traz as duas.
2. "Sem aula" diminui a carga horária total? Hoje diminui e encolhe a cota.
3. Onde o app está publicado, quem publica as regras do Firebase, e já há alunos usando?
4. São Jorge (23/04) é dia sem aula na Medicina?
5. Quem não tem e-mail institucional pode usar o modo local?
6. Quando sai o mapa de aulas de 2027.1?
7. A atlética autoriza o tubarão oficial?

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
│   └── tubarao/           prints e logo da atlética, que o dono coloca aqui
└── app/                   repositório clonado, com CLAUDE.md e docs/
```

`referencias/` fica **fora** de `app/` para a mídia de terceiros não ir ao repositório público. Os MD de trabalho são os de `app/docs/`; não manter cópias paralelas.

Dentro da pasta `faltei`:

```bash
git clone --branch claude/fervent-mccarthy-tzab6c https://github.com/MatheusFerreiraSilva/Faltei.git app
```
```bash
cd app && npm install && npm run check
```
```bash
npm run dev
```

Abrir `http://localhost:3000/?autostart=1` para entrar com dados de exemplo.

Trabalho novo sai em outra branch, criada a partir desta (ou da `main`, depois do merge do PR 1), para não haver duas conversas gravando na mesma.

## 10. Mensagem para iniciar a nova conversa
> Este é o projeto faltei. Leia `PASSAGEM.md` nesta pasta e depois `app/CLAUDE.md`, o índice da documentação. Se `app/` não existir, monte a pasta como na seção 9. Rode o app, me mostre um print da tela Hoje e diga em poucas linhas onde paramos. Não construa nada sem a minha aprovação.
