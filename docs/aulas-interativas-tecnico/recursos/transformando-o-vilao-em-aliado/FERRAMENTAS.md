# Onde, quando e como usar cada atividade e cada ferramenta

Guia de **Transformando o vilão em aliado**. Serve para quem grava, para quem programa e para quem atende a família. As telas estão na [proposta](../../../propostas/vilao-em-aliado-2026-12-30/README.md).

**Criar um jogo** oferece 18 jogos e 85 assuntos. Ela fica desligada até a equipe escolher um curso no Admin, abrir **Ferramentas**, ligar e escolher **Libera ao concluir**. Faça a conferência em um curso de teste. A aula indicada para este curso é a 5. Essa configuração continua pendente no curso real.

**Plano Telas Aliadas** também aparece em **Ferramentas**. Para conferir, escolha um curso de teste na staging e marque a aula 10 em **Libera ao concluir**. Quem já concluiu abre o plano na página do curso. Quem ainda precisa concluir vê qual aula abre o plano. A equipe decide quando configurar o curso real.

O plano começa com os interesses do mapa da aula 1. O verificador avisa sobre as duas respostas que faltam no curso, as habilidades a exercitar e o jeito de participar. A pessoa pode escolher as habilidades e mudar o tipo de cada dia na própria ferramenta. O aviso permite guardar a configuração.

Na Família, o cartão fechado indica a aula que libera o bônus. Na aula 10, a comemoração oferece **Abrir o meu plano**. Para o jogo, a conclusão mostra **Abrir agora** na comemoração. A liberação vale para a conta no curso, mesmo ao corrigir fichas ou trocar a aula no Admin. Escolha **Desde o começo do curso** para acesso imediato. Uma aula arquivada ou fora do ar também dá acesso imediato, com aviso à equipe.

O verificador distingue informações ausentes, opcionais e tardias. A participação conta nas atividades de coleta que forem marcadas como critério, inclusive se a pessoa responder “ainda não sei”. O mapa da aula 1 fornece os assuntos apenas para a primeira ficha. O convite da pergunta 2 só aparece se uma aula publicada recolher a habilidade. A aula atual ainda não a recolhe. Ideia pra agora e O que isso exercita? continuam na proposta.

Para ampliar o catálogo, cadastre a ferramenta em tools no core e crie sua tela na Família. Uma informação precisa de nome em infoNames e validação em answersSchema. Uma atividade pronta entra em readyActivities com as chaves que recolhe e ganha uma tela em platform-activity.tsx do member-shell.

Este arquivo é gerado por `docs/propostas/vilao-em-aliado-2026-12-30/gen/documento.mjs`, a partir de `gen/ferramentas.mjs`. Para mudar um texto, mude lá e rode de novo. O gerador confere se as deixas continuam iguais às dos roteiros.

## O foco

**A pessoa passa a enxergar a tela como uma ferramenta poderosa e sabe usar essa ferramenta no desenvolvimento do filho.**

Tudo no curso gira em torno disso: aula, atividade, ferramenta e apostila. **Tempo de tela não é o assunto.** A aula 1 passa por ele de leve, e mais nada pergunta, mede ou aconselha sobre horário, limite ou hora de parar.

Cada item responde a quatro perguntas. Se não responder, sai:

1. **Que uso da tela é este?** Assistir, jogar, conversar, pesquisar ou criar.
2. **O que a tela permite aqui?** Voltar, parar, testar, ver na hora, guardar uma versão, comparar. Se dá no mesmo sem a tela, o item sai.
3. **O que a criança exercita, e onde isso ajuda?** Uma habilidade com nome e um lugar na escola ou na vida.
4. **O que a pessoa faz com isso em casa?** Uma coisa só, com o interesse do filho dela.

Cada atividade tem **um propósito só**, traz um **caso que não está no vídeo** e fecha com o mesmo quadro: **a tela permitiu, ele exercitou, onde isso ajuda**. Depois vem uma coisa para fazer em casa. O gerador das telas reprova a que fechar sem esse quadro ou falar de tempo de tela.

## Atividade ou ferramenta?

Cada item é **uma coisa só**. Nada é atividade e ferramenta ao mesmo tempo (decisão de 31/12/2026).

| O que é | Pra quê | Onde fica e como funciona |
|---|---|---|
| **Atividade** | Pra aprender | Fica dentro da aula, junto do vídeo. Tem começo, meio e fim. |
| **Ferramenta** | Pra usar com o filho | Fica na página do curso, acima das aulas. É bônus de quem faz o curso: abre quando a pessoa conclui a aula escolhida, e não fecha mais. |

## Quando cada ferramenta abre

A pessoa compra o curso. **As ferramentas são um bônus de quem faz o curso** (decisão de 31/12/2026). Cada uma abre quando a pessoa conclui uma aula:

| Ferramenta | Abre quando a pessoa conclui a |
|---|---|
| O que eu digo agora? | aula 3 |
| Criar um jogo | aula 5 |
| Plano Telas Aliadas | aula 10 |

- **Uma condição só:** concluir a aula escolhida no admin. As aulas deste curso abrem uma de cada vez, então quem concluiu a aula 5 passou pelas quatro anteriores.
- **Antes de abrir**, a ferramenta já aparece na página do curso, com cadeado e “Abre quando você concluir a aula 5”. A próxima da fila mostra quantas aulas faltam.
- **Na hora em que abre**, a comemoração de fim de aula mostra “Você liberou uma ferramenta”, com o botão “Abrir agora”. “Próxima aula” continua sendo o botão principal.
- **Depois de aberta, não fecha mais**, nem quando o curso acaba, nem se a aula for trocada no admin.
- **O que conta pra concluir a aula:** os vídeos, como hoje. O Mapa de Interesses também conta, na aula 1, e a pergunta “onde ele mais precisa da sua ajuda”, na aula 2, porque o “Criar um jogo” usa as duas respostas. As outras atividades continuam opcionais. Hoje a plataforma recusa uma atividade deste formato como condição da aula: isso muda junto com a liberação das ferramentas.

O **Plano Telas Aliadas é ferramenta**. Ele não faz parte da aula 10, que só apresenta. A atividade da aula 10 é “Antes de ir”.

## O que o curso promete e o que a gente mede

| O que o curso promete | A pergunta | Aulas | No começo | No fim | O que mostra que mudou |
|---|---|---|---|---|---|
| “Entendo que tenho nas mãos uma ferramenta poderosa” | Quando você pensa nas telas e no desenvolvimento do seu filho, qual frase parece mais com você? | 1 e 10 | Aula 1, antes do primeiro vídeo | Aula 10, depois do último vídeo | De “atrapalham mais do que ajudam” pra “podem ajudar, e eu sei como usar”. |
| “Posso aproveitar o interesse do meu filho” | Pense numa coisa que seu filho adora ver ou jogar. Como você usaria isso pra ajudar ele a se desenvolver? | 1 e 4 a 9 | Aula 1, antes do primeiro vídeo | Aula 10, depois do último vídeo | De uma ideia vaga pra um uso concreto, com o assunto dele e uma coisa que ele vai fazer. |
| “Desenvolver habilidades importantes para a escola e para a vida” | Quando seu filho assiste ou joga, você sabe dizer o que ele tá exercitando? | 2, 5 e 9 | Aula 1, antes do primeiro vídeo | Aula 10, depois do último vídeo | De “ainda não sei dizer” pra um exemplo contado por ela. |
| “Sei como fazer isso dentro da minha realidade” | Nos últimos sete dias, quantas vezes você aproveitou um vídeo ou um jogo do seu filho pra ajudar ele a pensar, explicar ou inventar? | 3 e 10 | Aula 1, antes do primeiro vídeo | Sete dias depois, na página do plano | De “nenhuma vez” ou “uma vez” pra “duas ou três”. |

