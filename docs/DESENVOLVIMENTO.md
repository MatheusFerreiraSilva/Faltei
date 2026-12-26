# Desenvolvimento

```bash
npm install
npm run dev
```

| Verificação | Comando |
|---|---|
| Tipos, testes e build | `npm run check` |
| Tipos | `npm run lint` |
| Testes | `npm test` |
| Build | `npm run build` (avisa que o pacote do Firebase passa de 500 kB) |
| Peso da primeira tela (até 180 KB) | `node uso-teste/peso.mjs`, depois do build |
| Uso no navegador | `npm install --no-save @playwright/test@1`, `npm run build`, `npx playwright test` |
| Regras do banco | ver abaixo; exige Java 25 |
| Imagens do README | `node docs/imagens/gerar.mjs`, depois do build |
| Ícones | `npm install --no-save sharp`, `node docs/imagens/icones.mjs` |

Sem o Chrome instalado, a variável `NAVEGADOR` aponta outro executável (no computador do dono, o Brave). `@playwright/test`, `firebase-tools` e `@firebase/rules-unit-testing` ficam fora do `package.json` para não pesar na instalação do app no Google AI Studio.

O CI (`.github/workflows/ci.yml`) roda em todo envio, com três trabalhos: verificar, regras do banco e uso no navegador.

## Fluxo de cada mudança
1. Escrever o teste do comportamento.
2. Rodar o app localmente e tirar prints antes e depois.
3. Só então fazer o commit, com a documentação junto.

## Testar gravações com as regras reais
`regras-teste/firestore.test.mjs` roda no emulador do Firestore, em projeto `demo-*`, com `firebase-tools@16` e Java 25. O comando está no topo do arquivo; o computador do dono só tem Java 8, então roda no CI. Nunca testar contra o projeto real.

## Testar com conta conectada
`uso-teste/conta.spec.mjs` usa um Firebase de mentira (`uso-teste/nuvem-falsa/`): uma aluna conectada e um banco no navegador que recusa como as regras antigas ou aceita como as novas. O Playwright compila essa versão sozinho, na porta 4174, em `node_modules/.nuvem-falsa`. Ela nunca é publicada.

Toda gravação nova ganha um roteiro ali. `regras-teste/regras-antigas.rules` é a versão de antes da Fase C, com endereço de exemplo, para o CI provar que a imitação recusa o mesmo que ela.

## Teste visual
Abrir `/?autostart=1&tab=hoje|calendario|materias|simulador|grade`. Fixar o relógio dentro do semestre (ex.: 13/10/2026). Larguras: 360, 390, 768, 1024, 1280, 1440; claro e escuro; movimento normal e reduzido.

## Publicação
`firebase.json` define hospedagem estática de `dist/`, mas não referencia `firestore.rules`. O processo de publicação usado hoje não está registrado: ver perguntas em `DECISOES.md`.
