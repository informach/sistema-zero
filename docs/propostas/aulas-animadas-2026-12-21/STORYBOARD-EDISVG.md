# Storyboard para produção no EdiSVG

Contrato único dos storyboards das aulas animadas em flat 2D, para todos os cursos e faixas. A direção visual e pedagógica está na [proposta](index.html); este arquivo diz como ela vira cena. Revisto em 22/12/2026, junto com a segunda revisão dos três cursos da Faísca.

**Vale para todas as faixas.** O Zappy, o Dedé e a Debinha falam com a própria voz da Faísca ao Visionário (decisão de 22/12/2026, aplicada primeiro na Faísca e depois do Explorador ao Visionário). No Realizador, quem fala além da Helena e do Zappy são o André e a Débora, as versões adultas do Dedé e da Debinha, com a mesma regra e com mais parcimônia: para 18 anos ou mais, personagem só quando ajuda.

## O que cada storyboard precisa respeitar

Quatro referências, nesta ordem. Se duas parecerem brigar, a de cima decide.

1. **Guia de Perfis Pedagógicos**, na faixa do curso: o que cabe na idade, quanto apoio, que tipo de participação.
2. **BNCC**: cada aula declara as habilidades que trabalha de verdade. Educação Infantil e 1º ano na Faísca. Computação usa o complemento de Computação. Uma habilidade só entra se a criança faz o que o verbo dela pede, no vídeo ou no Faça você.
3. **Olimpíada do curso**, quando houver: Matemática liga cada aula ao Canguru e à OBMEP; Educação financeira, à OLITEF. Se a idade ainda não pode participar, o texto diz "preparação de base", sem prometer prova.
4. **Proposta de aulas animadas**: linguagem da faixa, anatomia da unidade, câmera, som e personagens.

O alcance de cada habilidade e o que fica para depois ficam num documento por faixa. O da Faísca é [ALINHAMENTO.md](../../aulas-interativas/faisca/ALINHAMENTO.md).

## Onde fica

Cada curso tem a pasta `producao-flat2d/` ao lado dos roteiros:

```
docs/aulas-interativas/<faixa>/<curso>/producao-flat2d/
  README.md                 # elenco, cenários, objetos e diagramas do curso (o acervo a desenhar)
  REVIEW.md                 # review pedagógico do curso e o que foi corrigido
  aula-XX.storyboard.md     # um arquivo por aula, com todos os clipes dela
  cenas.json                # contrato de cena de todos os clipes, para montar no EdiSVG
  conferir.py               # a conferência do curso
```

A fala continua na fonte do curso (roteiro, `curso.json` ou gerador). O storyboard nunca reescreve a fala: ele cita a fala exata e prende cada evento visual a uma frase dela.

## A linguagem de cada faixa

| Idade | Linguagem | Como a cena conta |
| --- | --- | --- |
| 5 a 10 anos (Faísca, Explorador, Construtor) | Descobrir fazendo | Personagens, objetos grandes, gestos e lugares conhecidos. Na Faísca a fala basta; se houver palavra, é uma só, junto do objeto. |
| 11 a 17 anos (Inventor, Arquiteto, Visionário) | Laboratório de ideias | Hipótese, comparação, gráfico e diagrama. Humor breve. |
| 18 anos ou mais (Realizador) | Entender para aplicar | Situação real, dado, decisão e aplicação. Personagem só quando ajuda. |

## A anatomia de um clipe

Todo clipe percorre estes cinco momentos, numa ideia só:

1. **Questão.** Uma situação concreta com um pequeno problema. A professora abre a questão.
2. **Observação.** O olhar é levado ao que importa. O resto fica parado.
3. **Transformação.** Uma mudança por vez, com o antes e o depois à vista.
4. **Síntese.** A ideia dita numa frase curta, com o resultado parado.
5. **Vez de quem assiste.** Pergunta, lugar vazio, gesto ou escolha. O clipe termina aqui.

A coluna **Função** do storyboard diz qual desses papéis a linha cumpre. Um clipe sem o momento 5 está incompleto.

- O vídeo explica a ideia e passa a vez. Nunca mostrar a resposta do Faça você, os controles da atividade ou a ordem dos testes.
- A duração nasce da fala e das pausas. Não se corta explicação para caber num tempo.
- Procedimento na plataforma usa a tela de verdade: captura do site ou peças extraídas do editor em SVG, com as posições medidas nele, como o [Estúdio da Cena Viva](../../aulas-interativas/faisca/criacao-de-jogos/producao-flat2d/README.md). Interface inventada ou redesenhada de memória não entra.
- Vídeo de montagem mostra o gesto e para antes do resultado. A criança testa e descobre.

## Regras de cena

