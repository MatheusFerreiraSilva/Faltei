# 10. Lembretes (REDUZIDO E CONSTRUÍDO em 25/12/2026)

**Decisão do dono:** nada de plano pago. Fica só a etapa 1, exportar para a agenda do aparelho; a etapa 2 está descartada. O app deixa de prometer aviso às 20h30, e os controles desse aviso saem na Fase B. O texto abaixo registra a ideia original.

**Mudaria para o aluno:** o aviso chega mesmo com o app fechado, e só quando importa.

**Como ficou:** Calendário → "Levar para a agenda do celular". Provas avisam na véspera; aulas, 30 minutos antes, sem feriados nem aulas canceladas. Código em `src/utils/exportarAgenda.ts`. Falta abrir o arquivo em um iPhone e um Android reais.

## Quais
| Aviso | Quando |
|---|---|
| Resumo da noite | 20h30, só se amanhã houver aula de matéria crítica, prova ou falta programada |
| Registro do dia | Fim da última aula: "Foi a todas hoje?" Opcional, desligado |
| Mudança de estado | Matéria virou crítica |

No máximo um por dia. Horário e tipos em Ajustes. A tela bloqueada não mostra nome de matéria se o aluno preferir.

## Duas etapas
1. **Sem custo:** exportar provas e aulas para a agenda do aparelho, com alarme. Funciona em todos.
2. **Aviso de verdade:** uma tarefa agendada no Firebase envia os avisos. Exige o plano Blaze, com cartão cadastrado. A tarefa em si cabe na [cota gratuita de três por conta](https://firebase.google.com/docs/functions/schedule-functions); criar alerta de gasto antes de ligar.

No iPhone, avisos só chegam com o [app instalado na tela de início, a partir do iOS 16.4](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). O app explica isso antes de pedir permissão.

A permissão só é pedida depois de um toque do aluno. Enquanto a etapa 2 não existir, o app não promete avisar às 20h30.

## Pronto quando
O aviso chega com o app fechado em um iPhone e em um Android reais, sem duplicar.