As quatro perguntas são sobre o adulto. A equipe vê só os números somados, sem nome, e nunca o texto escrito. O curso não promete nem mede nota na escola ou alguma habilidade do filho. A pergunta 1 não tem resposta certa, e a imagem ao lado não dá exemplo, para não induzir.

## Quem é o filho

O cadastro é o primeiro passo do mapa, na aula 1: **primeiro nome** (ou apelido), **menino ou menina** e **idade**. A partir daí, os textos falam do Theo ou da Lara, com “ele” ou “ela”, e todas as atividades e ferramentas mostram “Theo, 8 anos”. É nesse botão que a pessoa troca ou acrescenta outro filho. Quem já tem os filhos no Kids escolhe pelo nome e só responde se é menino ou menina, porque o Kids não guarda isso. Quem comprou só o curso não precisa de “Minha família”.

## As atividades das aulas

Toda atividade treina o que o vídeo acabou de ensinar, num caso que não está nele. O filho de verdade entra no fim, com uma frase pronta pra casa.

- **Da aula 3 à 8, a pessoa escolhe o que diria.** São sempre três frases, das que a gente fala em casa, e nenhuma avisa qual é. A criança reage, e a barra “Quem pensou aqui?” mostra quanto da ideia ficou com ela. “Ver o que as outras fazem” mostra a reação às outras duas.
- **As aulas 4 e 6 treinam os três jeitos de ajudar**, cada um num momento. A da aula 5 treina a pista e mostra o que olhar num jogo. As das aulas 7 e 8 treinam a pista. Na aula 9, quem cria é a própria pessoa.
- **Ninguém leva bronca nem nota.** O resumo mostra o que a pessoa escolheu de verdade, e o “Fazer de novo” fica no alto o tempo todo.
- **Toda atividade fecha com o mesmo quadro:** o que a tela permitiu, o que ele exercitou e onde isso ajuda.
- **“Leve pra casa”** traz uma frase do banco de 425 ideias, com um assunto do filho e na idade dele. “Outra ideia” troca, e “Vou tentar” guarda.
- **A atividade seguinte começa perguntando como foi:** “Deu certo”, “Ele não quis” ou “Não deu tempo”. É um toque só, e dá pra seguir sem responder. Aparece da aula 2 à 9, e só pra quem tocou em “Vou tentar”.

### Aula 1. Mapa de interesses do meu filho

- **Pra quê:** Descobrir o interesse que vai fazer a tela trabalhar a favor do seu filho.
- **Uso da tela:** Todos
- **A tela permite:** Partir de um assunto que ele já procura sozinho.
- **O filho exercita:** Depende do assunto e do uso. O mapa já mostra o primeiro exemplo.
- **Onde isso ajuda:** As outras atividades e as três ferramentas usam o mapa.
- **O caso:** Em três passos: quem é o filho, do que ele gosta e o que ele faz com isso na tela.
- **Onde:** Aula 1, na última parte, depois do vídeo. Conta pra concluir a aula.
- **Deixa no vídeo:** “Agora, abre o mapa e marca os assuntos que interessam ao seu filho e o que ele costuma fazer nas telas.”
- **Quando:** Antes da aula 2, porque as outras aulas usam este mapa.
- **Quando voltar:** Quando ele mudar de assunto preferido, ou pra acrescentar outro filho.
- **Como:**
  1. Diga o primeiro nome, se é menino ou menina e a idade. Se você tem mais de um filho, comece por um.
  2. Escolha até três assuntos. “Ainda não sei dizer” também serve.
  3. Marque o que ele faz com cada assunto e veja o que a tela permite.
- **O que fica guardado:** O nome, a idade, os assuntos e os usos.
- **Pra onde vai:** Aulas 4 a 10 e as três ferramentas.

### Aula 2. O que entrou em ação?

- **Pra quê:** Reconhecer, no que seu filho faz na tela, as habilidades que ele precisa desenvolver.
- **Uso da tela:** Jogar e criar
- **A tela permite:** Tentar de novo na hora e ver o resultado.
- **O filho exercita:** Memória de trabalho, controle inibitório, flexibilidade cognitiva, planejamento, criatividade e regulação emocional.
- **Onde isso ajuda:** Entender um problema, esperar a vez, refazer uma conta, montar um trabalho, inventar uma história e continuar a prova depois de um erro.
- **O caso:** Seis crianças usando a tela: jogo da memória, corrida, labirinto, vídeo, desenho e uma partida perdida.
- **Onde:** Aula 2, na primeira parte, entre os dois vídeos. No fim da aula, uma pergunta curta: onde ele mais precisa da sua ajuda. Essa pergunta conta pra concluir a aula.
- **Deixa no vídeo:** “Agora é a sua vez. Faça a atividade ‘O que entrou em ação?’”
- **Quando:** Logo depois do primeiro vídeo, com as habilidades ainda na cabeça.
- **Quando voltar:** Quando quiser lembrar o que é cada habilidade.
- **Como:**
  1. Veja a cena e escolha o que a criança precisou fazer com a cabeça.
  2. Leia o nome da habilidade, o que a tela permitiu e onde ela faz falta na escola.
  3. Depois do segundo vídeo, marque uma ou duas situações da sua casa. São dez pra escolher.
- **O que fica guardado:** Uma ou duas situações em que ele mais precisa de ajuda.
- **Pra onde vai:** “Criar um jogo” e o plano.

### Aula 3. Três jeitos de ajudar

- **Pra quê:** Escolher a ajuda que faz a tela trabalhar a favor do seu filho, no tempo que você tem.
- **Uso da tela:** Jogar e criar
- **A tela permite:** Desfazer, testar outra vez e receber uma pista da própria atividade.
- **O filho exercita:** Flexibilidade, raciocínio, criatividade e planejamento. Uma habilidade em cada momento da semana.
- **Onde isso ajuda:** Descobrir onde errou uma conta sem esperar alguém corrigir.
- **O caso:** Uma semana comum: no ônibus, terminando o jantar, em reunião e num sábado livre.
- **Onde:** Aula 3, na última parte.
- **Deixa no vídeo:** “Agora, faça a atividade ‘Três jeitos de ajudar’.”
- **Quando:** Depois das cenas da estrada, em que os três jeitos aparecem.
- **Quando voltar:** Quando estiver em dúvida entre ajudar e esperar.
- **Como:**
  1. Leia o momento e escolha o jeito que cabe ali.
  2. Escolha a frase que você diria. No dia sem poder parar, escolha a atividade.
  3. Veja o que o Dedé faz e quanto da ideia foi dele.
  4. No fim da semana, diga como costuma ser um dia comum na sua casa: com tempo, corrido ou sem poder parar.
