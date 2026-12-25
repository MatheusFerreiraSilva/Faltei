# Pausa de 25/12/2026: onde a Fase D parou

Pausa pedida pelo dono para liberar a memória do computador. Apagar este arquivo quando a fase for para a `main`.

**Branch:** `fase/d-abertura`. A `main` ainda está na Fase C.

## Pronto
- Filme de 86 s com voz, música e efeitos sonoros, nas três versões (`ABERTURA.md`).
- Cenas curtas e escolhas em Ajustes (`protocolos/13-cenas.md`).
- Apresentação de 10 segundos trocada pelo filme.
- Documentos já escritos como se a fase estivesse concluída.

## Testes
- Tipos e compilação sem erro na versão final. Primeira tela: 136 KB (limite 180).
- 42 testes de uso: a última rodada chegou ao 42º sem nenhuma falha listada, mas foi interrompida antes do resumo. **Não conta como aprovada.**
- 67 testes de unidade passaram antes do último ajuste nas cenas; repetir.

## Falta, nesta ordem
1. Rodar de novo `npm test`, `npm run build` e os 42 testes de uso (cerca de 2,5 min, dois navegadores).
2. Montar os prints das cenas em `prints-fase-d/` (pasta local) e mostrar ao dono, com o filme novo (`prototipo/abertura.html`, já gerado com os efeitos).
3. Atualizar a `main` e conferir o CI no GitHub.
4. O dono ouvir os efeitos e testar em iPhone e Android reais.
