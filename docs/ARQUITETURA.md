# Arquitetura

React 19 + TypeScript + Vite 8 + Tailwind 4, `lucide-react`, Firebase (Auth, Firestore com cache offline, Messaging), `vite-plugin-pwa`. Sem back-end próprio.

## Fluxo
`App.tsx` → `useFalteiStore()` (sessão, dados, gravações) → `contexto.tsx` → telas com `useApp()`. O contexto também tem as ações com aviso e desfazer (`registrar`, `apagar`, `mudarTipo`, `marcarVarias`); toda tela passa por elas. Cálculos são funções puras em `src/utils`. Navegação por estado, com `?tab=` e `?materiaId=` na abertura; não há roteador, então o botão voltar do Android não troca de aba.

## Mapa
| Caminho | Papel |
|---|---|
| `config.ts` | Recursos desligados: turma e lembrete noturno |
| `lib/nuvem.ts` | Única porta para o Firebase, carregado depois da primeira tela. Não importar `firebase/*` nem `lib/firebase.ts` em outro lugar |
| `stores/copiaLocal.ts` | Última situação da conta, para abrir na hora |
| `lib/gravacao.ts` | Gravação sem esperar o servidor; avisos em `OfflineIndicator.tsx` |
| `utils/regra.ts`, `components/RegraEditor.tsx` | Regra de falta em frase, usada na Grade e na página da matéria |
| `utils/semestre.ts`, `components/SemestresAnteriores.tsx` | Momento do semestre e histórico |
| `hooks/useFalteiStore.ts` | Só compõe as stores em uma interface única para as telas |
| `stores/useSessionStore.ts` | Conta, perfil, tema, modo local |
| `stores/useGradeStore.ts` | Semestre, catálogo, matérias |
| `stores/usePlanoStore.ts` | Teste da próxima grade; junta toques seguidos em uma gravação |
| `stores/useAttendanceStore.ts` | Faltas |
| `stores/useAgendaStore.ts` | Eventos pessoais |
| `stores/useComunidadeStore.ts`, `useTurma.ts` | Dados da turma; ouvintes e avisos |
| `stores/useNotificationStore.ts` | Resumo noturno |
| `stores/useCrossStoreActions.ts` | Excluir matéria, backup, migração do modo local |
| `stores/localState.ts`, `previewSeed.ts` | Estado salvo no aparelho; dados de exemplo |
| `utils/faltaRecord.ts`, `singleFlight.ts` | Registro sem duplicar; trava de ação repetida |
| `visual/` | Cores, movimento e peças do desenho; ver `DESIGN.md` |
| `components/TabHoje.tsx` + `hoje/` | Topo com água, faixa de dias (três semanas para trás), cena crítica, resultado final |
| `components/aula/` | Lista de aulas e botões de falta de **qualquer** dia; usado no Hoje, no calendário e na página da matéria |
| `components/semana/` | Cartão e resumo da semana, calculados na hora |
| `components/materia/PaginaMateria.tsx` | Página da matéria no celular e painel lateral no computador |
| `components/TabCalendario.tsx` + `calendario/` | Mês, lista, dia, nova prova |
| `components/TabSimulador.tsx`, `TabMaterias.tsx`, `TabGrade.tsx` + `grade/` | Posso faltar?, saldos, semana desenhada e edição |
| `components/Ajustes.tsx` | Tema, animações, conta, dados, cópia |
| `utils/relatos.ts`, `stores/useRelatos.ts`, `components/AcheiErro.tsx` | Erros avisados e formato da pasta `erros/` |
| `utils/horarioMudou.ts`, `components/hoje/HorarioNovo.tsx` | Compara a grade com o catálogo da nuvem; "Manter o meu" fica só no aparelho |
| `components/admin/`, `utils/administracao.ts`, `stores/useAvisoGeral.ts` | Tela do dono e recado para todos (`ADMINISTRACAO.md`) |
| `components/PortaInstalacao.tsx`, `hooks/usePWAInstall.ts` | Convite para instalar antes da entrada, em celular e tablet |
| `components/Apresentacao.tsx`, `public/abertura/`, `scripts/abertura-*.mjs` | Filme narrado; arquivo próprio, fora da instalação, baixado só quando toca (`ABERTURA.md`) |
| `components/cenas/CenaCurta.tsx`, `utils/cenas.ts`, `visual/sons.ts` | Cenas curtas: desenho, quem pode tocar e som opcional (`protocolos/13-cenas.md`) |
| `components/FalteiWrappedModal.tsx` | Retrospectiva básica |
| `utils/situacao.ts` | Texto, cor e humor de cada saldo; uma régua só |
| `utils/aulas.ts`, `datas.ts` | Aulas e registros de um dia; faixa de dias; resumo da semana |
| `utils/simulacao.ts`, `semanaGrade.ts` | Veredito do simulador; desenho da semana |
| `utils/acesso.ts`, `components/ContaBarrada.tsx`, `TextoLegal.tsx` | Quem entra, aceite dos termos e leitura dos textos de `docs/juridico` |
| `utils/exportarAgenda.ts`, `components/calendario/LevarAgenda.tsx` | Provas e aulas para a agenda do aparelho (.ics) |
| `utils/planejar.ts`, `data/fluxograma.ts` | Choque de horário, pré-requisitos e versões da próxima grade |
| `utils/attendance.ts` | Motor de faltas, simulador, saudação |
| `utils/calendar.ts`, `agenda.ts`, `weeklyGrid.ts` | Calendário, .ics, agenda, geometria |
| `utils/disciplinaKey.ts` | Identidade da turma e consenso |
| `utils/catalogImport.ts`, `catalogMatcher.ts`, `backup.ts` | Importação e backup |

## Modos de uso
- **Conectado:** Firestore em tempo real.
- **Preview local:** `localStorage`, chave `faltei_preview_state_v1`, migrável para a conta.
- `?autostart=1`: preview com dados de exemplo do 4º período; útil para testes visuais.

## Regras das stores
- Cada store é dona do próprio estado e do próprio ouvinte do Firestore.
- No modo local, gravar só os campos alterados com `patchLocalState`.
- Ação que mexe em mais de uma store fica em `useCrossStoreActions`.
- Só a aba Hoje vem no pacote inicial; as outras telas usam `React.lazy` em `App.tsx`.

## Fontes
A Nunito fica dentro do app (`@fontsource-variable`, licença OFL), só o conjunto latino. Antes vinha do Google e, se a busca travasse, a tela ficava em branco.

## Ícones
Feitos do mascote por `node docs/imagens/icones.mjs`: `pwa-*.png`, `apple-touch-icon.png`, `favicon.png` e `badge-96x96.png`, o selo da notificação no Android.

## Versão nova
O app avisa "Tem versão nova" e espera o toque em "Atualizar". Sem o toque, ela entra na próxima abertura. Nunca recarrega sozinho no meio de um registro.

## Débitos
- Cada gravação tem dois caminhos (local e nuvem) dentro da mesma store.
- Primeira tela: cerca de 130 KB comprimidos (365 no início, 163 na Fase A). O Firebase (205 KB) vem em seguida.
- As telas de turma e do lembrete saíram na Fase B; as stores continuam, desligadas em `config.ts`.
- `handleFirestoreError` lança erro dentro de ouvintes.