- **O que fica guardado:** Como costuma ser um dia comum.
- **Pra onde vai:** O plano, que já marca como cada dia costuma ser.

### Aula 4. Assiste comigo?

- **Pra quê:** Treinar o que dizer pro seu filho voltar o vídeo, descobrir e explicar.
- **Uso da tela:** Assistir
- **A tela permite:** Parar e voltar bem na hora da pista.
- **O filho exercita:** Interpretação: juntar pistas e concluir o que ninguém falou.
- **Onde isso ajuda:** Entender um texto em que a resposta não tá escrita.
- **O caso:** Um desenho novo, “O caminhão das melancias”. Em cada lombada cai uma, e ninguém fala por quê. A Debinha assiste e descobre.
- **Onde:** Aula 4, na última parte.
- **Deixa no vídeo:** “Agora é a sua vez. Faça a atividade ‘Assiste comigo?’”
- **Quando:** Depois do último vídeo da aula.
- **Quando voltar:** Antes de ver um vídeo novo com ele.
- **Como:**
  1. No primeiro momento, você tá do lado dela. Escolha a frase que faz ela voltar o desenho.
  2. No segundo, você tem dez segundos. Escolha a pista e saia.
  3. No terceiro, o desenho já acabou. Escolha como pedir a explicação.
  4. Veja as três juntas e leve uma frase pra casa, com um assunto do seu filho.
- **O que fica guardado:** A frase, se a pessoa tocar em “Vou tentar”.
- **Pra onde vai:** O começo da atividade seguinte, que pergunta como foi.

### Aula 5. Uma rodada do seu lado

- **Pra quê:** Treinar a pista que ajuda seu filho num jogo, mesmo sem entender do jogo.
- **Uso da tela:** Jogar
- **A tela permite:** Ver na hora o que aconteceu e tentar de outro jeito.
- **O filho exercita:** Flexibilidade: mudar uma coisa de cada vez, até dar. No jogo do filho, a habilidade depende do tipo de jogo.
- **Onde isso ajuda:** Quando a conta não bate e ele precisa achar onde errou.
- **O caso:** Um jogo de basquete que você nunca viu. O Dedé arremessa, erra, muda a força e acerta na terceira rodada.
- **Onde:** Aula 5, na última parte, depois do vídeo em que o Júlio monta um jogo pro Dedé. No fim, ela lembra que o “Criar um jogo” abre quando a pessoa concluir a aula.
- **Deixa no vídeo:** “Agora, faça a atividade ‘Uma rodada do seu lado’.”
- **Quando:** Depois do último vídeo da aula.
- **Quando voltar:** Quando ele perder e quiser desistir, ou quando mudar de jogo.
- **Como:**
  1. Olhe uma rodada inteira e repare onde a bola caiu.
  2. Escolha a hora e a frase. Veja o que o Dedé faz com a sua pista.
  3. Diga que tipo de jogo seu filho mais escolhe e veja as três coisas pra olhar nele.
  4. Leve uma frase pra próxima partida.
- **O que fica guardado:** O tipo de jogo preferido.
- **Pra onde vai:** “Criar um jogo”.

### Aula 6. Quem tá do outro lado?

- **Pra quê:** Treinar o que dizer pro seu filho pensar em quem vai receber.
- **Uso da tela:** Conversar
- **A tela permite:** Ver no rosto da avó se ela entendeu, reler a mensagem e cortar a foto antes de mandar.
- **O filho exercita:** Organizar as ideias e imaginar o que o outro já sabe.
- **Onde isso ajuda:** Explicar pro médico onde dói ou escrever um texto que a professora entenda.
- **O caso:** Três conversas. A Debinha conta da pipa que ficou na árvore, e a avó entende que é uma pessoa. O Dedé manda “pode ficar” e não diz até quando. Numa atividade, ele prepara uma foto em que aparecia o nome da escola.
- **Onde:** Aula 6, na última parte.
- **Deixa no vídeo:** “Agora, faça a atividade ‘Quem tá do outro lado?’”
- **Quando:** Depois do último vídeo da aula.
- **Quando voltar:** Antes de uma chamada com alguém da família ou de mandar uma foto.
- **Como:**
  1. Na chamada, veja o que a avó já sabe e escolha o que dizer pra Debinha.
  2. Na mensagem, escolha a pergunta que faz o Dedé reler antes de mandar.
  3. Na foto, ele já fez a atividade. Escolha como puxar o assunto no fim do dia.
  4. Veja as três juntas e leve uma frase pra casa.
- **O que fica guardado:** A frase, se a pessoa tocar em “Vou tentar”.
- **Pra onde vai:** O começo da atividade seguinte, que pergunta como foi.

### Aula 7. Dá pra concluir isso?

- **Pra quê:** Usar uma pesquisa pra ajudar seu filho a descobrir em qual resposta dá pra confiar.
- **Uso da tela:** Pesquisar
- **A tela permite:** Colocar três respostas lado a lado e voltar pra conferir.
- **O filho exercita:** Pensamento crítico: comparar as provas e desconfiar.
- **Onde isso ajuda:** Numa pesquisa da escola e numa notícia que chega no grupo.
- **O caso:** “O avestruz enfia a cabeça na areia?” Um vídeo curto, um zoológico e uma inteligência artificial respondem.
- **Onde:** Aula 7, na última parte.
- **Deixa no vídeo:** “Agora, faça a atividade ‘Dá pra concluir isso?’”
- **Quando:** Depois da aula, com as três perguntas na cabeça.
- **Quando voltar:** Quando ele trouxer uma resposta pronta da internet.
- **Como:**
  1. Leia a primeira resposta e use as três perguntas da aula: quem tá dizendo, o que mostrou e o que falta saber.
  2. Repita com as outras duas.
  3. Você já sabe a resposta, e o Dedé ainda não. Escolha a pista que faz ele chegar lá.
  4. Leve uma frase pra casa.
- **O que fica guardado:** A frase, se a pessoa tocar em “Vou tentar”.
- **Pra onde vai:** O começo da atividade seguinte, que pergunta como foi.

### Aula 8. Ateliê de ideias

- **Pra quê:** Treinar o pedido e a pista que deixam a ideia com o seu filho.
- **Uso da tela:** Criar
- **A tela permite:** Copiar o desenho, testar outra ideia e comparar as duas.
- **O filho exercita:** Criatividade e planejamento.
- **Onde isso ajuda:** Quando precisa rever um trabalho e deixar melhor.
- **O caso:** Nove crianças recebem três pedidos num aplicativo de desenho, três em cada um. No pedido do avião pra girafa, cada desenho sai diferente. Depois a Debinha mostra o dela e pergunta se ficou bom.
- **Onde:** Aula 8, na última parte.
- **Deixa no vídeo:** “Agora, faça a atividade ‘Ateliê de ideias’.”
- **Quando:** Depois da aula, pra sair dela com um pedido pronto.
- **Quando voltar:** No fim de semana ou quando ele disser que não tem nada pra fazer.
- **Como:**
  1. Olhe os desenhos e descubra em qual pedido a ideia foi da criança.
  2. A Debinha pergunta “Ficou bom?”. Escolha a resposta que faz ela testar.
  3. Escolha um assunto do seu filho e com quem ele testa. Saem o pedido e a pista, na idade dele.
