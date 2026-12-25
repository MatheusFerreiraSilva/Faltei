# 2. Semestre e dados (APROVADO em 25/12/2026; feito; falta a versão em cada registro, sem uso por enquanto)

**Muda para o aluno:** o app sabe em que momento do ano está. Em férias ele descansa; em março, começa limpo e com o histórico guardado.

## Momentos
| Momento | O que a Hoje mostra |
|---|---|
| Antes das aulas | Contagem para o início e "Montar grade" |
| Aulas | Saldo e próxima aula |
| Feriado ou dia livre | "Hoje não tem aula" e a próxima aula |
| Provas finais | Resultado final por matéria, sem botão "Faltei" |
| Férias | Resumo do semestre e data da volta |

Datas em `CALENDARIO.md`. Feriados e recessos valem em todas as telas e no simulador, que passa a explicar: "25/12 é feriado" ou "o semestre terminou em 11/12".

## Virada de semestre
**Simplificada em 25/12/2026.** O plano antigo copiava tudo para um arquivo de histórico, com confirmação em etapas. Isso criava um momento em que a virada podia falhar no meio.

Agora cada matéria já carrega o próprio semestre. Quando o dono publica 2027.1, as telas passam a mostrar só 2027.1; as matérias de 2026.2 continuam guardadas e aparecem em Ajustes → Semestres anteriores. Nada é copiado, movido ou apagado.

## Dados
- Filtrar matérias, faltas e eventos pelo semestre; hoje se misturam.
- Permitir repetir disciplina.
- Cada registro ganha versão, para o app antigo e o novo conviverem durante a atualização.
- Backup com um toque e restauração que mostra o que vai mudar antes de aplicar.
- Uso sem conta: avisar que os dados ficam só naquele aparelho e que o navegador pode apagá-los.

## Pronto quando
Testes cobrem cada momento, a virada interrompida, a matéria repetida e o feriado no dia da aula; e em 25/12 nenhuma aula aparece.
