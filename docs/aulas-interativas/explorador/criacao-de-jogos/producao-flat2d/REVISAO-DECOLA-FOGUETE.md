# Decola, foguete! • Explorador

## Conferência do jogo

- Abra em um projeto limpo. O palco à noite ainda está iluminado. A lâmpada fica na segunda coluna da segunda linha. Abaixo ficam o pássaro e o foguete. Compare essas posições também na pergunta ilustrada.
- Com a lâmpada selecionada, ponha Começar e Acender. Mude a opção do segundo bloco para Apagar. Aperte Rodar e toque na lâmpada. Ainda fica escuro. Os dois outros personagens devem continuar reconhecíveis.
- Crie um segundo grupo para a mesma lâmpada com Ao tocar e Acender. Rode de novo. Só o toque na lâmpada devolve a luz. Selecione o pássaro e use Ao acender e Carinha. Rode de novo. O mesmo toque agora muda o rosto do pássaro. Aceite também outra expressão.
- Na segunda aula, confira a sequência no próprio foguete. Colocar Andar no pássaro e Pular no foguete não resolve o desafio. Na etapa guiada são três casas para cima, somente com a luz acesa. Na criação livre a altura pode mudar. Experimente com duas. No extra, confira se o segundo Se está no grupo do foguete, abaixo do primeiro, e se o som responde no escuro.
- Confira o projeto herdado em cada parte, a condição de verificação e a posição de cada botão. Use os dados de palco depois do primeiro teste quando aparecer a faixa de resultado.

## Aula 1

O crachá do urso dá sentido à condição. Dedé mostra o crachá e o urso entra. Na mesa, compare o desenho da mão com o da lâmpada antes de montar o grupo do pássaro. Ao prever o resultado, espere a criança responder. Veja o toque na lâmpada e, em seguida, aproxime o rosto do pássaro. A mão sai pela lateral quando um bloco vai até o terceiro grupo. No trecho de repetição a criança pode ver as quatro expressões. Ao escolher a feliz, a tela mostra o mesmo rosto do teste.

A frase “Abra a gaveta roxa, a da carinha” tem uma tomada própria na segunda parte. Mantenha a substituição e as marcas de boca. Na primeira parte, o alinhador encurtou a palavra “contar” do Zappy para sete centésimos de segundo e marcou parte da voz como silêncio. Preserve as marcas de articulação de “pode contar comigo”. Confira com som entre 5,4 e 8 segundos. Durante a fala dele, a boca da Helena permanece em repouso.

O vídeo tem 10.356 quadros a 30 fps e 136 legendas. As separações duram 3,14, 3,18 e 3,19 segundos. Volume integrado de −18,3 LUFS e pico de −2,6 dBTP. Conferidos os quatro projetos EdiSVG após extração do pacote, a articulação do Zappy e o áudio do MP4.

## Aula 2

A Helena recupera a regra do clube e mostra o espaço dentro do Se. Na pergunta sobre o pássaro, ele continua pulando enquanto a criança pensa e para quando a lâmpada acende. O Dedé propõe o pulo com a própria voz. Na última parte, compare três casas com duas. O segundo Se é opcional. Role a mesa pela área vazia, toque na borda laranja do primeiro Se e confira se o próximo entra abaixo dele. No escuro, o toque no foguete dá uma palma. Com luz, o foguete sobe. Na vez da criança, retome o projeto original de três casas e deixe o botão de envio na barra superior.

Conferidos os 83 planos, a narração integral, os três EdiSVG do ZIP e a articulação do Dedé. O MP4 tem 10.538 quadros a 30 fps, 133 legendas, volume integrado de −18,3 LUFS e pico de −2,5 dBTP. Cortes em 2min14,23s e 4min03,60s, com 3,24 e 3,20 segundos de silêncio.

## Reprodução

Use o [guia de produção](README.md) para capturar `decola-foguete`, extrair os SVGs e importar as vozes. Na raiz, execute em seguida

```powershell
python -B scripts/cursos/estudio/arte_decola_foguete.py
python -B scripts/cursos/estudio/receita_decola_foguete.py 1234567
bun test docs/aulas-interativas-tecnico/qa/decola-foguete-producao.test.ts
```

O teste compara cada ponto de toque com as áreas medidas no Estúdio. Confira também a visibilidade dos encaixes em movimento, os cortes e o áudio integral do MP4 e os diálogos dos projetos extraídos do ZIP.
