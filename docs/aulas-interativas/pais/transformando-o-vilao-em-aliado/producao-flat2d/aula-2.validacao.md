> Arquivo da edição anterior. Esta validação corresponde ao MP4 antigo. Consulte a [nova sequência de oito aulas](percurso.html) para a preparação atual.

# Assistir, jogar ou criar? · Aula 2 · 28/12/2026

O arquivo para assistir é `Vídeos/Sistema Zero - Estudio SVG/Pais/Transformando o vilão em aliado/Pais - Transformando o vilão em aliado - Aula 2 - Assistir, jogar ou criar.mp4`. A cópia local tem legendas selecionáveis em português. O VTT ao lado é a mesma legenda. A aula ainda não foi publicada.

## O que observar com a família

Depois de assistir, pergunte “O que o Júlio fez que ajudou o Dedé a ter outra ideia?”. Espere a resposta antes de mencionar a chave. A pessoa consegue dar outro exemplo de como acompanhar o filho e deixar a decisão com ele?

| Início | O que acontece | O que observar |
| --- | --- | --- |
| 00:00 | Dedé vê a corrida e depois assume o controle do carro amarelo. | O que ele pode decidir na curva que não podia decidir ao assistir? |
| 01:37 | Debinha segue o manual. Aí chega um cavalo que ocupa dois espaços. | O que ela precisa lembrar enquanto muda a cerca? Em casa, quando a criança precisa esperar a vez de falar ou mudar de plano? |
| 04:13 | Dedé desenha uma pista. Júlio conta que usaria o túnel toda vez. Dedé inventa uma regra para a chave. | O que mudaria se Júlio tivesse sugerido a chave logo de cara? A comparação entre os trajetos fica para a aula 4. |
| 06:35 | Zappy pergunta se vai dar tempo. Helena divide os mesmos 30 minutos entre jogar e experimentar a pista. | O que caberia na rotina dessa família? Vale desenhar no papel, guardar para outro dia ou começar por outro interesse. |

## Da aula à prática

- Na [aula 1](../index.html#1), o adulto escolhe uma atividade ilustrada e uma preocupação. A devolutiva reúne as duas escolhas, sugere uma pergunta e indica a página 3 da [apostila](../apostila.pdf). A cena volta na última aula.
- Na [aula 2](../index.html#2), o desenho do manual indica a peça 2. Quando o cavalo muda, o adulto toca nas próprias peças e testa sua ideia. Com duas aberturas separadas, ainda há uma peça de cerca no caminho. Os pares 1 e 2, 2 e 3 ou 3 e 4 permitem a passagem e o fechamento da porteira.
- Helena indica a atividade e a alternativa em papel na página 4. Na última parte, ela convida a abrir “Como eu posso participar?”. O guia dá exemplos de como entrar na conversa e de quando esperar.

## Conferência local

| Ponto | Resultado |
| --- | --- |
| Filme | 13.882 quadros a 30 fps, 1920 × 1080, H.264, 462,733 s. Quatro partes, cinco pausas para pensar e três intervalos de 3 s entre partes. |
| Som | AAC a 48 kHz. Volume integrado de −17,6 LUFS e pico real de −2 dBTP. Silêncios entre as falas das partes a partir de 96,146 s, 252,483 s e 393,745 s. |
| Diálogos | Helena conduz a explicação. Júlio, Dedé, Debinha e Zappy falam com as próprias vozes. Editável reaberto e 1.270 quadros dos diálogos conferidos. |
| Legendas e arquivo | 173 entradas em português e 1.134 palavras. Texto comparado com o VTT, decodificação integral sem erros e cópia conferida por SHA-256. |
| Práticas | Conferidas as 25 combinações da primeira prática e as 16 configurações da cerca sem manual. As sete atividades passaram em Chrome, Firefox e WebKit em dez tamanhos de tela, com testes de toque, reinício, registro e retomada. Nas aulas 1 e 2, também foram testados o teclado e a preferência por movimento reduzido. |
| Plataforma | Sete manifestos conferidos com as regras de participação do player nos três navegadores. Os 181 testes dos cursos de pais passaram. Falta observar a compreensão com famílias e testar no ambiente de homologação. |

SHA-256 do MP4 `084e578685bad6736e8d6600ab3c9cfbf6476a7473b45b004e7c6d314a8e80ed`.

## Retomar a edição

As quatro receitas ficam em `art/aulas/receitas/transformando-o-vilao-em-aliado`. O script `scripts/cursos/estudio/aliado_falas2.py` usa as tomadas locais do MCP do ElevenLabs. O script `aliado_pista.py` atualiza as partes 1, 2 e 4 e os desenhos da pista. A animação da parte 3 é editada diretamente em `video-a2-criar.json`.

Para refazer o corte contínuo a partir da montagem local já conferida, execute na raiz do projeto e informe uma pasta de saída nova.

```powershell
$projetos = Join-Path $HOME 'Videos/Sistema Zero - Estudio SVG/Projetos'
$unidade = Join-Path $projetos 'transformando-o-vilao-em-aliado/aula-2/2026-12-28T12-33-55-269Z-21e0b9'
python -B scripts/cursos/estudio/aliado_continuo2.py $unidade PASTA_NOVA
```
