# Linguagem do app

Como o Faltei fala. Português do Brasil, do jeito que um colega de turma explicaria. Os textos legais seguem outro registro (`juridico/`), e a narração da abertura está em `ABERTURA.md`.

## Voz
**Cúmplice e direta.** O app está do lado do aluno e, por isso, não esconde risco.

| Situação | Tom |
|---|---|
| Folga | Leve, pode brincar |
| Atenção | Simples, com o número na frente |
| Crítico e no limite | Seco, sem piada |
| Passou do limite | Sem piada e sem bronca: o que houve e com quem falar |
| Erro do app | Assume, diz o que aconteceu com os dados e o que fazer |

Nunca comemorar uma falta nem brincar com reprovação.

## Regras de escrita
1. **O número vem primeiro.** "8 horas", depois a explicação.
2. **Frase curta, com verbo.** "Dá para faltar mais 4 aulas", e não "Saldo disponível: 4".
3. **Fala com "você" ou no imperativo.** "Escolha seu período."
4. **Sem gênero de quem usa.** "Que bom que você voltou", e não "Bem-vindo de volta".
5. **Botão diz o que acontece:** "Marcar essas faltas", "Substituir". Evitar "OK" e "Confirmar".
6. **Uma ação, um nome.** Se o botão diz "Salvar regra", o aviso diz "Regra salva".
7. **Sem termo técnico:** nada de sincronizar, servidor, cache ou token quando houver outro jeito.
8. **Só promete o que faz.** Lembrete com o app fechado não existe, então não é citado.
9. **O app não explica o próprio desenho.** Se precisa de legenda, o desenho está errado.
10. **Maiúscula só no início da frase** e em nomes próprios. Sem ponto final em botão, etiqueta e aviso curto.

## Vocabulário
| Usar | Não usar | Por quê |
|---|---|---|
| matéria | disciplina, componente | É como o aluno fala. "Disciplina" fica na Administração |
| falta | ausência | Idem |
| dá para faltar, sobram | cota, margem | "Cota" só no código |
| limite | teto | – |
| não teve aula | cancelamento | Não gasta nem muda o limite |
| vou faltar | falta programada | "Programada" só como etiqueta |
| próxima grade | planejamento | O código chama de plano |
| cópia | backup | Falta acertar os erros de arquivo inválido, em `utils/backup.ts`, que ainda dizem "backup" |
| sem conta | preview, modo local | – |

O nome é **Faltei**, com F maiúsculo. O ponto magenta é só do logotipo.

## Números e datas
- Vírgula decimal e unidade colada: "7,5h". Singular e plural certos: "1 aula", "2 aulas".
- Número e unidade não se separam na quebra de linha (`\u00a0`).
- Datas como "terça, 18 de novembro"; no espaço curto, "18/11".
- Hora como "13:30".

## Frases do saldo
Saem todas de `src/utils/situacao.ts`. Mudou lá, mudou no app inteiro.

| Estado | Frase |
|---|---|
| Folga e atenção | Dá para faltar mais 4 aulas |
| Dias com cargas diferentes | Dá para faltar até mais 3 aulas, das mais curtas |
| Resta uma | Só dá para faltar mais 1 aula |
| Sobra menos que uma aula | Não cabe mais uma aula inteira |
| Zero | Não dá mais para faltar |
| Passou | Acima do limite. Fale com o professor ou a secretaria |
| Fim do semestre | Terminou dentro do limite, com 8h de sobra |

## Avisos e erros
Aviso de sucesso é curto e, se mudou o saldo, traz "Desfazer". Erro responde três coisas: **o que não deu, o que houve com os dados e o que fazer.**

| Situação | Texto |
|---|---|
| Sem internet | Sem internet. Pode usar: enviamos quando voltar. |
| Falhou e voltou atrás | Não deu para salvar a última mudança, e ela foi desfeita. Tente de novo. |
| Guardado por recusa do banco | Salvo neste aparelho. Vai para a sua conta quando o servidor aceitar. |
| Erro avisado, ainda não enviado | Aviso guardado. Ele vai sozinho quando o servidor aceitar. |
| Ação que não deu certo | Não deu para excluir. Tente de novo. |
| Precisa de internet | Apagar a conta precisa de internet. |

Nunca mostrar código de erro nem mensagem em inglês do Firebase.

## Telas vazias e perguntas
- Tela vazia diz o próximo passo e traz o botão: "Sua grade está em branco" → "Montar grade".
- Pergunta antes de apagar diz o que some e se dá para voltar: "Não dá para desfazer."
- Passar do limite pede confirmação com o número, mas não proíbe.

## Quem usa leitor de tela
- Botão de ícone tem nome: "Ajustes", "Fechar".
- O saldo é lido por extenso: "8 horas", e não algarismo por algarismo.
- A cor nunca fala sozinha: todo risco tem texto.
