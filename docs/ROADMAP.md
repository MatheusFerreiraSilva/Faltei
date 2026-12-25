# Roadmap

Estados: **Aprovado** · **Proposto** · **Em andamento** · **Feito**. Só "Aprovado" pode ser construído.

| # | Protocolo | Estado | Entrega |
|---|---|---|---|
| 0 | Skills e documentação em MD | Feito | `.claude/skills`, estes arquivos |
| 1 | A2 Blindagem | Feito, aguardando merge | base estável, cálculo correto, CI |
| 2 | D1 Ciclo semestral + calendário 2027 | Proposto | virada sem perda |
| 3 | S1 Login institucional e privacidade | Proposto | acesso `@edu.unirio.br` |
| 4 | F1 Interface flagship | Proposto | redesenho, movimento, responsivo |
| 5 | B2 Turma, puxadas e abonos | Proposto | regra real de turma e abono |
| 6 | C1 Radar 2.0 e lembretes | Proposto | proporção, desfazer, .ics com alarme |
| 7 | E1 Wrapped | Proposto | aba e estúdio social |

A2, B2, C1, D1 e E1 vêm do roadmap do dono. S1 vem do pedido de login institucional. F1 vem do pedido de redesenho. A ordem original era A2, B2 + C1, E1, D1; a proposta adianta D1 porque 2026.2 já terminou e 2027.1 começa em 01/03.

## A2 — Blindagem
- Corrigir instalação e gravar lockfile; CI com tipos, testes e build.
- Corrigir os problemas 1, 6 e 7 de `DOMINIO.md`, com teste antes. O 2 depende de resposta.
- Id determinístico por matéria, data e bloco, mais trava de botão.
- Dividir o store em Grade, Faltas, Agenda e Comunidade; dividir TabHoje e TabCalendario.
- Remover PDFs públicos; unificar ícones; carregar telas secundárias sob demanda.
- Atualizar README, walkthrough e security_spec.
- **Pronto quando:** testes passam, dois toques rápidos geram uma falta, pacote inicial menor que hoje.

## D1 — Ciclo semestral
- Semestres 2027.1 e 2027.2 com datas de `CALENDARIO.md`; estados antes, durante, provas finais e recesso.
- Filtrar tudo por `semestreId`; permitir repetente.
- "Encerrar semestre": confirma, grava retrato imutável em `/users/{uid}/historico_semestres/{semestreId}`, só depois troca a grade.
- Arquivo consultável no perfil.
- **Pronto quando:** interromper no meio não perde dado; 2026.2 segue consultável.

## S1 — Login e privacidade
- Google com conta `@edu.unirio.br`, exigido nas regras; exceção do admin.
- Decidir destino das contas atuais de outros domínios antes de ativar.
- Excluir conta e dados; aviso de privacidade.

## F1 — Interface flagship
Protocolo completo, com etapas: `PROTOCOLO-DESIGN.md`.
- Tokens 60/30/10 com contraste AA; tipografia mínima de 12px; alvos de 44px.
- Hoje: saldo e próxima aula no topo, uma ação principal por aula, resto em gaveta, desfazer.
- Celular com dock; tablet em duas colunas; desktop com barra lateral e painel de detalhe.
- Movimento conforme `MOTION.md`.
- Entrega em 6 etapas, começando por um protótipo fora do app.
- **Pronto quando:** conferido nas larguras de `DESENVOLVIMENTO.md`, claro/escuro e movimento reduzido.

## B2 — Turma, puxadas e abonos
- Turma = mesma `disciplinaKey`; matéria de qualquer período; aviso de choque de horário.
- Registro `abonada` com motivo (atestado, congresso, outro) e situação: **pendente consome cota; deferida não consome**.
- Guardar só o motivo, nunca documento médico.

## C1 — Radar 2.0 e lembretes
- "4 de 28 alunos"; com poucos inscritos, mostrar que a amostra é pequena.
- "Professor apareceu" e desfazer voto; votar exige inscrição.
- .ics com alarme de 12h antes; checagem ao reabrir o app.

## E1 — Wrapped
- Aba própria, parcial ao vivo e oficial no fim; 3 skins: Midnight UNIRIO, Jaleco Editorial, Modo Sobrevivência.
- PNG 3x: Stories 9:16, WhatsApp 4:5, X 16:9 (no X, baixar a imagem e abrir o texto pronto).
- Nome das matérias e do aluno opcionais na imagem.

## Ideias a discutir (não entram sem aprovação)
- Prazos acadêmicos no calendário (inclusão, exclusão, trancamento).
- "Melhor dia para faltar" na semana.
- Alerta de prova na véspera de falta programada.
- Atalhos no ícone do app instalado.
