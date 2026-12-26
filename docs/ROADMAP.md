# Roadmap

Estados: **Aprovado** · **Proposto** · **Em andamento** · **Feito**. Só "Aprovado" pode ser construído.

| # | Protocolo | Estado | Entrega |
|---|---|---|---|
| 0 | Skills e documentação em MD | Feito | `.claude/skills`, estes arquivos |
| 1 | A2 Blindagem | Feito, aguardando merge | base estável, cálculo correto, CI |
| 2 | **Plano flagship**, 14 protocolos | Fases A, B, C e D feitas | [protocolos/README.md](protocolos/README.md) |
| 3 | [Testar a próxima grade](protocolos/15-planejar-grade.md) | **Feito em 25/12/2026**; a inscrição de 2027.1 abre em 11/01 | escolha por matéria, choque de horário e pré-requisito |
| 4 | E1 Wrapped | Proposto, para o fim de 2027.1 | aba e estúdio social |

O plano flagship reorganiza os antigos D1 (protocolo 2), F1 (3 a 8, 12 a 14), S1 (9), C1 (10 e 11) e B2 (5 e 11). Os detalhes antigos foram incorporados lá.

## Fase A — Confiável (feita em 25/12/2026)
**Feito em 25/12/2026:** aula cancelada não muda o limite; modelo por número de faltas; uma régua de risco; textos coerentes com o número; semestre com começo e fim; semestres separados, com histórico; repetir disciplina; gravação sem espera; backup que não perde dados; banco fechado para o administrador; turma e lembrete desligados; nome "Faltei"; fontes no app; rascunhos legais; Firebase carregado depois da primeira tela; próxima aula no feriado; resultado final por matéria; prévia antes de restaurar backup; testes de uso, de peso e das regras do banco no CI.

**Depende do dono:** publicar `firestore.rules` no Firebase.

**Não testado:** conta real da UNIRIO e aparelhos físicos.

## Fase B — Bonito e claro (feita em 25/12/2026)
**Feito:** desenho novo nas cinco abas, com o mascote no lugar do Cúmplice e nos ícones; registrar faltas de até três semanas atrás no Hoje; cartão e resumo da semana; página da matéria; simulador com veredito; semana desenhada; primeira grade em dois toques; animações completas ou desligadas; apresentação de 10 segundos; cena da matéria crítica; convite para instalar; tela gira; aviso de versão nova; atalhos F e Z.

**Partes dos protocolos que ficaram de fora,** para decidir se valem a pena:
| Protocolo | O que falta |
|---|---|
| 5 | Ajuste manual de regime especial (falta justificada foi recusada) |
| 6 | Deslizar para trocar o mês; datas acadêmicas em cinza; arrastar evento no computador |
| 7 | Arrastar para marcar uma viagem; "Qual o melhor dia?" |
| 8 | Tocar em um horário vazio para adicionar matéria |
| 12 | Texto do sistema a 200% não foi conferido |

**Não testado:** iPhone e Android reais, som ouvido por uma pessoa, leitor de tela e conta real da UNIRIO.

## Fase D — Inesquecível (feita em 25/12/2026)
**Feito:** filme de abertura de 86 s, narrado, em celular, tablet e computador, com música e efeitos ([ABERTURA.md](ABERTURA.md)); cenas curtas de primeira falta, matéria crítica, saldo zero, grade montada, emenda, fim e começo de semestre ([13-cenas.md](protocolos/13-cenas.md)); escolha de cenas e de som em Ajustes.

**Não testado:** iPhone e Android reais, alto-falante de celular, e se alguém que nunca viu o app o entende só pelo filme.

## Administração e auditoria (feitas em 25/12/2026)
Tela do dono ([ADMINISTRACAO.md](ADMINISTRACAO.md)) e correção do que não salvava ou parecia não salvar. **Depende do dono:** registro em `/admins` e regras publicadas.

**Feito, vindo da simulação:** aviso de horário que mudou, confirmação ao passar do limite, "Achei um erro" com pasta `erros/`, letra do aparelho e atalho de teclado, privacidade na entrada.

**Feito, a pedido do dono:** a próxima grade, o limite por número de faltas e o "Achei um erro" não se perdem mais quando o servidor recusa; ficam no aparelho e vão depois ([BACKEND.md](BACKEND.md)).

**Proposto:** compartilhar a grade em imagem, desfazer ao excluir matéria e prazos da UNIRIO no calendário ([SIMULACAO.md](SIMULACAO.md), itens 7 a 9).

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
- **Patrocínio fixo, sem rastreio** (proposto em 25/12/2026): ver [PATROCINIO.md](PATROCINIO.md).
- Prazos acadêmicos no calendário (inclusão, exclusão, trancamento).
- "Melhor dia para faltar" na semana.
- Alerta de prova na véspera de falta programada.
- Atalhos no ícone do app instalado.
