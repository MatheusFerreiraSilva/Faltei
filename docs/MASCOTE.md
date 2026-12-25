# Mascote

**Estado:** visual escolhido pelo dono em 25/12/2026. Aprovado para substituir o Cúmplice e o ícone; entra no app na Fase B. Já aparece no README (`docs/imagens/`).

## Quem é
Um bot simples com barbatana de tubarão: corpo azul acetinado, barbatana larga com a ponta magenta e dois olhos brancos. Sem boca, dentes, guelras ou nadadeiras. A emoção vem só dos olhos e do corpo.

**Por que assim:** o dono recusou o desenho plano com boca e bochechas ("mascote barato") e as versões com cara de ilustração. Quer estética de bot de IA, simples, tendência 2027. Também descartou a versão de vidro.

**Não é o tubarão da atlética** e não pode lembrá-lo. Quem fez os estudos não viu o desenho oficial; a comparação cabe ao dono.

## Arquivos
Na pasta local `Faltei App/assets/mascote`, fora do repositório até a aprovação.

| Arquivo | Uso |
|---|---|
| `frente.webp` (720 px, 32 KB) | Corpo de frente, sem olhos, fundo transparente |
| `lado.webp` (900 px, 36 KB) | Corpo de lado, sem olhos, para nadar |
| `frente.png`, `lado.png` | Mesmos recortes no tamanho original |
| `originais/` | Imagens baixadas do Google Flow, em 2K |
| `estudo.html` | Estudo animado; abre direto no navegador |
| `demo-10s.html` | Demo de 10 segundos com som; ver `MOTION.md` |

## Medidas
Imagem de frente recortada: 1255 × 1508. Centro dos olhos: (342, 942) e (912, 942). Olho em repouso: 154 × 270.

## Humores
Os mesmos cinco do Cúmplice atual (`CumpliceIcon.tsx`). O humor sempre aparece também em texto.

| Humor | Olhos | Fundo | Corpo |
|---|---|---|---|
| Folga (`seguro`) | Pílulas em pé | `#BFE3D0` | Respira devagar |
| Programado | Arcos para baixo, tranquilos | `#B9C4FF` | Respira devagar |
| Atenção | Um semicerrado, outro aberto | `#FFD27A` | Respira devagar |
| Crítico | Redondos e grandes | `#FF8FC4` | Olhos tremem de leve |
| Sem aula | Arcos para cima, contentes | `#BFE3D0` | Respira devagar |

## Papel no app (proposta)
**Ele passa a ser o Cúmplice**, no lugar do rosto atual, em vez de o app ter dois personagens. Já tem os mesmos humores e a mesma função. Se aprovado, o ícone do app também muda.

## Como não usar
- Não dar boca, sobrancelha, braço, roupa ou acessório.
- Não colocar sobre azul-escuro: ele some. Usar fundo claro ou as cores de humor.
- Não pôr no caminho do registro de falta.
- Não deformar além da respiração e do pulo, nem trocar a cor do corpo.
- Não animar por vídeo gerado: gasta créditos e não reage ao aluno.

## Como gerar novas poses
Google Flow, projeto **Faltei**, Nano Banana 3, raciocínio alto, 2K, 1:1. Em 25/12/2026 custava 0 créditos.

1. Abrir a imagem do mascote e usar **Editar**, nunca começar do zero: é o que mantém o personagem igual.
2. Começar com "Keep this exact character, material, colours and lighting" e dizer só o que muda.
3. Pedir sem olhos, sem sombra e com fundo branco liso, para recortar.
4. Recortar com `recortar.cjs` (mesma pasta; precisa do pacote `sharp`) e guardar o original.

Texto que definiu o personagem: *soft-3D satin matte royal blue #3448B5 body, smooth rounded squircle, one real shark dorsal fin with a wide base swept to the right, convex front edge, concave rear edge, fin tip fading into magenta #EC1580, lower body fading into navy #0E1A59, only two white vertical pill eyes, no mouth*.
