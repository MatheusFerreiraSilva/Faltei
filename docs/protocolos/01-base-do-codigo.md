# 1. Base do código (APROVADO em 25/12/2026; feito, menos os itens 3, 4 e 5, propostos para a Fase B; contraste e tamanho de controle no CI também ficam para lá)

**Muda para o aluno:** abre mais rápido, responde na hora e não trava com 4G ruim.

## Hoje
- `App.tsx` repassa dezenas de propriedades às telas; `TabGrade.tsx`, `WeeklyScheduleView.tsx` e `CondensedAgendaView.tsx` têm entre 800 e 1.000 linhas.
- Cores escritas à mão em centenas de lugares (`#0E1A59` aparece mais de 360 vezes), o que torna qualquer mudança visual lenta e arriscada.
- Firebase é mais da metade do código inicial: 202 de cerca de 365 KB comprimidos.
- Testes cobrem cálculo; nenhum abre a tela e registra uma falta.

## Fazer
1. **Gravar sem esperar:** a tela confirma na hora; a sincronização segue ao fundo, com um ponto discreto "a enviar" e nova tentativa automática. Erro definitivo desfaz e explica.
2. **Mostrar antes de baixar:** a última situação salva aparece na hora; Firebase carrega em seguida.
3. **Cores, espaços e tamanhos com nome** (tokens), em um só arquivo. Claro e escuro deixam de ser duplicados em cada botão.
4. **Peças únicas:** botão, cartão, gaveta, seletor, aviso com desfazer. Tela nova só usa peças existentes.
5. **Arquivos por assunto:** `telas/`, `componentes/`, `dados/`, `calculo/`. Nenhum componente acima de 300 linhas.
6. **Fontes servidas pelo app,** só os pesos usados; hoje vêm do Google.
7. **Testes de uso** em navegador real: registrar, desfazer, sem internet, virar o semestre, claro e escuro, quatro tamanhos.
8. **CI barra** aumento de peso, falha de contraste e controle pequeno.
9. **Erros sem dados pessoais:** hoje o registro de erro inclui o e-mail do aluno no console.

## Não fazer
Trocar de framework, criar servidor próprio ou reescrever o cálculo.

## Pronto quando
- Registrar falta responde em até 100 ms, também sem internet, e sincroniza ao voltar.
- Primeira tela com até 180 KB e em até 2 s em 4G simulado.
- Os 33 testes atuais passam sem alteração.
