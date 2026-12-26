<p align="center">
  <img src="docs/imagens/capa.jpg" alt="Faltei. Quanto ainda dá para faltar, matéria por matéria. O mascote, um bot azul com barbatana, ao lado de duas telas do app." width="100%">
</p>

<p align="center">
  <strong>O orçamento de faltas da Medicina UNIRIO.</strong><br>
  Você registra a falta em um toque. O Faltei diz quanto ainda sobra antes de reprovar por presença.
</p>

<p align="center">
  <a href="https://github.com/MatheusFerreiraSilva/Faltei/actions/workflows/ci.yml"><img src="https://github.com/MatheusFerreiraSilva/Faltei/actions/workflows/ci.yml/badge.svg?branch=main" alt="Situação dos testes"></a>
</p>

<p align="center">
  <a href="#o-app">O app</a> ·
  <a href="#como-o-saldo-é-calculado">O cálculo</a> ·
  <a href="#suas-faltas-são-só-suas">Privacidade</a> ·
  <a href="#qualidade">Qualidade</a> ·
  <a href="#rodar">Rodar</a>
</p>

---

## O app

A UNIRIO exige 75% de presença. O resto é um orçamento, e cada matéria tem o seu. O Faltei faz uma coisa só: mostra esse saldo, sempre certo.

<table>
  <tr>
    <td width="25%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/imagens/hoje-escuro.png"><img src="docs/imagens/hoje-claro.png" alt="Aba Hoje com a aula do dia e o botão Faltei"></picture></td>
    <td width="25%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/imagens/materias-escuro.png"><img src="docs/imagens/materias-claro.png" alt="Aba Matérias com o saldo de cada disciplina"></picture></td>
    <td width="25%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/imagens/regra-escuro.png"><img src="docs/imagens/regra-claro.png" alt="Edição da regra: a aula tem 2 horas por semana e posso faltar 3 vezes"></picture></td>
    <td width="25%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/imagens/simulador-escuro.png"><img src="docs/imagens/simulador-claro.png" alt="Simulador respondendo se dá para emendar quatro dias"></picture></td>
  </tr>
  <tr>
    <td valign="top"><strong>Hoje</strong><br>As aulas do dia. Faltou, tocou, pronto.</td>
    <td valign="top"><strong>Matérias</strong><br>A mais perto do limite vem primeiro.</td>
    <td valign="top"><strong>Regra</strong><br>Uma frase, com os números que você muda.</td>
    <td valign="top"><strong>Simulador</strong><br>"Posso emendar?", antes de comprar a passagem.</td>
  </tr>
</table>

E também: calendário com provas e entregas, grade semanal, histórico de semestres anteriores, tema claro e escuro, e o catálogo de 2026.2 com 86 disciplinas, do 1º ao 8º período e optativas.

## Como o saldo é calculado

| Modelo | Você define | Exemplo |
|---|---|---|
| **Porcentagem** (padrão) | quanto pode faltar da carga horária | 25% de 64h dá 16h |
| **Número de faltas** | quantas vezes pode faltar | 2h por semana, 3 faltas |
| **Porcentagem das aulas** | quanto pode faltar do total de aulas | 25% de 16 aulas dá 4 |

- Aula cancelada não gasta nem encolhe o limite.
- Feriado, recesso e férias não contam.
- Usar o limite exato ainda aprova. O alerta vem antes.

Todas as regras, com os casos difíceis, estão em [`docs/DOMINIO.md`](docs/DOMINIO.md).

## Suas faltas são só suas

As regras do banco deixam cada conta ler apenas os próprios dados. **Nem o administrador tem exceção.** Um teste automático tenta entrar na conta de outra pessoa como colega, como administrador e como visitante, e só passa se os três forem barrados.

Sem anúncios e sem venda de dados. Dá para usar sem conta, com tudo salvo só no aparelho. Mais em [`docs/DADOS-E-SEGURANCA.md`](docs/DADOS-E-SEGURANCA.md).

## Qualidade

Conferido a cada envio:

| | |
|---|---|
| **Cálculo** | 83 testes de limite, semestre, feriado, simulador e backup |
| **Uso real** | 59 roteiros no navegador, de 360 a 1440 px, claro e escuro |
| **Sem internet** | abre, registra e guarda a falta offline |
| **Servidor recusou** | o que você montou fica no aparelho e vai depois |
| **Velocidade** | código da primeira tela travado em até 180 KB comprimidos |
| **Isolamento** | regras do Firestore testadas no emulador oficial |

## Rodar

Precisa do Node.js 22 ou mais novo.

```bash
npm install
npm run dev
```

Abra `http://localhost:3000/?autostart=1` para entrar com dados de exemplo, sem conta.

```bash
npm run check
```

Confere tipos, testes e build. Os testes no navegador e os das regras estão em [`docs/DESENVOLVIMENTO.md`](docs/DESENVOLVIMENTO.md).

## Por dentro

React 19, TypeScript, Vite e Tailwind, com Firebase para login e dados. É um app web que se instala no celular, sem servidor próprio.

```
src/
  utils/        cálculo puro: faltas, semestre, regras, backup
  stores/       dados de cada assunto, no aparelho e na nuvem
  components/   telas
  lib/          Firebase e gravação sem espera
docs/           regras, decisões e plano do produto
```

O projeto é guiado por documentos: comece por [`docs/README.md`](docs/README.md). O que vem a seguir está em [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

<sub>Projeto independente de um estudante. Não é oficial nem tem vínculo com a UNIRIO. O número que vale é o da universidade: confira com o professor ou a secretaria antes de decidir faltar.</sub>
