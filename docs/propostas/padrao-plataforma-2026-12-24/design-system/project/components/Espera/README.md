# Espera

Mostra que algo está abrindo e o que é.

## Quando usar

- **Usar:** Ao abrir atividade, jogo, ferramenta e pedaço de página.
- **Não usar:** Texto sozinho no meio da tela. Duas esperas diferentes, uma depois da outra.

## Como é

- **Partes:** A moldura da tela que vai abrir, já com o Voltar funcionando, e a cena no meio.
- **Texto:** Diz o que abre: "Abrindo o jogo". Depois de 8 segundos: "Está demorando um pouco", com um botão.
- **Para todos usarem:** Só aparece se demorar mais de 0,4 segundo, para não piscar.

## O que muda por faixa

Cena com o Zappy até o Inventor. Do Arquiteto em diante, cartão com o Zappy menor e uma linha que anda.

## No código

- **Peça:** `Espera` e `EsperaCurta`, em `packages/ui/src/kids/avisos.tsx`. No Kids, `moldura/esperas.tsx`; para a página inteira, `moldura/pagina-chegando.tsx`
- **Substitui:** Todas as telas que só têm um texto e o esqueleto cinza
