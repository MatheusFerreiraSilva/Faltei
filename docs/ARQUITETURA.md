# Arquitetura

React 19 + TypeScript + Vite 8 + Tailwind 4, `motion`, `lucide-react`, Firebase (Auth, Firestore com cache offline, Messaging), `vite-plugin-pwa`. Sem back-end próprio.

## Fluxo
`App.tsx` → `useFalteiStore()` (sessão, dados, gravações) → abas por props. Cálculos são funções puras em `src/utils`. Navegação por estado, com `?tab=` e `?materiaId=` na abertura; não há roteador, então o botão voltar do Android não troca de aba.

## Mapa
| Caminho | Papel |
|---|---|
| `hooks/useFalteiStore.ts` (94 KB) | Todo o estado, ouvintes do Firestore, gravações, preview local, notificações |
| `components/TabHoje.tsx` (60 KB) | Aulas do dia, registro, avisos |
| `components/TabCalendario.tsx` (58 KB) | Mês, semana, agenda, eventos |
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

## Débitos
- Cada gravação tem dois caminhos (local e nuvem) dentro do mesmo hook.
- Pacote inicial: cerca de 396 KB comprimidos (187 app + 210 Firebase).
- `public/assets/aistudio/` publica dois PDFs (~512 KB) sem uso.
- `handleFirestoreError` lança erro dentro de ouvintes e escreve o e-mail do usuário no console.