- **O que fica guardado:** O pedido, se a pessoa tocar em “Vou tentar”.
- **Pra onde vai:** O começo da atividade seguinte, que pergunta como foi.

### Aula 9. O esconderijo do filhote

- **Pra quê:** Sentir o que seu filho exercita quando cria um jogo, criando um.
- **Uso da tela:** Criar jogos
- **A tela permite:** Ligar uma tela na outra, jogar na hora e mudar sem começar de novo.
- **O filho exercita:** Pensar com a cabeça de quem vai jogar. Quem cria usa também as sete habilidades que a Helena mostra na aula.
- **Onde isso ajuda:** Quando escreve um texto pra outra pessoa entender.
- **O caso:** Uma história de escolher o caminho, em três telas. O filhote se escondeu na floresta, e quem joga vai pela ponte ou pela caverna. A caverna nasce sem saída, e o jogo trava ali.
- **Onde:** Aula 9, na última parte.
- **Deixa no vídeo:** “Antes, faça a atividade ‘O esconderijo do filhote’.”
- **Quando:** Depois da aula. Se seu filho estiver por perto, chame pra segunda rodada.
- **Quando voltar:** Quando quiserem jogar juntos por cinco minutos.
- **Como:**
  1. Responda as três perguntas da aula: o que a pessoa vê primeiro, e se ela acertar, e se ela errar. Cada resposta vira uma tela.
  2. Jogue antes de passar pro seu filho. O jogo trava, e você descobre o que falta.
  3. Conserte e veja as habilidades que você acabou de usar.
  4. Passe o aparelho pro seu filho. Ele joga, muda uma tela e devolve pra você jogar.
- **O que fica guardado:** Nada. O jogo fica aberto pra jogar de novo.
- **Pra onde vai:** Nada. Os quatro sinais ajudam a escolher o que deixar pronto no plano..

### Aula 10. Antes de ir

- **Pra quê:** Ver o que mudou no seu jeito de enxergar a tela e de usar com o seu filho.
- **Uso da tela:** Todos
- **A tela permite:** O que a pessoa contar. No exemplo, voltar o vídeo e mostrar a hora em que o gato decidiu pular.
- **O filho exercita:** O que ela já sabe dizer sobre o filho. No exemplo, reparar num detalhe e explicar como pensou.
- **Onde isso ajuda:** O lugar da escola ou da vida em que essa habilidade faz falta.
- **O caso:** As mesmas perguntas do começo do curso, agora com o que ela aprendeu.
- **Onde:** Aula 10, na última parte, depois do vídeo. É a única atividade da aula.
- **Deixa no vídeo:** “Agora, faça a atividade ‘Antes de ir’ e veja o que mudou. Depois, conclua a aula, abra o seu plano e marque o seu primeiro dia.”
- **Quando:** Logo depois do último vídeo, antes de abrir o plano.
- **Quando voltar:** Sete dias depois. A quarta pergunta aparece no plano, na página do curso.
- **Como:**
  1. Responda sem ver o que marcou no começo.
  2. Veja as duas respostas lado a lado: a da primeira aula e a de hoje.
  3. Abra o seu plano e marque o primeiro dia.
- **O que fica guardado:** As respostas do começo e do fim.
- **Pra onde vai:** O Plano Telas Aliadas, na página do curso.

## As três ferramentas para usar com o filho

Ficam na página do curso, entre o cabeçalho e as aulas, no mesmo lugar da prática do curso de finanças. **Não entram em nenhuma aula.** Depois de liberada, a pessoa abre em qualquer dia, com o filho do lado. Quem comprou só o curso libera todas. “Aconteceu algo estranho” fica ao lado das aulas: é o texto de segurança que o curso já tem, não uma ferramenta.

| Quando | Ferramenta |
|---|---|
| Aconteceu alguma coisa na tela, e você não sabe o que falar: ele travou, ficou bravo, pediu “faz pra mim”. | O que eu digo agora? |
| Vocês têm cinco minutos, e ele topa um desafio. | Criar um jogo |
| Uma vez por semana, pra marcar os dias. E no dia, na hora em que ele pega a tela: é abrir e ler a frase. | Plano Telas Aliadas |
| Um desconhecido pediu foto, contato, dinheiro ou segredo | Aconteceu algo estranho |
| Tenho uma dúvida que o curso não respondeu | Travou em algum ponto? |

### O que eu digo agora?

- **Pra quê:** Ajudar seu filho na hora, sem dar a resposta pronta.
- **A tela permite:** Depende da situação: voltar o vídeo, repetir a fase, reler a mensagem, trocar a busca ou desfazer.
- **O filho exercita:** Sai da situação. Travou no jogo, é flexibilidade. Quer copiar tudo, é interpretação.
- **Onde isso ajuda:** Cada situação diz onde isso ajuda, na escola e em casa.
- **Onde:** Página do curso, acima das aulas. Abre quando a pessoa conclui a aula 3, que ensina os três jeitos de ajudar.
- **Quando:** Aconteceu alguma coisa na tela, e você não sabe o que falar: ele travou, ficou bravo, pediu “faz pra mim”.
- **Quando não usar:** Pra ler a frase na frente dele, olhando pro celular. Leia antes e fale do seu jeito.
- **Como:**
  1. Toque no que ele tá fazendo e no que aconteceu.
  2. Diga se dá pra sentar ou se é só um minutinho.
  3. Leia a frase e fale do seu jeito. Embaixo tem o que fazer depois e o que dizer se não funcionar.
- **O que fica guardado:** Nada. É só abrir de novo quando precisar.
- **Do que é feita:** As 26 situações, escritas em três idades. Elas saem do que as aulas 4 a 9 ensinam.

### Criar um jogo

- **Pra quê:** Usar o assunto que ele adora pra exercitar uma coisa que ele precisa.
- **A tela permite:** Ver na hora o que deu certo, mudar alguma coisa e tentar de novo.
- **O filho exercita:** O que a pessoa escolher: memória, atenção, controle do impulso, persistência, planejamento, flexibilidade, explicar como pensou, raciocínio ou lidar com o que sente.
- **Onde isso ajuda:** Depende da habilidade. A memória ajuda quando ele recebe dois pedidos de uma vez, e o planejamento, num trabalho com várias etapas.
- **Onde:** Página do curso, acima das aulas. Abre quando a pessoa conclui a aula 5, que apresenta a ferramenta no quarto vídeo.
- **Quando:** Vocês têm cinco minutos, e ele topa um desafio.
- **Quando não usar:** Pra completar a lição. Jogo não é prova escondida.
- **Como:**
  1. Escolha o assunto dele, o que vale a pena exercitar e como ele tá hoje. A idade já entra na conta.
  2. Passe o aparelho pra ele e olhe como ele faz. Alguns jogos são pra vocês dois.
  3. Diga como ele resolveu. Depois deixe que ele mude o jogo.
- **O que fica guardado:** Os jogos que você criou.
- **Do que é feita:** O motor do Jogo de Treino, com cinco peças novas.

### Plano Telas Aliadas