- Quadro 1920 × 1080, 30 FPS. Área segura: x 84–1836, y 92–1008. A faixa y 922–1022 fica livre para a legenda do player.
- Sem logo, nome do curso, número da aula ou da parte no quadro. Isso é da página.
- Texto dentro da cena: no mínimo 56 px e até seis palavras por rótulo. Na Faísca, números grandes, objetos e símbolos no lugar de palavras.
- **Uma prioridade visual por momento.** Quando algo muda, o resto fica parado.
- **Ao revelar um resultado, gestos e fundo param.** O resultado fica parado tempo suficiente para ser comparado, pelo menos 2 s antes da próxima mudança.
- Cor nunca é a única pista: forma, posição ou rótulo acompanham.
- Analogias e quadros de humor são desenhados em vetor, no mesmo traço, com 2 a 3 s. Nada de imagem gerada.

### Câmera

- Na apresentação pessoal, começar em plano médio com o rosto no centro e o aceno inteiro. Abrir o quadro para o convidado. Na retomada de outra parte, priorizar o exemplo que a criança precisa reconhecer.
- Registrar o alvo e a frase que motiva cada troca. Confrontar a receita com o storyboard no [guia de revisão por fala](../../../scripts/cursos/estudio/CAMERA.md). Quando dois momentos usam o mesmo plano, conferir qual gesto ou destaque conduz a atenção.

- Plano conjunto antes do detalhe. Depois do detalhe, voltar ao conjunto para situar.
- Câmera parada em contagem, comparação, leitura e procedimento. Sem zoom contínuo.
- O olhar da professora antecipa o lugar, o gesto confirma, e só então o conteúdo muda.

### Pausa de participação

Quando a fala pede que alguém aponte, conte, faça um gesto ou responda, o storyboard marca **pausa de N s**. **A pausa é da fala, e nem sempre da animação** (decisão de 23/12/2026). Ninguém fala e nada se revela antes do fim, mas os personagens continuam vivos: na Faísca, o Dedé e a Debinha são companheiros de brincadeira.

| Situação | O que os personagens fazem |
| --- | --- |
| Bater palmas | Batem junto, com o som na batida. |
| Levantar os braços | Fazem o movimento junto com a criança. |
| Dançar ou repetir um gesto | Acompanham no mesmo ritmo. |
| Contar objetos | Apontam e destacam cada objeto na vez dele. |
| Descobrir uma resposta | Esperam com cara de expectativa, sem olhar, apontar ou destacar a resposta. |
| Realizar uma atividade | Mostram com clareza o gesto necessário. |

Na pausa de brincar, o evento leva `junto` no `cenas.json`: o gesto da criança é o mesmo que ela vê, no mesmo ritmo, com contagem na tela quando há número. Na pausa de descobrir, só cabem piscar, olhar para a câmera, `pensar`, `e-agora` (mãos abertas) e as expressões. O movimento nunca aponta para a resposta.

### Som

- Efeito sonoro só confirma uma mudança que já aconteceu. Nunca adianta nem entrega a resposta.
- Música baixa só na abertura e no fecho. Nunca nas pausas.
- Só articula a boca quem está falando.
- A legenda é revista depois do áudio pronto.

## Elenco

- **Professora: Helena, em todas as faixas.** Entra no começo, sai quando o conteúdo precisa da tela inteira (a voz continua) e volta para passar a vez. Na primeira aula do curso ela se apresenta.
- **Nas formações para professores e educadores, quem conduz os clipes próprios é o Júlio** (decisão de 22/12/2026); os vídeos reaproveitados do Realizador continuam com a Helena. A conferência do curso trata o Júlio como condutor (resposta ao Zappy pelo nome, pausa dele).
- **Curso que atravessa várias faixas** (formações com uma turma por aula): Dedé e Debinha aparecem na versão da faixa da turma, e cada versão tem o próprio lote de voz (`dede-crianca-videos`, `debinha-arquiteto-videos`…), porque a voz tem a idade da faixa.
- **Dedé e Debinha** têm a idade da faixa: criança até o Construtor, depois Inventor, Arquiteto e Visionário; no Realizador, André e Débora. Nos cursos para pais, Debinha criança e Dedé Inventor.
- **Eles podem dizer uma frase curta com a própria voz, em todas as faixas.** Dizem o que querem, o que sentem ou o que estão fazendo ("Cadê o meu ursinho?"). Podem também ter uma opinião que a cena vai conferir ("A minha é a mais comprida!"). Do Inventor em diante, a frase é de adolescente: uma aposta, uma objeção ou um plano ("Aposto que a mais barata sai mais cara."), nunca a resposta.
  - Uma frase por clipe, com até 10 palavras até o Construtor e até 14 do Inventor em diante, e no máximo um clipe por aula.
  - Nunca no clipe em que o Zappy fala, nem na abertura do curso, nem na pausa. Assim a criança ouve no máximo duas vozes por clipe.
  - No Realizador, a mesma regra vale para o André e a Débora (até 14 palavras, voz adulta jovem, lotes `vozes/andre-videos.elevenlabs.txt` e `vozes/debora-videos.elevenlabs.txt`); a frase é de adulto: uma decisão, uma dúvida prática ou um atalho tentador.
  - A frase não responde à pergunta do vídeo nem à do Faça você. A Helena não repete nem conta o que eles disseram.
  - No `cenas.json`, a âncora é a frase inteira, com `pose: falando`. A Helena grava o clipe completo, e o Estúdio troca o trecho (`dialogos`). As falas estão em `vozes/debinha-videos.elevenlabs.txt` e `vozes/dede-videos.elevenlabs.txt`. O tom de cada fala no lote sai da frase (pergunta é `[curious]`; "Ih," e "Ah, não" são `[thoughtful]`; o resto, `[pleased, lively voice]`). Quando a frase é uma objeção, um desânimo ou um plano, o evento leva `"tom"` com uma direção da lista da casa (`[thoughtful]`, `[confident, clear, unhurried voice]`…). Vale também para o Zappy.
  - A voz tem a idade da faixa: criança de 5 a 10 anos até o Construtor, adolescente de 11 a 12, 13 a 14 e 15 a 17 anos nas versões Inventor, Arquiteto e Visionário. Ouvir um teste antes de gravar o curso; se soar como adulto imitando criança ou adolescente, a frase volta para a narração da Helena.
