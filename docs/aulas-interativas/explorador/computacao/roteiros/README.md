# O clube das invenções · Orientações para a equipe

Curso de Computação do Explorador, 7 e 8 anos. Os planos, as falas e as orientações são material de produção. A criança participa por figuras, escuta, gestos e toques. Cada aula combina dois vídeos curtos com um bloco obrigatório de dois momentos: o primeiro momento retoma a ideia do primeiro vídeo e o segundo muda o caso, com a ideia do segundo vídeo. As aulas 10 e 11 têm um terceiro vídeo e um terceiro momento, e a aula 3 tem um terceiro momento sem vídeo novo. Nenhuma leitura ou resposta oral é obrigatória.

## Como os vídeos falam

Cada vídeo segue o mesmo molde: uma situação concreta do clube, a ideia, uma analogia quando ela ajuda, uma pergunta com pausa real e um convite. A ideia é ensinada noutro objeto (o chão do clube, a linha de giz, o elevador, o micro-ondas, a garrafinha com nome) e a atividade fica para a transferência: o vídeo não entrega a resposta do Faça você, não nomeia os controles da atividade e não dita uma sequência de testes. Cada vídeo depois do primeiro lembra o anterior em uma frase, e o último da aula termina com "Agora é a sua vez!" e a primeira ação. A única regra dita com todas as letras é o combinado de proteção da aula 12 (parar, não responder e chamar um adulto de confiança), porque ele não é uma descoberta.

Professora: Helena. O Zappy, o Dedé e a Debinha têm voz própria e falam uma frase curta em alguns clipes, no máximo um personagem por clipe; a Helena narra o resto. Cada fala já vem com as tags de voz e com `[short pause]` onde a criança aponta, faz um gesto ou responde; na gravação, essas pausas viram silêncio com a imagem parada, como manda o [storyboard](../producao-flat2d/README.md).

## Referências e progressão

O Guia de Perfis Pedagógicos, na seção Computação do Explorador, orienta a escolher o que precisa aparecer num modelo, criar instruções precisas e testá-las, usar repetição contada e repetição até uma condição, conferir verdadeiro, falso e não, e dividir um pequeno projeto. No mundo digital, distinguir aparelho e programa, relacionar entrada e saída e escolher a forma de registrar. Na cultura digital, salvar e retomar, pesquisar com um adulto e proteger a privacidade. A seção sobre inteligência artificial orienta comparar uma sugestão do computador com uma fonte acompanhada. Os apoios incluem a retomada do vídeo (o botão Rever da atividade), duas pistas e o destaque da parte a rever. A criança pode explicar apontando, falando ou montando outro exemplo. Evitar cobrança de escrita ou tempo.

O curso segue a organização das aulas do Explorador de Matemática e Educação Financeira. A biblioteca e o desafio final de Computação continuam independentes. A escola ou a família pode retomar cada ideia fora da tela com cartões, gestos e passos: a brincadeira de robô no chão, a linha de giz, a frase verdadeira ou falsa sobre a sala.

## Publicação e conferência

A sequência de importação e os objetivos estão em [curso.json](../nativo/curso.json) e [modulos.md](../nativo/modulos.md). A voz da professora está em [aulas-explorador.elevenlabs.txt](../vozes/aulas-explorador.elevenlabs.txt), as 26 partes na ordem dos manifestos e separadas por `[long pause]`. Os textos que o Zappy lê na atividade ficam em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), para a voz do Zappy. Os vídeos ainda estão planejados; a produção em flat 2D, plano a plano, está em [producao-flat2d](../producao-flat2d/README.md). Usar a identificação da parte de cada roteiro para vincular o vídeo. A história de cada momento no manifesto é a fala do vídeo sem as tags, e o `conferir.py` da produção recusa qualquer diferença entre roteiro, voz, manifesto, storyboard e `cenas.json`. A validação privada e as rotas alternativas têm testes em `packages/core/tests/aulas-explorador-computacao.test.ts`.

Comparar o mapa para dois destinos. Conferir os três caminhos de entrega e o desvio da pedra, a tira de dois e três pares e a parada sem movimento. Observar a mudança na negação, o cenário e a ação, a relação entre entrada e saída, a escolha de registro e a recuperação das duas capas. Na pesquisa, o livro traz evidência para conferir a sugestão simulada. O mural e o pedido de senha são situações fictícias. Não abrir câmera, microfone, busca ou conversa externa.

[Consultar a matriz curricular e as evidências por aula](BNCC.md).
