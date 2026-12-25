# faltei.

Orçamento de faltas para a Medicina da UNIRIO: quanto ainda dá para faltar em cada matéria, sem reprovar por presença. Do 1º ao 8º período e optativas. Catálogo atual: **2026.2**.

## O que faz
- **Hoje:** aulas do dia, saldo e registro de falta por dia, turno ou parcial.
- **Calendário:** mês, grade semanal e entregas & provas.
- **Matérias:** cota usada e restante, com regra ajustável por matéria.
- **Simulador:** impacto de uma viagem ou emenda de feriado.
- **Turma:** avisos coletivos e consenso de "sem aula".
- **PWA:** instala no celular e abre sem internet.

## Rodar
```bash
npm install
npm run dev
```
Abre em `http://localhost:3000`. Com `/?autostart=1` entra com dados de exemplo, sem conta.

## Verificar
```bash
npm run check
```
Roda tipos, testes e build, os mesmos passos do CI em cada pull request.

## Como é feito
Aplicativo estático em React, TypeScript e Vite, com Firebase (login, Firestore e notificações). Não há servidor próprio. As regras de acesso estão em `firestore.rules` e só valem depois de publicadas no Firebase.

Documentação: comece por [`CLAUDE.md`](CLAUDE.md), que indexa a pasta [`docs/`](docs).