- **Pra quê:** Usar a tela a favor dele no dia que você tem, e ajustar com o que aconteceu.
- **A tela permite:** O que aquele uso tem de bom, como voltar o vídeo ou mudar o desenho sem começar do zero.
- **O filho exercita:** O que a pessoa marcou na aula 2. Entram todas, e cada dia mostra o que treina.
- **Onde isso ajuda:** Cada dia diz onde essa habilidade ajuda, na escola e em casa.
- **Onde:** Página do curso, acima das aulas, e no lembrete por e-mail. Abre quando a pessoa conclui a aula 10, que apresenta a ferramenta no último vídeo.
- **Quando:** Uma vez por semana, pra marcar os dias. E no dia, na hora em que ele pega a tela: é abrir e ler a frase.
- **Quando não usar:** Na frente dele, como se fosse uma avaliação.
- **Como:**
  1. Marque os dias e diga como você vai estar em cada um: com tempo, corrido ou sem poder parar. Pode ser um dia só, e podem ser todos corridos.
  2. A semana já vem pronta, com um uso da tela, um interesse e uma frase pra cada dia. Troque o que não combinar com a sua casa.
  3. No dia, abra e leia a frase. Se o dia mudou ou ele tá em outra coisa, um toque troca.
  4. Depois, toque em como foi. A semana seguinte já vem ajustada.
- **O que fica guardado:** Os dias marcados, as frases que a pessoa mudou e o que o filho já fez em cada um dos cinco usos.
- **Do que é feita:** As 425 ideias e frases, em três idades, e os três jeitos de ajudar que o curso ensina.

### Como funciona “O que eu digo agora?”

- **Três passos:** o que ele tá fazendo, o que aconteceu e a frase. No computador e no tablet, tudo fica na mesma tela. No celular, é uma pergunta de cada vez, e a de cima encolhe quando a pessoa toca.
- **São 26 situações,** nos cinco usos da tela. Cada uma tem seis frases: três idades (até 7, de 8 a 11, 12 ou mais) e dois tempos, “Só um minutinho” e “Dá pra sentar”. Ela abre em “Só um minutinho”. Os textos estão em `situacoes.txt`.
- **Depois da frase** vêm o que fazer, o que dizer se não funcionar, a aula que ensina aquilo e o quadro “A tela permite, ele exercita, onde isso ajuda”.
- **Quando ele tá com raiva,** a frase só acolhe. A pista fica pra depois.
- **2 situações pedem cuidado** e levam para “Aconteceu algo estranho”: “Ficou chateado com uma mensagem” e “Quer mandar uma foto”.
- **“Conte pra nossa equipe”** abre a mensagem que o curso já tem. É por ali que a gente descobre qual situação falta.

| Ele tá | O que aconteceu |
|---|---|
| Assistindo | Me chamou pra ver; Nunca me chama pra ver; Viu e não entendeu; Só quer ver a mesma coisa; Não quis conversar |
| Jogando | Travou na mesma parte; Perdeu e ficou bravo; Quer desistir; Pediu pra eu passar a fase; Não entendo nada desse jogo |
| Conversando | Ficou com vergonha na chamada; Só responde “foi boa”; Escreveu uma mensagem que pode dar briga; Ficou chateado com uma mensagem; Quer mandar uma foto |
| Pesquisando | Não acha nada; Acreditou na primeira resposta; Quer copiar tudo; Pediu pra inteligência artificial fazer; Me perguntou, e eu não sei |
| Criando | Não sabe por onde começar; Pediu “faz pra mim”; Perguntou se ficou bom; Só faz igual ao dos outros; O jogo que ele criou não funciona; Quer apagar tudo |

## Como entram no admin

As ferramentas já vêm prontas na plataforma, com os desenhos, os jogos e as 425 ideias dentro. Servem para qualquer curso. Quem cadastra só liga as que o curso usa. As telas estão na página 9 do canvas.

1. No admin, abra o curso e a aba “Ferramentas”.
2. Ligue as que o curso usa, arraste para mudar a ordem e escreva o título. Embaixo fica a prévia.
3. Em “Libera ao concluir”, escolha a aula que libera cada uma. Para não esperar nenhuma aula, escolha “Desde o começo do curso”.
4. Olhe o verificador de cada uma. Ele mostra quem recolhe cada informação e avisa quando ela só chega depois de a ferramenta abrir.
5. Salve. Vale na página do curso na hora. Quem já concluiu a aula escolhida encontra a ferramenta aberta.

### O que cada ferramenta precisa saber

Cada ferramenta diz do que precisa, e cada atividade diz o que recolhe. O verificador cruza as duas coisas.

| Informação | Quem recolhe neste curso | Quem usa |
|---|---|---|
| **Nome do filho, menino ou menina.** O texto fala do Theo ou da Lara, com “ele” ou “ela”. | Aula 1, Mapa de interesses do meu filho | O que eu digo agora?, Criar um jogo, Plano Telas Aliadas |
| **Idade do filho.** O desafio e a frase saem do tamanho certo. | Aula 1, Mapa de interesses do meu filho | O que eu digo agora?, Criar um jogo, Plano Telas Aliadas |
| **Assuntos que ele adora.** A ideia, o jogo e o plano usam os interesses dele. | Aula 1, Mapa de interesses do meu filho | O que eu digo agora?, Criar um jogo, Plano Telas Aliadas |
| **O que vale a pena ele exercitar.** O que a pessoa marcou aparece primeiro. | Aula 2, O que entrou em ação? | Criar um jogo, Plano Telas Aliadas |
| **Como costuma ser um dia comum.** O plano já marca cada dia do jeito que costuma ser. A pessoa troca com um toque. | Aula 3, Três jeitos de ajudar | Plano Telas Aliadas |

- **O que eu digo agora?** tem tudo a partir da aula 1 e abre na aula 3.
- **Criar um jogo** tem tudo a partir da aula 2 e abre na aula 5.
- **Plano Telas Aliadas** tem tudo a partir da aula 3 e abre na aula 10.

As três trazem a frase “Feita para cursos de quem tem filho”. Quem monta outro curso lê essa frase e decide se a ferramenta combina com ele.

### Quando falta uma informação

- **No admin**, a ferramenta aparece com o aviso “Falta uma informação” e o nome dela. Se alguma atividade já pergunta isso, abra a atividade e marque em “O que esta atividade recolhe”. Se nenhuma pergunta, inclua uma ou deixe como está.
- **Quando a informação chega depois**, o aviso é “Uma informação chega depois”. Escolha uma aula mais adiante em “Libera ao concluir”.
- **Quando a atividade é opcional**, o verificador escreve “opcional” ao lado. Quem pular responde na ferramenta.
- **O aviso não impede de salvar nem de publicar.**
- **Para a pessoa**, a ferramenta pergunta só o que falta e continua. Acontece com quem acrescenta outro filho ou pula uma atividade opcional. A resposta fica guardada no mesmo lugar das aulas.

### As atividades

- Continuam dentro da aula, no bloco “Exploração interativa”. O campo novo é “O que esta atividade recolhe”. Neste curso, ele já vem marcado quando a aula é importada.
- A atividade da aula 10 é “Antes de ir”. Ela repete as perguntas do começo e, no fim, lembra que concluir a aula libera o plano.
- “Antes de começar” e “Antes de ir” trabalham em par. Se o curso tiver uma sem a outra, o verificador avisa.
- A atividade da aula 5 lembra que concluir a aula libera o “Criar um jogo”. Quem volta depois de concluir encontra ali o link “Abrir o Criar um jogo”.

