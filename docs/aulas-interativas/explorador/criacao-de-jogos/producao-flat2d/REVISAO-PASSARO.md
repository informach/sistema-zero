# Cadê o pássaro? · Explorador

## Revisão de 27/12/2026

A primeira aula ensina que cada personagem precisa do próprio programa. Na segunda, a criança faz o pássaro sumir, esperar, voltar e mudar de expressão. O jogo da abertura volta para a mesma casa. No projeto com o desafio extra, o pássaro anda uma casa antes de aparecer. Não antecipe o desafio na abertura.

Conferi os cinco passos no Estúdio por toque, o jogo pronto e o quiz com acerto e erro. A bandeira verde inicia a demonstração no computador e no tablet. Ao passar do jogo pronto para a criação, o Estúdio já pode mostrar o selo Rodando. A instrução de Rodar serve para testar o que acabou de mudar.

## Aula 1 · Cada personagem tem uma resposta

- Helena abre em plano médio e o Zappy responde com a própria voz. O Dedé aponta a placa do sapato e a Debinha aponta a da mão. Só a criança da placa tocada se mexe. A resposta fica para depois do tempo de pensar.
- A mão toca na bandeira, no cachorro e no pássaro. O cachorro toca o som de bichinho e o pássaro pula. A sombra permanece no chão.
- O contorno da escolha do personagem é azul. A gaveta Quando é amarela. A criança vê o som padrão de palmas, a abertura do menu, a escolha do bichinho e a mudança da figura no bloco. Ela pode escolher outro som.
- O primeiro toque no pássaro ainda não faz nada. A câmera mostra a figura do cachorro no único grupo da mesa. A mão seleciona o pássaro, monta outro Ao tocar com Pular e testa um personagem de cada vez. A retomada refaz os toques até Verificar projeto.
- O teste `cade-passaro-producao.test.ts` compara os pontos dos toques com as caixas dos controles no Estúdio. A câmera pode aproximar um botão, mantendo sua posição em relação aos controles vizinhos.
- Para preparar a voz em outro computador, use as falas atuais e confira as marcas de cada nova tomada. Em `receita_cade_passaro.py`, os ajustes estão vinculados ao áudio que foi ouvido. A frase da gaveta rosa tem uma regravação da própria Helena. A fala de Zappy substitui o trecho da guia.
- O efeito de bichinho agora tem ganho explícito. Antes de juntar as partes, `conferir-mix.ts` compara a voz isolada com o MP4. Ouça mesmo assim os toques em velocidade normal, inclusive quando a mão toca no cachorro durante a palavra “cachorro”.

Para revisar a aula editável recebida, abra o arquivo EdiAula com a pasta de mídia ao lado. São três cenas EdiSVG vinculadas. A prévia de 24/12 deve permanecer fora da pasta de entrega.

A versão de entrega tem 4 min 31,8 s, 8.154 quadros a 30 fps e 100 legendas. Os cortes ficam em 00:50,77 e 02:56,60. Os silêncios medidos são de 3,20 s e 3,21 s. Ouvi o MP4 completo e conferi a troca de vozes em velocidade reduzida. O pacote foi reaberto para conferir os três projetos e a articulação do Zappy.

## Aula 2 · O esconderijo do pássaro

- O pássaro some quando a criança aperta Rodar. Primeiro ele fica escondido. Com Esperar e Aparecer, volta ao palco. A criança vê a diferença entre Pouco e Bastante e escolhe uma expressão. A Debinha reage com voz própria e cara de susto.
- O desafio de mudar de casa é opcional. No Estúdio, tocar em Andar adiciona o bloco no fim. A câmera acompanha a mão arrastando o bloco pelos pezinhos até o espaço entre Esperar e Aparecer. O exemplo vai uma casa para a direita. A criança pode escolher outra direção. Na retomada, a demonstração volta ao jogo sem o extra.
- No manifesto, Sumir e a volta depois da espera valem para o pássaro. Esconder o cachorro não conta. Andar depois de aparecer ou voltar para a mesma casa não cumpre o extra. O teste de paridade compara essas regras com o motor da Cena Viva.
- Para refazer as cenas, capture o Estúdio com `captura-explorador.mjs cade-o-passaro` e confira as posições com `cade-passaro-producao.test.ts`. Use as partes 4 a 6 de `receita_cade_passaro.py`. Na última, os planos repetidos compartilham as mesmas peças editáveis. Confira o “não” da primeira parte e a troca da Helena com a Debinha na última sempre que trocar a gravação.
- Ouvi o MP4 inteiro e conferi os cortes e a articulação. São 5 min 44,30 s, 10.329 quadros a 30 fps e 130 legendas. Os cortes ficam em 01:46,20 e 03:18,83, com silêncios de 3,20 s e 3,19 s. O projeto EdiAula referencia três cenas EdiSVG.
