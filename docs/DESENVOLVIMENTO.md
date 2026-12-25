# Desenvolvimento

```bash
npm install --legacy-peer-deps
npm run dev
```
`--legacy-peer-deps` é necessário hoje: `esbuild ^0.25` conflita com o Vite 8, que pede `^0.27 || ^0.28`. Não há lockfile.

| Verificação | Comando | Estado em 25/12/2026 |
|---|---|---|
| Tipos | `npx tsc --noEmit` | passa |
| Testes | `npx tsx --test src/utils/*.test.ts` | 21 passam |
| Build | `npm run build` | passa, com aviso de pacote grande |

Não há CI, testes de interface nem script `test`.

## Teste visual
Abrir `/?autostart=1&tab=hoje|calendario|materias|simulador|grade`. Fixar o relógio dentro do semestre (ex.: 13/10/2026). Larguras: 360, 390, 768, 1024, 1280, 1440; claro e escuro; movimento normal e reduzido.

## Publicação
`firebase.json` define hospedagem estática de `dist/`, mas não referencia `firestore.rules`. O processo de publicação usado hoje não está registrado: ver perguntas em `DECISOES.md`.
