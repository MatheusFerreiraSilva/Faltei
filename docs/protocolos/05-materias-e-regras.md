# 5. Aba Matérias e regras de falta (APROVADO em 25/12/2026)

**Pergunta da tela:** quanto sobra em cada matéria?

## Hoje
Dez cartões com cerca de sete informações cada, 3,8 telas no celular. A regra fica no fim da gaveta, com nomes como "Modo 2 — Diferente por Dia".

## Lista
Uma linha por matéria: nome, saldo grande em horas, equivalente em aulas e nível da água. Ordem por risco. Matérias tranquilas ficam agrupadas. Filtros só quando houver mais de oito.

## Página da matéria
A linha se expande e vira a página: saldo, histórico em linha do tempo, próximas aulas e **regra**.

## Regra em uma frase
A maioria das matérias exige 75% de presença, então o padrão é porcentagem. Quem percebe que o número está errado, ou já sabe a conta, troca para o modelo por número de faltas.

| Modelo | Frase editável | Uso |
|---|---|---|
| **Porcentagem** (padrão) | "Posso faltar **25%** de **64h**" → 16h, ou 4 aulas de 4h | Quase todas |
| **Número de faltas** | "A aula tem **2h** por semana e posso faltar **3** vezes" | O aluno já sabe o limite |
| Porcentagem das aulas | "Posso faltar **25%** de **16 aulas**" → 4 faltas | Quando o professor conta por dia |

- No modelo por número, **cada dia de aula perdido conta 1 falta**, mesmo que só um turno.
- Ao mudar as horas semanais, o app sugere o limite: 25% de 15 semanas, arredondado para baixo. Com 2h por semana dá 3 faltas. É sugestão; vale o número digitado.
- **Matéria de 2h por semana é a mais perigosa:** o dono informa que normalmente só dá para faltar 3 vezes. O mapa 2026.2 traz 32h para muitas delas, e 25% de 32h dá 4 aulas. O editor avisa e oferece trocar para 3 com um toque.
- Teoria e prática separadas: opção dentro de Porcentagem, só quando há mais de um dia.

Antes de salvar: "Seu saldo passa de 6h para 3h". Depois: desfazer e "voltar à regra padrão".

## Uma só régua de risco
| Estado | Quando | Texto |
|---|---|---|
| Tranquilo | abaixo de 60% | "Sobram 5 aulas" |
| Atenção | 60% ou mais | "Sobram 2 aulas" |
| Crítico | 85% ou mais, ou resta no máximo 1 aula | "Só dá para faltar mais 1 aula" |
| No limite | saldo zero | "Não dá mais para faltar" |
| Passou | acima do limite | "2h acima do limite. Fale com o professor ou a secretaria" |

Os limites são os de `DOMINIO.md`; saem os cortes extras de 75 e 80%. Humor só nos dois primeiros.

## Atestado
A falta pode ser marcada como **justificada**, para o histórico, mas **continua consumindo saldo**: a PROGRAD informa que atestado médico não abona. Regime especial concedido pela universidade entra como ajuste manual, com data e motivo curto. Nunca guardar documento médico.

## Aula cancelada
**Decidido pelo dono:** não diminui o limite. É como se todos tivessem ido: não conta falta e a carga continua a mesma.

## Pronto quando
Toda combinação de regra tem teste; mudar o limite leva até três toques; nenhum texto contradiz o número.
