# Domínio: faltas, limites e status

Fonte: `src/utils/attendance.ts` e `src/types/domain.ts`.

## Glossário
| Termo | Significado |
|---|---|
| Carga horária (CH) | Horas totais da disciplina no semestre |
| Cota / limite | CH × percentual limite (padrão 25%, editável de 1 a 99), ou um número fixo de faltas |
| Bloco | Trecho contínuo de aula em um dia e turno |
| Falta | Ausência ocorrida; consome cota |
| Programada | Ausência futura planejada; também consome cota |
| Sem aula | Aula que não ocorreu; não consome cota e **não** muda o limite |
| Turma | Todos os inscritos na mesma `disciplinaKey`, de qualquer período |
| Encontro | Um dia de aula da disciplina |

## Modos de regra
- `horas_totais`: cota única em horas.
- `diferente_por_dia`: dias com cargas desiguais; pode isolar a cota por dia.
- `por_encontros`: percentual do número de aulas, arredondado para baixo.
- `limite_fixo`: "A aula tem 2h por semana e posso faltar 3 vezes". Usa `limiteFaltas`; `horasSemanais` é só informativo.

Em `por_encontros` e `limite_fixo`, conta-se o **dia**: dois turnos perdidos no mesmo dia são uma falta. A sugestão para número de faltas é 25% dos dias de aula em 15 semanas (uma aula por semana dá 3).

**Matérias de 2h por semana:** 42 das 86 do catálogo, e em 38 a porcentagem libera 4 faltas ou mais, porque a carga está em 32h ou acima. O dono informa que normalmente são só 3. O app avisa e oferece "Usar 3 faltas", sem trocar sozinho.

## Status: uma só régua
Etiqueta, cor da barra, avisos e simulador usam o mesmo status (`utils/attendance.ts`). Não criar outro corte.

| Status | Condição |
|---|---|
| SEGURO | abaixo de 60% da cota |
| ATENÇÃO | 60% ou mais |
| CRÍTICO | 85% ou mais, ou no máximo 1 aula restante; inclui 100% exatos |
| ESTOURADO | passou da cota (ou da cota de um dia, quando isolada) |

## Problemas confirmados por teste
Todos corrigidos: 1, 6 e 7 na Fase 1; 2 a 5 na Fase A (`utils/faseA.test.ts`).

1. ~~**Limite exato vira ESTOURADO.**~~ Corrigido: 64h a 25% = 16h; com 16h usadas mostra CRÍTICO com zero restante. A UNIRIO exige 75% de presença, então 25% exatos ainda aprovam.
2. ~~**"Sem aula" encolhia a cota.**~~ Corrigido: o limite não muda (decisão do dono, 25/12/2026).
3. ~~**Sem fim de semestre.**~~ Corrigido: `utils/semestre.ts` diz por que não há aula (antes, depois, feriado, domingo).
4. ~~**Semestres se misturavam.**~~ Corrigido em `useFalteiStore`; os antigos ficam em Ajustes → Semestres anteriores.
5. ~~**Repetente bloqueado.**~~ Corrigido: só compara com o semestre vigente.
6. ~~**Toque duplo pode duplicar falta.**~~ Corrigido: o id vem de matéria + data + bloco (`utils/faltaRecord.ts`) e ações repetidas são barradas (`utils/singleFlight.ts`). Registros antigos, com id aleatório, são reaproveitados.
7. ~~**Virada do dia.**~~ Corrigido: `hooks/useTodayStr.ts` atualiza à meia-noite e ao voltar para o app.

## Casos que todo cálculo deve cobrir
Turno duplo no mesmo dia · cargas desiguais · falta parcial · feriado em dia de aula · ponto facultativo · sábado letivo · cota menor que uma aula · matéria puxada de outro período · repetente · antes, durante e depois do semestre · limite exato · uma hora acima do limite.