## O que a gente já tem e reaproveita

| O que já existe | Onde entra | O que falta fazer |
|---|---|---|
| Jogo de Treino, do Estúdio | “Criar um jogo”, na página do curso | Rodar o motor dentro da ferramenta. Dos 18 jogos, seis já rodam, dois pedem um ajuste e dez pedem cinco peças novas: mostrar e esconder, procurar na cena, tocar na hora certa, ajustar e tentar de novo, e dois no mesmo aparelho. |
| As 425 ideias por assunto | As frases do fim de cada atividade e o plano | Levar o mapa, o nome e a idade pra todas as atividades. O texto tá pronto em três idades: cada ideia diz o que a tela permite, tem uma frase curta pro dia corrido e sai com “ele” ou com “ela”. |
| Plano Telas Aliadas | A ferramenta de mesmo nome, na página do curso | Montar a semana pelos dias que a pessoa marca, revezar os interesses e os cinco usos, e abrir direto no dia de hoje. Guardar a frase que a pessoa mudou, ajustar com o “como foi” e lembrar por e-mail. Os textos já estão escritos em três idades. As partes do plano que hoje aparecem em cada aula saem. |
| O lugar da prática no curso de finanças | As três ferramentas na página do curso | Usar o mesmo espaço, entre o cabeçalho e as aulas. |
| A tela do curso e o editor de aula, no admin | O cadastro das ferramentas | Uma aba “Ferramentas” no curso, com ligar, ordem, título, a aula que libera e o verificador. Na atividade, o campo “O que esta atividade recolhe”. As telas estão na página 9. |
| Filhos de “Minha família” | O primeiro passo do mapa | Trazer o nome e a idade de quem já tá cadastrado e perguntar só se é menino ou menina. Quem comprou só o curso preenche os três. |
| Falar em vez de escrever | O começo, o fim e o plano | Usar nas telas da plataforma. O microfone não funciona dentro do bloco de aula. |
| E-mails do curso | O lembrete da semana e a pergunta depois de sete dias | Mandar no dia que a pessoa escolheu, com o jeito de parar. |

## O que saiu da proposta, e por quê

- **Perguntas e avisos sobre tempo de tela.** O curso cita o assunto na aula 1 e segue em frente. Quem mede ou protege horário responde a outra pergunta, não à deste curso.
- **Me ajuda com um momento, com inteligência artificial.** O curso ensina a pessoa a responder sozinha. Pra uma dúvida de verdade, já existe “Travou em algum ponto?”, com a nossa equipe.
- **Vídeo que para e pergunta.** A Helena já pergunta e espera. Parar o vídeo 18 vezes cansava e repetia a atividade.
- **Mandar o jogo ou o plano por link.** O jogo é pra jogar junto, no mesmo aparelho. O plano sai em PDF pra quem quiser mostrar.

## O Jogo de Treino: na ferramenta, no Estúdio e num curso próprio

São dois jeitos de fazer um jogo. **Na ferramenta “Criar um jogo”**, a pessoa responde três perguntas, e o jogo sai pronto pra jogar com o filho em cinco minutos. Ela não precisa aprender a montar nada: é o primeiro passo. **No Estúdio**, ela monta peça por peça e inventa o que quiser. Leva mais tempo e pede um pouco de prática. O quarto vídeo da aula 5 **mostra** que dá pra montar um: o Júlio faz o jogo com o avião do Dedé, com a marca da Família num canto e sem nome, preço ou convite na fala. Quem não assina tem os jogos de “Criar um jogo”, que mudam com o assunto, a habilidade, como ele tá hoje e a idade. **Ensinar a criar do começo** fica para um curso próprio, que vem depois deste.

Desde 31/12/2026, todo adulto da Família começa no Estúdio com o pacote essencial do Jogo de Treino, com 16 blocos. Os três jogos do vídeo cabem nele: a regra secreta das caixas, o caminho do robô e a história da Nina. Quando mudar o pacote, conferir se os três continuam possíveis (o teste do pacote está em packages/studio).

Esboço do curso “Crie jogos pro seu filho”:

1. **Seu primeiro jogo.** Quantos faltam pra dar dez? Trocar o cenário, o personagem e o desenho.
2. **A dificuldade certa.** O mesmo jogo, no ponto dele. Mudar os números, as rodadas e a ajuda.
3. **O que vem agora?.** Uma sequência com um segredo. Inventar o padrão e a pista.
4. **Regra secreta.** Duas caixas e uma regra escondida. Escolher o que vai em cada caixa e por quê.
5. **O caminho do robô.** Um caminho pra planejar. Montar o mapa e os obstáculos.
6. **Agora ele cria.** Uma história com escolhas. Trocar de lugar: ele cria e você joga.

Quem assina a Família já tem o Estúdio. Para vender o curso sozinho, faltam duas liberações: o Estúdio aberto na conta do adulto que comprou e o bloco do Estúdio aceito em curso para adulto.

## Para quem grava

- As falas já estão ajustadas ao foco. As aulas 3 a 10 foram refeitas em 30/12/2026, com uma ideia por vídeo e o fechamento “Então, guarda assim”. A última fala de cada aula chama a atividade pelo nome e não explica como ela funciona, então a atividade pode mudar sem nova gravação. Nenhuma aula cita a apostila, os exemplos por idade, estudos ou instituições.
- Não explique botões nem antecipe o resultado da atividade.
- O texto que aparece embaixo do nome da atividade muda **quando a atividade nova entrar no ar**, não antes:

| Aula | Texto de hoje | Texto novo |
|---|---|---|
| 1. Mapa de interesses do meu filho | Marque os assuntos de que seu filho gosta e o que ele costuma fazer nas telas. Se ainda estiver em dúvida, vale observar e voltar ao mapa depois. | Diga quem é seu filho e do que ele gosta. O curso inteiro vai usar o que você marcar aqui. |
| 2. O que entrou em ação? | Experimente lembrar de um pedido enquanto resolve outra coisa. Depois, observe o que muda quando a criança precisa esperar, mudar de plano ou organizar uma tarefa. | Seis cenas de crianças usando a tela. O que cada uma tá exercitando? |
| 3. Três jeitos de ajudar | Na estrada do Dedé, escolha o que você diria e repare no que ele ainda precisa decidir. Experimente os três jeitos e compare. | Quatro momentos de uma semana comum. Como você entra em cada um, e o que diz? |
| 4. Assiste comigo? | Escolha uma situação e veja o que seu filho pode responder. Se ele quase nunca chama, comece por “Sem convite”. | Um desenho de um minuto e três momentos com a Debinha. Em cada um, escolha o que você diz. |
| 5. Uma rodada do seu lado | Compare as duas tentativas na curva. Depois teste a sua. Se quiser montar uma partida para seu filho, escolha Criar um jogo. | O Dedé tá num jogo que você nunca viu. Olhe uma rodada inteira e escolha o que dizer. |
| 6. Quem tá do outro lado? | Em cada cena, escolha o que você diria e veja o que seu filho pode responder. Se a chamada cair, comece por “A conversa ficou pra depois”. | Três conversas que acontecem pela tela. Em cada uma, escolha o que você diz. |
| 7. Dá pra concluir isso? | Compare o que duas fontes mostram. Escolha o que já dá para afirmar e combine onde conferir. | O Dedé fez uma pergunta e apareceram três respostas. Em qual dá pra confiar? |
| 8. Ateliê de ideias | Monte um convite a partir do que seu filho gosta de fazer. Depois, ajuste a seta de um mapa na tela até outra pessoa conseguir entender. | Veja três pedidos, responda um “ficou bom?” e leve um pedido pronto pra casa. |
| 9. O esconderijo do filhote | Agora quem cria o jogo é você. Escolha o esconderijo e duas pistas, teste uma rodada e conserte se precisar. | Um jogo de três telas pro seu filho jogar. Você responde as perguntas, e ele vai aparecendo. |
| 10. Antes de ir | Escolha uma situação, o que deseja proteger e quanto tempo consegue acompanhar. Adapte o convite e faça uma revisão depois de experimentar. | Responda de novo às perguntas do começo do curso e veja o que mudou. |

