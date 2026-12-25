# Domínio: faltas, limites e status

Fonte: `src/utils/attendance.ts` e `src/types/domain.ts`.

## Glossário
| Termo | Significado |
|---|---|
| Carga horária (CH) | Horas totais da disciplina no semestre |
| Cota / limite | CH efetiva × percentual limite (padrão 25%, editável de 1 a 99) |
| Bloco | Trecho contínuo de aula em um dia e turno |
| Falta | Ausência ocorrida; consome cota |
| Programada | Ausência futura planejada; também consome cota |
| Sem aula | Aula que não ocorreu; não consome cota, mas hoje reduz a CH |
| Turma | Todos os inscritos na mesma `disciplinaKey`, de qualquer período |
| Encontro | Um dia de aula da disciplina |

## Modos de regra
- `horas_totais`: cota única em horas.
- `diferente_por_dia`: dias com cargas desiguais; pode isolar a cota por dia.
- `por_encontros`: cota em número de encontros, arredondada para baixo.

## Status atuais
| Status | Condição |
|---|---|
| SEGURO | abaixo de 60% da cota |
| ATENÇÃO | 60% ou mais |
| CRÍTICO | 85% ou mais, ou no máximo 1 aula restante |
| ESTOURADO | 100% ou mais |

## Problemas confirmados por teste (não corrigidos)
1. **Limite exato vira ESTOURADO.** 64h a 25% = 16h; com 16h usadas mostra estourado. A UNIRIO exige 75% de presença, então 25% exatos ainda aprovam.
2. **"Sem aula" encolhe a cota.** 64h com 12h de falta e 16h sem aula: o limite cai de 16h para 12h e o status vira ESTOURADO sem falta nova. Falta confirmar a regra da UNIRIO.
3. **Sem fim de semestre.** Após `dataFim` a aba Hoje ainda lista aulas.
4. **Semestres se misturam.** Matérias, faltas e eventos não são filtrados por `semestreId`.
5. **Repetente bloqueado.** `importPeriodo` ignora disciplina com nome igual a uma já cadastrada.
6. **Toque duplo pode duplicar falta.** O id é gerado por horário + aleatório, então dois toques antes da atualização da lista criam dois registros.
7. **Virada do dia.** `todayStr` é calculado uma vez; app aberto de um dia para o outro mostra a data antiga.

## Casos que todo cálculo deve cobrir
Turno duplo no mesmo dia · cargas desiguais · falta parcial · feriado em dia de aula · ponto facultativo · sábado letivo · cota menor que uma aula · matéria puxada de outro período · repetente · antes, durante e depois do semestre · limite exato · uma hora acima do limite.
