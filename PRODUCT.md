# Product

## Platform
web

## Users
Alunos de Medicina da UNIRIO, do 1º ao 8º período. Cena típica: no celular, com pressa e 4G ruim, entre HUGG, HUSE, Gabizo e Instituto Biomédico, decidindo se dá para faltar. Uso secundário no notebook ou tablet para montar a grade e planejar viagens.

## Product Purpose
Tratar falta como orçamento. A pergunta central é: **"quanto ainda posso gastar nesta matéria?"** Sucesso é a resposta certa em até 3 segundos e o registro em um toque.

## Positioning
Já conhece o catálogo, os locais, os turnos duplos e o calendário da Medicina UNIRIO. Uma planilha ou app genérico não conhece.

## Operating Context
- PWA instalável em iOS, Android, tablet e desktop; precisa funcionar offline.
- Sem servidor próprio: front-end estático + Firebase Auth e Firestore.
- Um único administrador publica semestre, feriados e catálogo.

## Capabilities and Constraints
Existe hoje: grade, registro de falta por dia/turno/parcial, faltas programadas, "sem aula", simulador, calendário, agenda de avaliações, avisos e consenso da turma, exportação .ics, backup JSON, Wrapped básico, tema claro/escuro.
Limites: no iOS a web não agenda alarmes em segundo plano sem servidor de push; o X não aceita imagem anexada por URL.
O app é apoio à decisão. O registro oficial de frequência é o da universidade.

## Brand Commitments
- Nome: "Faltei", com F maiúsculo. No logotipo, com ponto magenta.
- Mascote: o bot azul com barbatana (`docs/MASCOTE.md`), com 5 humores: seguro, programado, atenção, crítico, sem aula.
- Paleta da UNIRIO já presente no app (azul-marinho e magenta).
- Voz: cúmplice e bem-humorada. A piada nunca esconde o número nem suaviza um risco real. Detalhes em `docs/LINGUAGEM.md`.

## Product Principles
1. **O número antes da piada.**
2. **Errar para o lado seguro:** na dúvida, avisar; nunca prometer folga que não existe.
3. **Um toque para registrar, um toque para desfazer.**
4. **A turma ajuda, mas não decide:** consenso é sugestão, com proporção visível.
5. **O histórico é do aluno:** nada some na virada de semestre.

## Accessibility & Inclusion
Meta WCAG 2.2 AA: contraste 4,5:1 em texto, alvos de 44px, teclado e leitor de tela, `prefers-reduced-motion`. Risco nunca indicado só por cor.