- Na aula 10, a atividade de hoje, “Meu combinado da semana”, sai. O que ela pergunta já está no plano.
- As falas que mostram a página do curso, “Criar um jogo” e o plano são gravadas **com a tela real, depois que as ferramentas estiverem no aplicativo**. Estão no quarto vídeo da aula 5 e no terceiro da aula 10. O quarto vídeo da aula 5 e o terceiro da aula 10 avisam que a ferramenta abre ao concluir a aula. Uma das falas da aula 1 cita as ferramentas sem mostrar.

## Para quem programa

### O que eu digo agora?

- A chave é `dizer`. Só o curso que a habilitar exibe a ferramenta. O servidor libera as frases depois de conferir a matrícula e a aula escolhida no Admin. A página “Aconteceu algo estranho” fica acessível desde o primeiro dia.
- Rode `bun packages/familia/scripts/dizer.mjs` ao editar `situacoes.txt`, os assuntos ou a arte. Confira com `--check`. Os interesses 7 e 8 usam “uma coisa que você adora”.
- Os cinco grupos de desenhos chegam em segundo plano. A situação e o tempo vivem só na memória da tela. O histórico registra o passo. Não envie a escolha para logs, métricas, voz remota ou servidor.
- A linha da aula usa o identificador da atividade e a ordem do curso. Confira as telas e a navegação sem internet no fluxo `familia-larguras`, em Chromium e WebKit.

### Dados das atividades

- O provedor FamilyActivities recebe os dados do curso e a ficha ativa. O mapa guarda até três assuntos e os usos por assunto. A primeira ficha pode aproveitar o mapa antigo. Cada filho mantém seus jogos e combinados.
- Os blocos usam `activity.type = platform` e um `readyId` do registro em core/course-tools. Os exemplos ficam em `docs/propostas/vilao-em-aliado-2026-12-30/atividades`. As aulas agrupadas ficam em `aulas-teste`.
- As respostas inicial, final e semanal ficam na ficha privada da conta por curso. O Admin recebe contagens de opções a partir de cinco respostas em cada pergunta. A fila do plano envia o convite uma vez a partir do sétimo dia, com tolerância de três dias. O teste exige o modelo `plano-pergunta-semana` e um destinatário de teste autorizado.
- Todo texto que fala do filho tem a versão com “ele” e a versão com “ela”.
- As 425 ideias já estão revisadas em `interesses.txt`: o último campo diz o que a tela permite. `ideias.ts` lê o arquivo e faz a versão com “ela”; o sinal ~ marca o “ele” que não é o filho. “Onde isso ajuda” vem do texto por habilidade que já existe em `mapa-interesses.js`.
- As 425 frases do dia corrido estão em `pistas.txt`, uma para cada ideia. Cada linha traz o uso, “onde olhar”, “me conta depois” e o que reparar. `lerPistas` e `fraseDaPista`, em `ideias.ts`, leem o arquivo e montam a frase. A marca `{quando}` é a hora que a pessoa escolhe na ferramenta (no jantar, no carro, antes de dormir, quando eu acabar). A vírgula no fim de “onde olhar” é da frase inteira e não aparece no campo.
- **As ideias têm três idades.** `interesses.txt` e `pistas.txt` valem dos 8 aos 11 anos. `idades.txt` traz as mesmas 425, no dia com tempo e no dia corrido, para até 7 anos e para 12 ou mais. `lerIdades` e `ideiaDoDia`, em `ideias.ts`, escolhem a linha certa pela idade. As três ferramentas que usam ideia seguem a mesma regra.
- `plano-geral.txt` guarda o que é só do plano: as outras frases que servem para qualquer vídeo ou jogo, o que deixar pronto no dia sem poder parar, a dica de cada habilidade da aula 2 e a dica de cada idade.

### O Plano Telas Aliadas

- **Abre sempre em “Hoje”** quando já existe uma semana guardada. Sem nada marcado hoje, mostra os próximos dias e pergunta como a pessoa está. Um toque traz a ideia, e a semana não muda. Na primeira vez, abre em “Em quais dias você quer usar o plano?”.
- **A pessoa marca de um a sete dias** e diz como vai estar em cada um: com tempo, corrido ou sem poder parar. Os tipos podem se repetir. Cada dia já vem marcado pelo que ela respondeu na aula 3; quem não respondeu começa em “Corrido”.
- **O dia responde de que jeito ela ajuda.** Com tempo é fazer junto, corrido é dar uma pista e sem poder parar é uma atividade que orienta. O plano não pergunta isso de novo.
- **Como a semana sai pronta:** cada dia recebe um uso, um interesse e uma frase. O primeiro dia usa o que o filho mais faz na tela, marcado no mapa da aula 1. Os outros passam pelos cinco usos sem repetir antes da hora, e os interesses se revezam. Entre as ideias que cabem, vem primeiro a que treina o que a pessoa marcou na aula 2. A lista `@treina` liga a habilidade da ideia à habilidade da aula 2.
- **Nada se repete** antes de acabar: o plano guarda as frases usadas e mostra as novas primeiro. Cada interesse tem dez ideias por idade. Quando as de um interesse acabam, ele usa “Outra frase” e convida a acrescentar outro assunto.
- **Tudo se troca com um toque:** o tipo do dia, o uso, o interesse e a frase. Trocar um não apaga os outros dias. “Mudar do meu jeito” abre a frase inteira num campo, com a hora de contar. A frase mudada fica guardada e não é trocada sozinha.
- **Dia sem poder parar:** primeiro o que a pessoa já usou num dia assim ou criou em “Criar um jogo”. Depois, a sugestão da idade. Se ela responde “Ainda não” em “Ele já faz sem ajuda?”, o plano sugere fazer a primeira vez num dia com tempo e escolhe outra para este.
- **“Como foi?” ajusta a semana seguinte.** Deu certo: continua o uso e troca o interesse. Ele não quis: a pessoa escolhe o que muda, a hora, o uso ou o interesse, e o resto fica. Não deu tempo: a frase vai para outro dia. Dia sem resposta não conta como falha e não gera cobrança.
- **Sem mapa**, o plano pergunta idade e interesse na própria tela e usa as frases que servem para qualquer coisa enquanto a pessoa não escolhe.
- A partir dos 12 anos, no dia corrido, o botão principal é “Copiar a mensagem”. No celular, ele vira “Mandar a mensagem” e abre os aplicativos de conversa do aparelho. Antes dos 12, é “Ouvir”.
- “Como fazer” sai do fechamento do vídeo certo: as aulas 4 a 8 são os cinco usos, e os vídeos 1, 2 e 3 de cada uma são os três tipos de dia. “Rever esse pedaço” leva a esse vídeo.
- O lembrete manda a frase do dia por e-mail, na hora que a pessoa escolheu, só nos dias marcados.

