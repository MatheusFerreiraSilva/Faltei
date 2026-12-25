# 9. Login e privacidade (CONSTRUÍDO em 25/12/2026; falta testar com conta real e publicar as regras)

**Muda para o aluno:** entra com a conta da UNIRIO em um toque e sabe quem vê o quê: só ele.

## Entrada
1. **"Entrar com a conta UNIRIO"** abre o Google já pedindo `@edu.unirio.br`.
2. Conta de outro domínio recebe explicação e o botão "Trocar conta".
3. **Reserva:** e-mail institucional e senha, com confirmação por e-mail obrigatória, para o caso de a universidade bloquear o acesso pelo Google.
4. **"Usar sem conta"** continua, só naquele aparelho, com opção de levar os dados para a conta depois. Serve ao calouro sem e-mail ativo.

A tela de login fica com o mascote, uma frase e dois botões. O simulador e os números fictícios saem.

**Primeiro passo:** testar uma conta `@edu.unirio.br` real. Se a universidade bloquear aplicativos externos, a reserva vira a entrada principal.

## Quem entra
| Conta | Acesso |
|---|---|
| `@edu.unirio.br` confirmada | Aluno |
| Gmail do dono, única exceção | Administrador: semestre, catálogo e correções |
| Qualquer outra | Recusada, com explicação |

O endereço do dono não se escreve em documentos: o repositório é público. **O administrador não vê faltas, matérias nem agenda de ninguém.**

## Regra que vale de verdade
O domínio e o e-mail confirmado são exigidos **nas regras do banco**; a tela só facilita. Ordem: publicar o app compatível, vincular contas antigas, depois ligar a regra. Hoje só o dono usa o app, então não há contas antigas para migrar.

## Privacidade
- **Administrador deixa de ler** perfis, matérias, faltas, agenda e avisos dos alunos. Feito na Fase A em `firestore.rules`; vale depois de publicado.
- **Limite honesto:** quem tem a senha do projeto no Firebase consegue abrir o banco pelo console do Google. O app e as regras não impedem isso. O aviso de privacidade diz isso, e o dono se compromete a não consultar.
- Administrador identificado por registro no banco, e não por e-mail escrito em repositório público.
- **Apagar conta e dados** em Ajustes, com confirmação e opção de baixar antes. Hoje só o administrador consegue.
- Aviso de privacidade em linguagem simples: o que é guardado, para quê, por quanto tempo e como apagar. Revisão por alguém da área jurídica antes de abrir para a turma.
- Deixar claro que o app **não é oficial da UNIRIO**, e que a frequência oficial é a da universidade.

## Textos legais
Termos, aviso de privacidade e conformidade ficam em `docs/juridico/`. No primeiro acesso, o aluno lê um resumo e abre o texto completo antes de criar a conta; a versão aceita fica registrada.

## Proteção
Chave web restrita ao endereço do app, App Check contra uso automático e testes das regras no CI: aluno A nunca lê o aluno B.

## Ações do dono
Dizer onde o app está publicado, publicar as regras e restringir a chave no console.

## Pronto quando
Testes de regra provam o isolamento, e o login funciona em iPhone e Android reais, no navegador e instalado.
