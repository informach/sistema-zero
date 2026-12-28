> Arquivo da edição anterior. Esta validação corresponde ao MP4 antigo. Consulte a [nova sequência de oito aulas](percurso.html) para a preparação atual.

# Programar é um bicho de sete cabeças? · Aula 4 · 28/12/2026

O arquivo para a família é `Vídeos/Sistema Zero - Estudio SVG/Pais/Transformando o vilão em aliado/Pais - Transformando o vilão em aliado - Aula 4 - Programar é um bicho de sete cabeças.mp4`. A faixa em português está no filme. O VTT fica ao lado para os reprodutores que usam legendas externas.

## Para assistir com uma família

Quando o carro passar sem a chave, pergunte “O que o carro fez que o Dedé não esperava?”. No final, experimente perguntar “Se seu filho te chamasse porque o robô travou, o que você diria?”. Observe se o adulto consegue deixar a criança mostrar o que tinha imaginado e decidir o que testar. Esse ensaio com famílias ainda está pendente.

| Início aproximado | O que acontece | Para que serve |
| --- | --- | --- |
| 00:00 | A cancela da aula 3 era de papel. Como ela vai abrir na tela? | Helena compara a decisão de levar o guarda-chuva com a de abrir a cancela. Antes de agir, o que é preciso conferir? |
| 00:49 | Dedé manda abrir quando o carro chega. Júlio passa sem pegar a chave. | Uma regra que o jogador tinha na cabeça ficou de fora da instrução. Dedé corrige e os dois testam com e sem a chave. Helena liga a lembrança da regra à memória de trabalho. |
| 02:08 | O tempo da curva permanece igual. A chave muda de lugar. | Uma comparação por vez. Os tempos são exemplos do jogo. O resultado com a chave no meio fica para a família experimentar. |
| 03:10 | Helena propõe mudar uma coisa e dar um palpite. | Na [Pista do Dedé](../index.html#4), escolha “No meio”, teste a curva e depois o túnel com a chave. Veja também o que acontece sem ela. |
| 03:41 | Debinha dá uma missão ao pai. Júlio vira um robô. | Cada seta vale uma mudança de casa. O robô já está na primeira. Na segunda rodada a pia muda para a quinta. |
| 04:54 | Helena conta os quatro passos com o público. | Uma seta acende por vez. A família acompanha o percurso e pode comparar o plano com o resultado. |
| 05:43 | Dedé precisa levar o robô até o copo. | Na borda, o tabuleiro fica parado. O adulto tem seis segundos para pensar numa pergunta antes de ouvir Júlio. Dedé identifica a seta e resolve. |
| 06:37 | Helena mostra o botão “Ver o caminho do Dedé” e indica a página 6 da [apostila](../apostila.pdf). | Na [prática](../index.html#4), avance com “Um passo”. Troque só a seta que travou e teste de novo desde o começo. No papel, siga o caminho com o dedo. |
| 06:56 | Helena retoma a pergunta do pai. | Como ajudar quando o filho pede que o adulto faça por ele ou perde o interesse? É o ponto de partida da próxima aula. |

## Revisão

* Helena, Júlio, Dedé e Debinha têm vozes próprias do MCP do ElevenLabs. As três partes usam 41 trechos. O projeto editável foi reaberto e 1.290 quadros de diálogo foram conferidos.
* O filme tem 13.125 quadros em 1920 × 1080 a 30 fps, duração de 437,50 s, vídeo H.264 e áudio AAC a 48 kHz. Volume integrado de −17,5 LUFS e pico real de −2,1 dBTP. Decodificação integral sem erro. As 162 legendas foram comparadas ao VTT e às 1.013 palavras das falas.
* A primeira transição vai de 03:39,650 a 03:42,650. Após a segunda pergunta da pia há cinco segundos de reflexão e a segunda transição, de 04:52,606 a 04:55,606. Ambas duram três segundos.
* A prática mostra a seta executada, o primeiro bloqueio e os dois tempos medidos na pista. O foco de teclado vai para o pedido de troca, deixando a direção a cargo da família. Ao reabrir, a prática preserva o resultado sem repetir o movimento. Com redução de movimento, vai direto ao resultado.
* Chrome, Firefox e WebKit passaram pelas duas atividades, retomada, reinício e conferência do player. As verificações de largura incluíram dez tamanhos entre 280 e 1.440 px. Também houve ensaio por teclado no Chrome e conferência visual das telas. Os 181 testes automatizados do curso passaram. Validação local, sem publicação.
* SHA-256 do MP4 `c95471cd12755cdf6b4068a7a1312398fa0de703d06d11e650a6b4a93bd0862d`.

## Para repetir o corte no estúdio

Os arquivos de autoria ficam em `scripts/cursos/estudio`. O script `aliado_falas4.py` usa as tomadas locais. Para refazer as receitas, rode `aliado_blocos.py` uma vez com cada argumento, na ordem `blocos`, `passo` e `olhar`. Para repetir a montagem a partir do projeto conferido, use outra pasta de saída.

```powershell
$projetos = Join-Path $HOME 'Videos/Sistema Zero - Estudio SVG/Projetos'
$unidade = Join-Path $projetos 'transformando-o-vilao-em-aliado/aula-4/2026-12-28T14-28-26-343Z-7e770b'
python -B scripts/cursos/estudio/aliado_continuo4.py $unidade PASTA_NOVA
```