### No celular, no tablet e no computador

**Funcionar bem nos três é requisito permanente da Família, de toda ferramenta e de toda atividade (decisão de 01/01/2027).** Vale pra tela nova, pra ajuste e pra pedido feito ao Codex. A maioria das pessoas vai fazer tudo pelo celular, então cada tela começa por ele.

- **O alto da tela é baixo e igual nas três ferramentas:** uma linha para voltar ao curso, o nome, o filho e o “Pra quê”. Sem outra frase de apresentação. A primeira pergunta ou a frase do dia aparece sem rolar num celular de 360 × 640.
- **No plano, a tela de hoje começa pela frase.** Logo embaixo vêm trocar o dia e contar como foi. “Como fazer” fica fechado, já diz a parte da pessoa e abre com um toque.
- **No tablet em pé**, a Família usa a barra de cima e as abas de baixo do celular, com o meio largo: dois dias ou dois cartões por linha. **De 1024 px em diante**, o menu do lado aparece e o meio estreita, então a tela se arruma pelo espaço dela, e não pelo da janela.
- Nada passa da largura da tela, a partir de 320 px. Botão e opção têm 44 px ou mais. Campo de texto tem letra de 16 px ou mais. Nenhuma palavra quebra no meio, e nada depende de passar o mouse.
- **A atividade dentro da aula segue a mesma regra.** Ela fica num espaço mais estreito que a tela, e é esse espaço que conta.
- As telas do desenho são conferidas em 320, 360, 390, 412, 768, 1024, 1280 e 1440 com `node gen/monta.mjs <telas> --larguras 320,360,768,1024`. No aplicativo, a prova roda no navegador nas mesmas larguras.

### O resto

- A aula 1 ganha uma parte antes do primeiro vídeo (“Antes de começar”). “Antes de ir” fica na última parte da aula 10, depois do vídeo, como nas outras aulas.
- O Plano Telas Aliadas sai de dentro das aulas. Hoje ele é um bloco que se repete nas dez, e o que a pessoa marcou no mapa passa para a ferramenta.
- **Cada frase da atividade tem a própria reação**, a própria barra e a própria linha no resumo. Não existe frase sem resposta nem “tente outra vez”.
- **“Vou tentar” guarda a frase**, a aula e o filho. A atividade da aula seguinte lê o que ficou guardado e mostra “Da última vez, você ia tentar”. As três respostas são as mesmas do “como foi?” do Plano Telas Aliadas.
- **A frase de casa sai do banco**, pelas mesmas funções do plano, com o assunto, a idade e “ele” ou “ela”. Ela não fica escrita dentro da atividade.
- O texto de apresentação de cada atividade é um só. O da tela e o da tabela “Texto novo” são o mesmo.
- O desenho da aula 4, o jogo da aula 5 e a história da aula 9 são feitos por nós e rodam dentro da atividade.
- As atividades são telas da plataforma que aparecem dentro da aula. Assim elas trocam de filho, buscam a ideia na idade dele, usam a voz e guardam o que a pessoa combinou de tentar.
- Texto escrito pela pessoa precisa de campo próprio, de botão para apagar e de entrar na exclusão da conta.
- “Criar um jogo” usa o motor do Jogo de Treino, gerado por script com conferência, para não virar uma cópia que envelhece.
- As ferramentas do curso ficam num campo do curso (quais, em que ordem e o título), com uma lista fechada das que a plataforma tem. Serve para qualquer curso. Não há bloco de ferramenta dentro da aula.
- **A lista de informações é uma só**, no código da plataforma: nome do filho, menino ou menina; idade do filho; assuntos que ele adora; o que vale a pena ele exercitar; como costuma ser um dia comum. A ferramenta declara as que precisa, e a atividade declara as que recolhe. Informação nova entra na lista antes de ser usada.
- Na atividade, a declaração é um campo do bloco “Exploração interativa”. O arquivo da aula leva o campo, e a importação aceita. A atividade guarda a resposta com o nome da lista. Um teste abre cada atividade do curso e confere se ela guarda mesmo o que declara.
- A resposta fica guardada por pessoa e por curso, e por filho quando há mais de um. Ferramenta e aula leem pelo nome da informação. Hoje o plano só reconhece o mapa deste curso, pelo endereço do curso e por uma marca dentro do HTML (`family-interest-map.ts`), e isso não serve para outro curso.
- O verificador cruza as duas listas com a ordem das aulas. Ele roda na aba “Ferramentas” e em “Revisar e publicar”, junto dos avisos que a aula já tem. **Avisa e nunca impede de publicar.**
- Antes de começar, a ferramenta confere o que já foi respondido e pergunta só o que falta. A resposta vai para o mesmo lugar da atividade.
- **Quem decide se a ferramenta está aberta é o servidor**, pela conclusão da aula que ele já guarda. A liberação fica registrada por pessoa e por curso, e não volta atrás. O endereço direto e a rota da ferramenta também respondem “ainda não abriu”.
- A resposta dada nas aulas continua sendo guardada antes de a ferramenta abrir.
- Se a aula escolhida sair do ar ou for apagada, ninguém fica preso: a ferramenta fica aberta e o admin avisa.
- As doze telas de atividade (as dez das aulas, “Antes de começar” e a escolha do fim da aula 2) são cadastradas como “Exploração interativa”, com o tipo “Atividade pronta da plataforma”. O pedido completo está em `PROMPT-CODEX-dez-atividades.md`.
- O filho não recebe nota, e a tela não promete resultado na escola.

## Para quem atende

- “Não sei por onde começar”: aula 1, até o mapa. Depois da aula 3, “O que eu digo agora?”.
- “Tenho dois filhos”: toque no nome do filho, no alto da atividade, e em “Acrescentar outro filho”. Cada um tem o próprio mapa e o próprio plano.
- “A ferramenta tá com cadeado”: ela abre quando a pessoa conclui a aula escrita no cartão. Confira se ela tocou em “Concluir aula”.
- “Ele não quis”: “Plano Telas Aliadas”, na página do curso, botão “Ele não quis”. A pessoa escolhe o que muda na próxima: a hora, o uso da tela ou o interesse.
- “Minha semana é toda corrida”: no plano, marque os dias como “Corrido”. Cada um recebe uma frase diferente.
- “Mudei de ideia sobre o que marquei”: “Fazer de novo” na atividade da aula. O plano acompanha.
- Relato de perigo com a criança: mande abrir “Aconteceu algo estranho” na hora.
