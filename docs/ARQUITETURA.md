# Arquitetura

React 19 + TypeScript + Vite 8 + Tailwind 4, `motion`, `lucide-react`, Firebase (Auth, Firestore com cache offline, Messaging), `vite-plugin-pwa`. Sem back-end próprio.

## Fluxo
`App.tsx` → `useFalteiStore()` (sessão, dados, gravações) → abas por props. Cálculos são funções puras em `src/utils`. Navegação por estado, com `?tab=` e `?materiaId=` na abertura; não há roteador, então o botão voltar do Android não troca de aba.

## Mapa
| Caminho | Papel |
|---|---|
| `config.ts` | Recursos desligados: turma e lembrete noturno |
| `lib/nuvem.ts` | Única porta para o Firebase, carregado depois da primeira tela. Não importar `firebase/*` nem `lib/firebase.ts` em outro lugar |
| `stores/copiaLocal.ts` | Última situação da conta, para abrir na hora |
| `lib/gravacao.ts` | Gravação sem esperar o servidor; avisos em `OfflineIndicator.tsx` |
| `utils/regra.ts`, `components/RegraEditor.tsx` | Regra de falta em frase, usada na Grade e na gaveta |
| `utils/semestre.ts`, `components/SemestresAnteriores.tsx` | Momento do semestre e histórico |
| `hooks/useFalteiStore.ts` | Só compõe as stores em uma interface única para as telas |
| `stores/useSessionStore.ts` | Conta, perfil, tema, modo local |
| `stores/useGradeStore.ts` | Semestre, catálogo, matérias |
| `stores/useAttendanceStore.ts` | Faltas |
| `stores/useAgendaStore.ts` | Eventos pessoais |
| `stores/useComunidadeStore.ts`, `useTurma.ts` | Dados da turma; ouvintes e avisos |
| `stores/useNotificationStore.ts` | Resumo noturno |
| `stores/useCrossStoreActions.ts` | Excluir matéria, backup, migração do modo local |
| `stores/localState.ts`, `previewSeed.ts` | Estado salvo no aparelho; dados de exemplo |
| `utils/faltaRecord.ts`, `singleFlight.ts` | Registro sem duplicar; trava de ação repetida |
| `components/TabHoje.tsx` + `components/hoje/` | Aulas do dia, registro, avisos |
| `components/TabCalendario.tsx` + `components/calendario/` | Mês, semana, agenda, eventos |
| `components/TabGrade.tsx` (44 KB) | Importar período, matéria manual |
| `components/WeeklyScheduleView.tsx` (44 KB) | Grade proporcional |
| `components/TabSimulador.tsx`, `TabMaterias.tsx`, `MateriaDrawer.tsx` | Simulação, saldos, detalhe |
| `components/ConfigModal.tsx`, `AdminCatalogPanel.tsx` | Preferências, publicação do admin |
| `components/FalteiWrappedModal.tsx` | Wrapped básico |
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
Nunito e JetBrains Mono ficam dentro do app (`@fontsource-variable`, licença OFL), só o conjunto latino. Antes vinham do Google e, se a busca travasse, a tela ficava em branco.

## Ícones
`public/icon-512.svg` é o original; `pwa-*.png` e `apple-touch-icon.png` são gerados dele. `icon-rounded.svg` é o favicon, `badge-96x96.png` o selo da notificação no Android.

## Débitos
- Cada gravação tem dois caminhos (local e nuvem) dentro da mesma store.
- Primeira tela: 163 KB comprimidos, antes 365. O Firebase (205 KB) vem em seguida.
- `TabGrade.tsx` e `WeeklyScheduleView.tsx` (44 KB cada) ainda não foram divididos.
- `handleFirestoreError` lança erro dentro de ouvintes.
