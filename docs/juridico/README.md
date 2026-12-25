# Conformidade legal do Faltei

Levantamento de 25/12/2026, feito com apoio de IA. **Não substitui advogado.** Antes de abrir para a turma, alguém da área jurídica deve ler `TERMOS.md` e `PRIVACIDADE.md`; o núcleo de prática jurídica da universidade é um caminho gratuito a tentar.

## O que se aplica
| Norma | Por que importa | O que o app faz | Estado |
|---|---|---|---|
| [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) (Lei 13.709/2018) | O app guarda dados de outras pessoas. A exceção de uso particular (art. 4º, I) não deve ser presumida para um app aberto à turma | Aviso claro, só dados necessários, acesso, correção, cópia e exclusão | Textos e telas prontos |
| [Resolução CD/ANPD nº 2/2022](https://www.gov.br/palmares/pt-br/midias/arquivos-menu-acesso-a-informacao/legislacao/resolucao-cd-anpd-n2-2022.pdf) | Trata de agentes de pequeno porte, inclusive pessoas físicas. Dispensa encarregado, mas pede canal de contato | Canal de contato nos textos | Preenchido em 25/12/2026 |
| [Marco Civil](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm) (Lei 12.965/2014) | Regras de privacidade na internet. A guarda de registros por 6 meses (art. 15) é dirigida a pessoa jurídica com fim econômico | O app não cria registro próprio de acesso | Rever se virar empresa ou cobrar |
| [ECA Digital](https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor) (Lei 15.211/2025) | Vale para apps de provável acesso por menores; há calouros de 17 anos | Sem anúncio, sem perfil publicitário, sem contato entre usuários, tudo privado por padrão | Atendido pelo desenho; confirmar na revisão |
| Código de Defesa do Consumidor | Pode alcançar serviço gratuito | Termos claros, sem cláusula que elimine toda responsabilidade | Texto pronto |
| Direito autoral e marcas | Nome e símbolo da UNIRIO, mascote da atlética, imagens de terceiros | Aviso "não oficial"; mascote próprio; referências fora do repositório | Conferir ícone e uso do nome |
| Acessibilidade (Lei 13.146/2015 e WCAG 2.2 AA) | Referência de boa prática | Contraste, 44 px, teclado, movimento reduzido | Fase B |
| GDPR e leis de outros países | O público é uma faculdade no Rio | Os mesmos direitos cobrem o essencial | Sem ação extra |
| Normas municipais e estaduais | Não localizei exigência própria para um app gratuito como este | – | Confirmar na revisão; muda se houver empresa ou cobrança |

## Dados fora do Brasil
O Firebase é do Google e pode guardar dados fora do país. O aviso informa isso. **Conferir no console** a região do banco e aceitar os termos de tratamento de dados do Firebase.

## Lista antes de abrir para a turma
- [ ] Regras do banco publicadas e testadas: aluno A não lê aluno B, administrador não lê aluno.
- [ ] Login só com `@edu.unirio.br` confirmado e a exceção do dono.
- [ ] Verificação em duas etapas na conta Google do dono: ela abre o projeto inteiro.
- [ ] Botões "Baixar cópia" e "Apagar conta e dados" (feitos; testar com conta real).
- [x] Canal de contato nos dois textos: o do dono, informado por ele em 25/12/2026. Um e-mail só do app continua recomendado.
- [x] Aceite no primeiro acesso, com a versão registrada. Texto mudou de forma importante? Trocar `VERSAO_TERMOS` em `src/utils/acesso.ts`.
- [ ] Revisão jurídica.
- [ ] Autorização ou retirada de qualquer símbolo da UNIRIO.

## Se houver vazamento
1. Bloquear: fechar as regras do banco e trocar chaves e senhas.
2. Anotar o que aconteceu, quando, quais dados e quantas pessoas.
3. Avaliar risco e avisar a ANPD e os alunos no prazo da norma vigente (conferir no site da ANPD).
4. Corrigir, registrar a causa em `../DECISOES.md` e criar um teste para o caso.
