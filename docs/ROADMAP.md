# Roadmap

Estados: **Aprovado** · **Proposto** · **Em andamento** · **Feito**. Só "Aprovado" pode ser construído.

| # | Protocolo | Estado | Entrega |
|---|---|---|---|
| 0 | Skills e documentação em MD | Feito | `.claude/skills`, estes arquivos |
| 1 | A2 Blindagem | Feito, aguardando merge | base estável, cálculo correto, CI |
| 2 | **Plano flagship**, 14 protocolos | Aprovado; Fase A em andamento | [protocolos/README.md](protocolos/README.md) |
| 3 | E1 Wrapped | Proposto, para o fim de 2027.1 | aba e estúdio social |

O plano flagship reorganiza os antigos D1 (protocolo 2), F1 (3 a 8, 12 a 14), S1 (9), C1 (10 e 11) e B2 (5 e 11). Os detalhes antigos foram incorporados lá.

## Fase A — Confiável (em andamento)
**Feito em 25/12/2026:** aula cancelada não muda o limite; modelo por número de faltas; uma régua de risco; textos coerentes com o número; semestre com começo e fim; semestres separados, com histórico; repetir disciplina; gravação sem espera; backup que não perde dados; banco fechado para o administrador; turma e lembrete desligados; nome "Faltei"; fontes no app; rascunhos legais.

**Falta para concluir:**
- [ ] Rodar os testes das regras do banco no CI e o dono publicar as regras.
- [ ] Primeira tela com até 180 KB (carregar o Firebase depois).
- [ ] Testes de uso automáticos em navegador; hoje foram feitos por roteiro avulso, no modo local.
- [ ] Limites de peso no CI.
- [ ] Hoje mostrar a próxima aula em feriado e o resultado por matéria no fim do semestre.
- [ ] Restauração de backup com prévia do que vai mudar.

**Proposto passar para a Fase B:** cores com nome, peças únicas e divisão dos arquivos grandes. O redesenho refaz essas mesmas telas; fazer antes seria trabalho dobrado.

## A2 — Blindagem
- Corrigir instalação e gravar lockfile; CI com tipos, testes e build.
- Corrigir os problemas 1, 6 e 7 de `DOMINIO.md`, com teste antes. O 2 depende de resposta.
- Id determinístico por matéria, data e bloco, mais trava de botão.
- Dividir o store em Grade, Faltas, Agenda e Comunidade; dividir TabHoje e TabCalendario.
- Remover PDFs públicos; unificar ícones; carregar telas secundárias sob demanda.
- Atualizar README, walkthrough e security_spec.
- **Pronto quando:** testes passam, dois toques rápidos geram uma falta, pacote inicial menor que hoje.

## Puxadas e turma (parte do B2 que ainda depende de decisão)
Turma é quem tem a mesma `disciplinaKey`, de qualquer período. Ver protocolo 11.

## E1 — Wrapped
- Aba própria, parcial ao vivo e oficial no fim; 3 skins: Midnight UNIRIO, Jaleco Editorial, Modo Sobrevivência.
- PNG 3x: Stories 9:16, WhatsApp 4:5, X 16:9 (no X, baixar a imagem e abrir o texto pronto).
- Nome das matérias e do aluno opcionais na imagem.

## Ideias a discutir (não entram sem aprovação)
- Prazos acadêmicos no calendário (inclusão, exclusão, trancamento).
- "Melhor dia para faltar" na semana.
- Alerta de prova na véspera de falta programada.
- Atalhos no ícone do app instalado.
