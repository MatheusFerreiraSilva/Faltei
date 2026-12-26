# Administração (feita em 25/12/2026)

Aberta em Ajustes → Administração. Só aparece para a conta do dono; o endereço não se escreve aqui porque o repositório é público.

| Função | O que faz |
|---|---|
| Situação | Diz se o semestre acabou, se o catálogo é do semestre certo, horários que batem no mesmo período e matérias sem sala |
| Erros avisados | Pasta com data, tipo e matéria. Resolver exige escrever a correção e confirmar que conferiu; só o resolvido pode ser apagado, e o banco também cobra. Baixa os abertos para `../erros/` |
| Recado para todos | Uma mensagem de até 240 letras no alto do Hoje, com data para sumir. Só para quem entra com conta |
| Datas do semestre | Primeira e última aula, dias sem aula |
| Abrir o próximo semestre | Datas sugeridas por `CALENDARIO.md`; matérias do arquivo oficial (JSON ou CSV) ou as atuais, como previsão. Pede confirmação |
| Catálogo | Procurar, corrigir, criar, tirar matéria e baixar cópia. Mudou dia, hora ou sala: quem já tem a matéria vê o antes e o depois no Hoje e escolhe. O limite e as faltas não mudam |

**O que não faz, de propósito:** ver, contar ou apagar alunos, matérias, faltas ou agenda. O banco recusa.

## Quem é
Registro em `/admins/{uid}` + e-mail confirmado + **conta que não seja da UNIRIO**. Conta institucional é sempre de aluno, mesmo com registro. Vale na tela e em `firestore.rules`, com teste. Passo a passo para ligar: `DADOS-E-SEGURANCA.md`.

## Erros antigos corrigidos junto
- As regras recusavam trocar o semestre atual por outro: 2027.1 não abriria.
- Ao entrar, o administrador podia ter as correções do catálogo trocadas pelo original, se o número de matérias tivesse mudado.
- Publicar apagava o catálogo antigo antes de gravar o novo. Agora grava primeiro.
- O arquivo importado perdia as salas.

## Para testar no computador
`http://localhost:3000/?autostart=1&admin=1`, só no modo de desenvolvimento e com dados locais. No app publicado esse endereço não faz nada (há teste).
Código: `components/admin/`, `utils/administracao.ts`, `stores/useAvisoGeral.ts`.
