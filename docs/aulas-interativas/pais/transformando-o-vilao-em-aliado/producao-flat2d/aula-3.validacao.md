> Arquivo da edição anterior. Esta validação corresponde ao MP4 antigo. Consulte a [nova sequência de oito aulas](percurso.html) para a preparação atual.

# De onde veio essa ideia e por onde começar? · Aula 3 · 28/12/2026

Vídeo para avaliação local em `Vídeos/Sistema Zero - Estudio SVG/Pais/Transformando o vilão em aliado/Pais - Transformando o vilão em aliado - Aula 3 - De onde veio essa ideia e por onde começar.mp4`. As legendas em português podem ser ativadas no reprodutor. Uma cópia em VTT fica junto ao MP4.

## Para assistir com uma família

Depois do vídeo, pergunte “O que o Júlio fez quando o Dedé não quis mostrar a pista?” e “Como a conversa foi parar no trabalho do pai?”. Observe se o adulto consegue lembrar de um interesse do próprio filho e de uma oportunidade de ouvir ou olhar junto. Uma resposta curta e um gesto também podem ser suficientes.

| Início | Cena | O que ela mostra |
| --- | --- | --- |
| 00:00 | Helena relembra o primeiro jogo e a palestra do André. | O interesse que já existia em casa deu ao filho algo que ele quis mostrar e ensinar. Helena conta a história em primeira pessoa. |
| 01:27 | Júlio pede um dinossauro emprestado. Debinha decide esconder o filhote. | Antes de esconder, ela imagina o que o pai pode ver e pede que ele vire de costas. Helena explica o planejamento a partir dessa decisão. |
| 02:19 | Dedé aponta a chave e o túnel. | O pai mostra que entendeu o gesto ao mover o carrinho. Em outro momento, aceita que o filho prefere continuar com os amigos. |
| 03:30 | Outro dia, Dedé chama o pai. Uma cancela de papel impede a passagem sem a chave. | Uma seta criada pelo filho lembra ao pai um problema que teve no trabalho. Agora é o filho que faz uma pergunta. |
| 05:12 | Helena convida para [Um assunto em comum](../index.html#3) e para a página 5 da [apostila](../apostila.pdf). | Na prática, o pai escolhe uma fala, lê uma possível resposta do filho e escolhe como continuar. Em casa, a proposta é lembrar de um detalhe para retomar a conversa. |
| 05:40 | Dedé levanta a cancela com a mão. | Quando a pista for para a tela, como o computador vai saber se o carro pegou a chave? A aula 4 começa com essa pergunta. |

## Revisão da prática

Há cinco situações e 22 caminhos de conversa. Comece com o Léo. Ao escolher “E aí, ganharam?”, observe em quem o filho volta a falar. Experimente outra continuação. Depois, escolha uma das quatro cenas por idade. O adulto pode rever as escolhas sem receber nota.

A atividade usa as cores do Família, os personagens e as fontes da plataforma. O toque revela a continuação após o ajuste de altura do quadro. Os botões mantêm o foco e as escolhas têm marcação visual além da cor. A troca de cena apaga a continuação anterior. Conferidos toque, teclado, preferência por movimento reduzido, reinício e retomada. Os testes locais não substituem a observação com famílias.

## Arquivo conferido

- Filme de 359,30 s, com 10.779 quadros em 1920 × 1080 a 30 fps. Vídeo H.264 e áudio AAC a 48 kHz, com −17,5 LUFS integrados e pico real de −2,1 dBTP.
- A primeira pergunta termina em 01:19,686. Há seis segundos para lembrar de uma cena da família e três segundos para a passagem de parte. A voz retorna em 01:28,686. Entre a segunda e a terceira parte, a pausa vai de 03:29,214 a 03:32,214. As outras duas reflexões têm cinco e seis segundos.
- Decodificação integral sem erros. As 130 legendas selecionáveis foram comparadas ao VTT e às 874 palavras do roteiro. Projeto editável reaberto e 1.610 quadros de diálogos verificados.
- SHA-256 do filme `af171466c594b1bebc9d66687c1fff51870708c9a1195872e43c88ef43c24d51`.

## Retomar a montagem

Os arquivos de autoria ficam em `scripts/cursos/estudio`. O script `aliado_falas3.py` usa tomadas locais do MCP do ElevenLabs. Para atualizar as receitas, rode `aliado_conversa.py` uma vez por parte com os argumentos `historia`, `reconhece` e `mundo`. Use a mesma curva, o túnel e o desvio da aula 2. O pino da cancela está fixo em (1035, 458). Só apresente a cancela depois da passagem de dia.

Para repetir o corte a partir da unidade conferida, use uma pasta de saída nova.

```powershell
$projetos = Join-Path $HOME 'Videos/Sistema Zero - Estudio SVG/Projetos'
$unidade = Join-Path $projetos 'transformando-o-vilao-em-aliado/aula-3/2026-12-28T13-32-14-794Z-ed82ed'
python -B scripts/cursos/estudio/aliado_continuo3.py $unidade PASTA_NOVA
```
