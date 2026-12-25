# Botões

Cada função tem uma cor, um desenho e uma palavra, iguais nas sete faixas.

## Quando usar

- **Usar:** Amarelo segue. Verde termina. Azul tenta de novo. Branco é a outra escolha. Marinho chama um adulto. Vermelho tira ou para. No projeto da aula, Verificar projeto e Enviar meu projeto são azuis, porque os vídeos gravados mostram assim. No Estúdio, Rodar é verde com a bandeira e fica junto do jogo na Faísca e no Explorador; do Construtor em diante é azul com o triângulo e fica na barra. Parar é vermelho e Compartilhar é amarelo nas sete faixas.
- **Não usar:** Dois botões amarelos na mesma tela, cor diferente para a mesma função, vermelho para recomeçar.

## Como é

- **Partes:** Desenho, palavra e degrau. O principal da tela é o tamanho grande.
- **Texto:** Verbo primeiro, até três palavras: Começar, Continuar, Conferir, Pronto!, Tentar de novo, Agora não.
- **Para todos usarem:** Desligado continua com letra legível. Ocupado mostra a palavra da ação ("Guardando") e não muda de largura.

## O que muda por faixa

Só o tamanho, o canto e o degrau. "Chamar um adulto" existe na Faísca e no Explorador; do Construtor em diante só aparece quando algo está fechado, e não aparece do Arquiteto em diante.

## No código

- **Peça:** `Botao`, em `packages/ui/src/kids/botao.tsx`. A cor vem do `papel`: seguir, terminar, denovo, projeto, adulto, tirar e outro
- **Substitui:** `--ex`, `--co`, `--in`, `aq-botao`, `sz-btn-gradient`, `.sz-tool-pill`, BotaoC, Botao3 e os botões próprios das bibliotecas
