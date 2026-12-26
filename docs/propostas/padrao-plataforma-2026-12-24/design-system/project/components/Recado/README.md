# Recado de vazio, erro e fechado

Ocupa o lugar do que não apareceu e diz o próximo passo.

## Quando usar

- **Usar:** Nada para mostrar, não abriu, ainda trancado, sem internet. Se só um pedaço falhou, o recado fica no lugar do pedaço.
- **Não usar:** Aviso de canto para falha: ele some antes de a criança entender.

## Como é

- **Partes:** Zappy, título, uma frase, um botão.
- **Texto:** Diz o que houve e que está tudo guardado: "O Mural não abriu agora." Sem "Ops!", sem "erro" e sem emoji.
- **Para todos usarem:** A falha é anunciada. O vazio não interrompe.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma coluna, com Ouvir e "Chamar um adulto". |
| Explorador | Zappy ao lado do texto, com Ouvir e "Chamar um adulto". |
| Construtor | Igual ao Explorador; o segundo botão é Voltar. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Cartão menor, sem Ouvir. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `Recado`, em `packages/ui/src/kids/avisos.tsx`. Falha no Kids: `PaginaNaoVeio` e `NaoAbriu` (`moldura/nao-abriu.tsx`), com "Tentar de novo" e uma outra saída
- **Substitui:** KidsRecado, KidsEmptyState, os `kids-locked-*`, FaiscaVazio, FaiscaNaoAbriu, HomeRetry e os textos soltos
