# Aula 2 · Uma versão que funciona para todos

Objetivo observável: Comparar custo de busca e qualidade de uso sob condições equivalentes. · BNCC: EM13CO03 · EM13CO06 · EM13CO15 · Faça você: Escolher a busca mais barata para achar o sensor 16 e contar as consultas; depois, escolher a versão do painel e um teste justo pelo critério combinado.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-2.md). Voz da professora: [aulas-visionario.elevenlabs.txt](../vozes/aulas-visionario.elevenlabs.txt). Alcance na BNCC: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).

## Clipe computacao-visionario-a02-p01 · Metade de cada vez

Duração estimada: 69 s (pela fala) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-dede`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Saiu a lista de aprovados do vestibular,” | conjunto | Sala da casa do Dedé: ele no sofá com o celular, a Debinha ao lado com o notebook; na tela, uma lista longa de nomes em ordem alfabética, sem nenhum nome legível. | Helena `apresentar`; Dedé `apresentar`; Debinha `repouso` | sala | situar |
| 2 | “Ele foi descendo do primeiro nome, um por um.” | detalhe | Uma seta desce linha a linha desde o topo da lista; um contador ao lado sobe 1, 2, 3 e depois acelera; o Dedé afunda no sofá. | Dedé `surpresa` | lista | o jeito lento |
| 3 | “Isso é busca sequencial:” | médio da professora | Helena ao lado da lista, com a etiqueta "sequencial" sobre a seta e o contador parado em "até 1000". | Helena `apresentar` | lista | nomear o primeiro método |
| 4 | “Abriu a lista no meio, viu um nome com M,” | detalhe | A lista vira uma faixa vertical em escala fixa; uma seta cai no meio, numa letra M grande, sem nome. | Debinha `apontar-d`, câmera parada na faixa | faixa | o meio |
| 5 | “descartou a primeira metade de uma vez.” | detalhe | A metade de A a M se desprende e fica esmaecida, com textura de rascunho; a metade de baixo continua acesa. | Helena `apresentar` | metade acesa | descartar metade |
| 6 | “Isso é busca binária,” | médio da professora | Helena ao lado da faixa, com a etiqueta "binária" sobre a seta; um cadeado de "em ordem" aparece no alto da faixa. | Helena `apresentar` | faixa | nomear o segundo método |
| 7 | “Com mil nomes, quantas consultas, no máximo, até sobrar um só?” | detalhe | A faixa inteira acesa, com o número 1000 no alto e uma fileira de casinhas vazias de consulta embaixo; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | estimar o custo |
| 8 | “Dez. A cada consulta, sobra no máximo metade da lista.” | detalhe | O 1000 vira 500, 250, 125 e segue caindo até 1, enquanto dez casinhas de consulta acendem uma a uma. | Helena `contar-dedos`; Dedé `comemorar` | faixa | confirmar o aquecimento |
| 9 | “Quando ordenar antes compensa, e quando não compensa?” | comparação | Lado a lado: uma pilha de nomes embaralhados com uma ampulheta de "ordenar" e, ao lado, a faixa em ordem com as dez consultas; nenhum lado é marcado. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | pesar o custo de ordenar |
| 10 | “Guarde essa ideia,” | médio da professora | Corte para a sala de projetos: Helena volta ao primeiro plano; na tela grande, uma fileira de sensores numerados, virados para baixo. | Helena `apresentar` | tela | passar a vez |

**Termina em:** a pilha embaralhada e a faixa em ordem lado a lado e, ao fundo, os sensores da horta virados para baixo; Helena em escuta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`; cenário `sala-do-dede`; objetos `lista-de-aprovados`, `busca-sequencial`, `meio-da-lista`, `metade-descartada`, `dez-consultas`, `custo-de-ordenar`, `sensores-em-ordem`.

## Clipe computacao-visionario-a02-p02 · Rápido para quem?

Duração estimada: 68 s (pela fala) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-de-projetos`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O cursinho popular em que a Debinha é voluntária” | conjunto | Sala de projetos: a Debinha com um crachá de voluntária do cursinho popular, na bancada; à esquerda, um notebook; no meio, um celular antigo, os dois com o mesmo site de inscrição. | Helena `apresentar`; Debinha `apresentar`; Dedé `repouso` | sala | situar |
| 2 | “A primeira abre em 2 segundos; a segunda, em 3.” | comparação | Duas barras de tempo na mesma escala, uma com 2 segundos e outra com 3, sob os dois aparelhos. | Helena `contar-dedos`, câmera parada nas barras | aparelhos | os dados |
| 3 | “a segunda num celular antigo, no 4G do ponto de ônibus.” | comparação | Sob o notebook aparece um ícone de wi-fi da escola; sob o celular, um ícone de 4G e um ponto de ônibus em miniatura. | Debinha `apontar-d` | barras | o teste desigual |
| 4 | “Além da versão, o que mudou entre os testes?” | comparação | Os dois aparelhos, as duas redes e as duas barras lado a lado; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Debinha `pensar`, boca em repouso | tudo | reconhecer o teste injusto |
| 5 | “O aparelho e a rede também mudaram.” | comparação | Um contorno passa pela versão, pelo aparelho e pela rede de cada lado: três diferenças marcadas. | Helena `contar-dedos` e `joinha-baixo`; Debinha `surpresa` | barras | confirmar o aquecimento |
| 6 | “Para avaliar software, você fixa os critérios antes e muda uma coisa só.” | detalhe | No quadro da direita da bancada, uma ficha de critérios com dois espaços em branco, presa antes dos aparelhos; os dois aparelhos ficam iguais e só o site muda. | Helena `apresentar` | aparelhos | nomear a ideia |
| 7 | “Na versão rápida, a data de nascimento se escolhe voltando o calendário mês a mês.” | detalhe | Na tela da versão rápida, um calendário pequeno; uma seta de voltar o mês é tocada sem parar, e os anos descem um por um. | Dedé `pensar` | versão lenta | a tarefa |
| 8 | “Duzentos toques e eu ainda nem cheguei em 2009!” | próximo | O Dedé fala, com o polegar cansado sobre a tela; o calendário, ainda longe de 2009, continua parado. | Dedé `falando`; Debinha `pensar` | barras | humor |
| 9 | “O Dedé desistiu.” | detalhe | O calendário para antes de 2009; o Dedé larga o celular na bancada e cruza os braços. | Dedé `surpresa` | barras | a consequência |
| 10 | “Por que o tempo de abertura não basta” | comparação | As duas versões lado a lado, com as barras de tempo e o calendário parado em 2009; nenhuma é marcada. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | justificar o critério |
| 11 | “Agora é a sua vez:” | médio da professora | Helena volta ao primeiro plano; na tela grande, a fileira de sensores virados para baixo e duas versões do painel da horta, sem resultado. | Helena `apresentar` | tela | passar a vez |

**Voz do Dedé:** “Duzentos toques e eu ainda nem cheguei em 2009!” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** as duas versões lado a lado sem veredito e, ao fundo, os sensores virados e as duas versões do painel da horta; Helena em escuta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`; cenário `sala-de-projetos`; objetos `site-do-cursinho`, `versao-rapida`, `versao-lenta`, `teste-desigual`, `criterios-antes`, `calendario-mes-a-mes`, `painel-em-dois-aparelhos`.