- As vozes nunca se sobrepõem.
- O **figurino** é uma camada do rig e acompanha a cena (pijama, avental, galocha). Rosto, cabelo, óculos e cor-assinatura não mudam.

### Zappy

O Zappy é o vaga-lume que descobre junto. Ele entra **quando a cena precisa dele**, não por cota. Se dá para tirar o Zappy sem perder nada, ele não entra.

**Na linguagem de cada faixa**

| Idade | O papel dele no vídeo |
| --- | --- |
| 5 a 10 anos | Observa, surpreende-se e faz uma pergunta curta. Pode errar de um jeito bobo que a criança desfaz. |
| 11 a 17 anos | Parceiro de teste ou contraponto, com humor breve: "Como você verificaria isso?" |
| 18 anos ou mais | Fica nas atividades. No vídeo, raramente. |

**O que ele pode fazer**

- Fazer, com a própria voz, a pergunta que a criança faria ("Posso contar a pedra do começo?").
- Tentar o engano comum da aula, para a cena mostrar por que não funciona.
- Reagir, sem falar, a uma surpresa que já aconteceu.
- Fazer junto um gesto pedido pela Helena.

**O que ele nunca faz**

- Dar a resposta, dizer se está certo ou errado, apontar a solução ou dar pista do Faça você.
- Cobrir conteúdo ou ficar perto do resultado, da ficha ou do lugar vazio que a criança deve olhar.
- Falar durante a pausa, ou mostrar com o corpo onde está a resposta. A pausa é conduzida pela professora. Quando ela é de brincar, ele pode fazer o gesto junto.
- Tirar sarro de quem erra.

**Regras de produção**

- No máximo uma intervenção por clipe e, em geral, uma vez por aula. Há clipes e aulas sem ele.
- **O Zappy fala com a própria voz.** A Helena não cita nem repete a fala dele: ele diz a frase, e ela responde pelo nome ("Boa pergunta, Zappy!").
- A fala dele é uma frase só, de até 14 palavras, com ponto no fim. No `cenas.json`, a âncora do evento é a frase inteira, com `pose: falando`.
- A voz da Helena grava o clipe completo, para dar o tempo. No Estúdio, `dialogos` troca só aquele trecho pela tomada `fala-…` com a voz do Zappy, e a boca que mexe é a dele. As falas para gravar estão em `vozes/zappy-videos.elevenlabs.txt` de cada curso.
- Arte oficial, sem redesenho. Poses: `saudacao`, `pensando`, `celebrando`, `dormindo`, `alivio`, `falando`. Asas, voo e fala usam os controles do projeto oficial.
- No `cenas.json` ele aparece em `elenco` como `zappy` e tem ao menos um evento com pose. As regras que dá para conferir por programa estão em [zappy_no_video.py](zappy_no_video.py), usado pelo `conferir.py` de cada curso.
- O Zappy do vídeo não substitui o da página, que orienta a atividade.

## A abertura do curso

O primeiro clipe da primeira aula apresenta o curso antes de entrar no assunto, em 25 a 30 segundos:

1. A Helena se apresenta e diz do que é o curso, com uma coisa que a criança já conhece.
2. O Zappy aparece e fala uma frase.
3. A Helena conta três coisas que a criança vai fazer. Cada uma aparece em desenho quando é falada.
4. Ela diz como as aulas funcionam: "Primeiro a gente assiste, e depois é você quem brinca."
5. "Vamos começar?" A abertura sai da tela, e a história da aula 1 começa.

