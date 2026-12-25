# Desenvolvimento

```bash
npm install
npm run dev
```

| Verificação | Comando |
|---|---|
| Tudo (igual ao CI) | `npm run check` |
| Tipos | `npm run lint` |
| Testes | `npm test` |
| Build | `npm run build` (avisa que o pacote do Firebase passa de 500 kB) |

O CI (`.github/workflows/ci.yml`) roda em todo PR e na `main`. Não há testes de interface automatizados.

## Fluxo de cada mudança
1. Escrever o teste do comportamento.
2. Rodar o app localmente e tirar prints antes e depois.
3. Só então fazer o commit, com a documentação junto.

## Testar gravações com as regras reais
As regras podem ser exercitadas no emulador do Firestore, com `firebase-tools@14` (a versão 15 exige Java 25) e `@firebase/rules-unit-testing`, em projeto `demo-*`. Nunca testar contra o projeto real.

## Teste visual
Abrir `/?autostart=1&tab=hoje|calendario|materias|simulador|grade`. Fixar o relógio dentro do semestre (ex.: 13/10/2026). Larguras: 360, 390, 768, 1024, 1280, 1440; claro e escuro; movimento normal e reduzido.

## Publicação
`firebase.json` define hospedagem estática de `dist/`, mas não referencia `firestore.rules`. O processo de publicação usado hoje não está registrado: ver perguntas em `DECISOES.md`.