Os desenhos da abertura não mostram a resposta de nenhuma atividade. Nas outras aulas, a Helena entra direto na história. A história do Faça você não repete a abertura.

## Vocabulário

**Planos:** conjunto, médio da professora, próximo, detalhe, comparação, superior (vista desenhada para isso).

**Transições:** corte (trocar de representação), fusão de 0,5 a 1 s (passar de um caso a outro), deslocamento (continuar no mesmo espaço), íris (mudar de ambiente com tom lúdico).

**Poses do elenco** (nomes usados em `cenas.json`): `repouso`, `apontar-e`, `apontar-d`, `apresentar`, `palma`, `maos-ao-alto`, `escuta`, `pensar`, `contar-dedos`, `surpresa`, `comemorar`. Todo gesto tem preparação, alvo visível e volta ao repouso. As que ainda não existem no acervo entram na lista do `README.md` do curso.

**Expressões:** `neutra`, `curiosa`, `duvida`, `descoberta`, `atencao`, `satisfeita`.

**Mecanismos:** aparecer, contorno progressivo, contar (cada item acende quando o número é falado), mover (origem e chegada visíveis), copiar (o original fica), separar e juntar, comparar lado a lado, barra em escala fixa, trajeto, troca de estado, lugar vazio pulsando.

## Formato do `aula-XX.storyboard.md`

```markdown
# Aula 1 · Quem vem depois?

Objetivo observável · BNCC · Base para a olimpíada (se houver) · Faça você desta aula

## Clipe computacao-faisca-a01-p01 · Duas figuras, um ritmo
Duração estimada: 24 s (pela fala) · Elenco: Helena, Debinha criança · Cenário: jardim com cordão

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Debinha enfeitou o jardim.” | conjunto | … | Helena `apresentar`, olha o cordão | cordão | situar |
| 2 | “Percebeu o pedacinho que volta?” | detalhe | … **pausa de 2 s** | Helena `escuta` | fila inteira | observar |

**Acervo usado:** …
```

A âncora é o trecho exato da fala em que o evento começa. O tempo vem do áudio gerado.

## Formato do `cenas.json`

```json
{
  "curso": "computacao-faisca",
  "versao": 1,
  "clipes": [
    {
      "clipe": "computacao-faisca-a04-p02",
      "aula": 4,
      "duracaoEstimadaS": 24,
      "elenco": ["helena", "zappy"],
      "cenario": "jardim-tabuleiro-superior",
      "objetos": ["borboleta", "flor", "lugar-vazio"],
      "planos": [
        {"ancora": "A borboleta quer chegar à flor.", "plano": "conjunto"},
        {"ancora": "Será que só tem um caminho até lá?", "plano": "superior", "alvo": "tabuleiro"}
      ],
      "eventos": [
        {"ancora": "Será que só tem um caminho até lá?", "alvo": "zappy", "pose": "falando"},
        {"ancora": "Mostre no ar.", "alvo": "helena", "pose": "escuta", "pausaS": 3}
      ],
      "terminaEm": "borboleta na partida e a fila de setas vazia"
    }
  ]
}
```

`ancora` precisa existir literalmente na fala do clipe. `pausaS` marca a pausa de participação e é sempre da professora. `junto: true` diz que alguma coisa acontece nessa pausa: os personagens brincam com a criança, ou a mão termina o passo e o resultado fica à vista (o *tempo de ver*). `terminaEm` descreve o último quadro, que precisa deixar a vez com quem assiste.

## Antes de gravar a voz

- [ ] Uma ideia por clipe, com os cinco momentos da anatomia.
- [ ] A fala cabe na idade: uma instrução por vez, palavras conhecidas, sem depender de leitura na Faísca.
- [ ] Nenhuma resposta do Faça você aparece ou é dita.
- [ ] Cada pausa tem um pedido claro antes dela.
- [ ] Na pausa de brincar, os personagens fazem o gesto junto. Na de descobrir, esperam com expectativa e não entregam a resposta.
- [ ] A expressão combina com a cena: triste, bravo, surpreso, preocupado ou cansado quando a história pede.
- [ ] A BNCC declarada corresponde ao que a criança faz. A olimpíada está ligada com honestidade.
- [ ] O Zappy, se entrou, tem função, fala com a própria voz e está longe do resultado.
- [ ] A fala do Dedé ou da Debinha, se entrou, é deles (vontade, sentimento, ação) e não responde nada.
- [ ] A primeira aula do curso abre com a apresentação do curso.
- [ ] Segurança (rua, tela, foto, dinheiro) tem um adulto na cena ou na fala.
- [ ] O `conferir.py` do curso passa.
