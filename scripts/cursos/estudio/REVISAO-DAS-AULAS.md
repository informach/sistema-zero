# Guia de produção e revisão das aulas animadas

Use este guia ao iniciar uma aula, ao revisar o trabalho de outra pessoa e antes de fechar o MP4. Para executar o Estúdio, consulte o [manual técnico](README.md). Abra também o roteiro, a receita, as notas de câmera, o manifesto e a atividade da aula específica. Registre o que conferiu na ficha no fim deste arquivo.

## 1. Antes de produzir

- [ ] **Confira o curso da vez por inteiro, mesmo que a trilha já tenha sido revista:** artes, jogo funcionando, passo a passo igual ao jogo, didática clara e simplicidade para a criança. Ajuste na fonte antes da voz. A lista completa está em [Conferir tudo antes de gravar](../../../docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md#conferir-tudo-antes-de-gravar-e-o-ritmo-do-vídeo-direção-de-24122026).
- [ ] Identifique a faixa, o objetivo da aula, o que o aluno já sabe e o que vai conseguir fazer ao terminar. Compare com o guia pedagógico e com a interface da faixa. No Faísca, use o [alinhamento de 5 e 6 anos](../../../docs/aulas-interativas/faisca/ALINHAMENTO.md) e a aula 1 de Computação como referência de ritmo.
- [ ] Abra o projeto inicial e resolva a atividade de verdade antes de gravar. Liste o que a abertura promete e onde cada coisa acontece. Se o gato só anda e pula, anuncie essas ações. Explique cada bloco que já veio pronto. Mostre a construção passo a passo quando a criança puder fazer sozinha. Divida uma sequência longa em aulas com resultados próprios.
- [ ] Confira a continuidade com as partes anterior e seguinte. Comece cada retomada com uma frase e uma imagem que recuperem a situação. Quem parou ontem precisa reconhecer o ponto de partida e quem acabou de assistir deve poder seguir sem uma segunda introdução longa.
- [ ] Leia em voz alta. Faça uma pergunta por vez, dê tempo para responder e só então mostre a solução do exemplo. Separe um pedido de gesto da resposta. Após “O que o gato fez por último?”, espere, mostre a ação e nomeie o bloco. Confira a entonação da gravação.
- [ ] **Confira a receita de cada bloco:** onde ele mora (a cor e a figura da gaveta), como é e como se chama, o que faz e o que mudou na mesa. Nada de “vai ali” ou “ponho o Andar”. No máximo um bloco nunca visto por parte. No exemplo, um passo por vez, com a fala, a seta e o movimento na mesma direção. Compare com a faixa anterior: a nova precisa explicar melhor. As regras estão em [A receita para explicar um bloco](../../../docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md#a-receita-para-explicar-um-bloco-direção-de-24122026).
- [ ] Faça a criança chegar à atividade sabendo qual é a primeira ação e como perceber se funcionou. Use “Agora é a sua vez!” com uma pista visual. Deixe a navegação entre partes para o player. No Faísca animado, ensine sem depender de leitura, apostila ou material complementar. Preserve os cursos antigos fora da revisão.

## 2. Exemplo, desafio e atividade

- [ ] Mantenha a regra entre o exemplo e a atividade. Se mudar o objeto, faça a ligação em voz e imagem. Ao passar do som para o ventilador, mostre nos dois o comando de ligar. Ao procurar o ursinho, mostre o escuro, o gesto no interruptor, a luz e só então o ursinho visível.
- [ ] Demonstre um exemplo resolvido e reserve uma escolha para a criança. No calendário, localize o dia de partida, mostre como avançar e onde parar antes de propor outra data. Mostre no convite o estado inicial real, com as mesmas quantidades, posições e controles.
- [ ] Quando a criança pode escolher, diga isso com todas as letras: “Eu vou deixar nesta casa, mas, no seu jogo, você pode escolher a casa que quiser.” Mostre na tela todas as opções que valem, depois de provar no jogo que valem. Na “sua vez”, repita a mesma escolha da demonstração e lembre que pode ser ela ou outra. Diga o que fazer se não funcionar. O desafio extra vem depois, separado e com “se quiser”.
- [ ] Abra a atividade sem rever o vídeo. Teste em tela pequena e por toque, incluindo uma escolha errada, nova tentativa, acerto, conclusão e retomada. Verifique o que o sistema aceita, a mensagem que devolve e quando permite avançar. O vídeo não pode comemorar um acerto que a criança ainda não fez.
- [ ] Veja as ilustrações no tamanho em que aparecem no jogo. Cubra as palavras e confira se reconhece objeto, ação e resultado. Revise também a arte da atividade. Exemplos que já exigiram correção incluem a semente na mão, a bola que parecia furada e as abas da caixa que pareciam orelhas.
- [ ] Em ações de dois toques, o dedo sai da peça antes de indicar o destino. Confira os dois instantes e a passagem entre eles. Dois ponteiros juntos podem sugerir um toque simultâneo. Para a mão amarela do Explorador, `conferir-dialogos.ts` verifica a sobreposição também no pacote reaberto.

## 3. Palco e controles de Criação de Jogos

Consulte as [regras de montagem e os testes por jogo](../../../docs/aulas-interativas/faisca/criacao-de-jogos/producao-flat2d/README.md#regras-dos-vídeos-de-montagem). Faça cada passo em uma sessão limpa e na continuação de um projeto.

- [ ] Comece pela tela real. Mostre o personagem selecionado, a categoria da gaveta, o bloco tocado e o encaixe obtido. Distinga o bloco Começar da bandeira verde. Mostre se o jogo está parado ou rodando e quando parar para editar.
- [ ] Use toque quando ele basta. Teste a posição em que o bloco entra. Se for preciso segurar e arrastar, mostre o percurso e a soltura. Em Repetir, confira se o segundo bloco ficou dentro ou fora. Para dois passos na mesma direção, prefira mudar o número em Andar.
- [ ] Para mostrar a direita do personagem de frente, use `mao-direita` e confira a mão erguida à esquerda da tela. `mao-pare` continua sendo o gesto de parar. Ao mudar o ponto de vista, confira a mão, o sentido do olhar e as setas na atividade e no vídeo. A resposta deve aparecer depois da pausa de previsão.
- [ ] Faça a mão chegar ao alvo antes do nome e tocar na palavra correspondente. Dê tempo a cada passo, retire a mão e mostre o resultado. Repita a sinalização até o último comando, inclusive na vez da criança.
- [ ] **Ouça a explicação inteira sem olhar a tela.** A voz mantém o ritmo de conversa, inclusive na vez da criança. Elimine esperas repetidas entre frases. Guarde o silêncio para pensar, fazer junto ou observar um resultado. Depois reveja a imagem no ritmo normal. A mão chega durante a fala, o bloco encaixa à vista, o jogo termina o movimento e a criança vê o que mudou antes do corte. Confira também o tempo entre as partes.
- [ ] Se a fala pede para seguir um caminho com o dedo, o personagem deve acompanhar o trajeto enquanto a criança faz junto. Um único gesto de apontar guarda a posição inicial do alvo. Divida o caminho em pontos visíveis e direcione a mão para cada um com `junto=True`. Omita `segundos` nos gestos intermediários e defina a duração no último para voltar ao repouso uma única vez. Confira a mão no início, no meio e no fim da pausa. Veja a seta em `tesouro_explorador.py`.
- [ ] Teste os controles na largura da aula. Um botão que aparece ao lado de “Ver como” no computador pode ficar embaixo no celular. Antes de exportar, avance quadro a quadro no instante de trocar a tela. O botão e seu destaque devem sair junto com o painel. Se a receita usa `seca: true` em um controle, confira a transição da base e das sobreposições.
- [ ] Desenhe os botões na interface real. Com o Estúdio expandido, Verificar projeto fica à direita em Objetivos do projeto, abaixo do editor. Enviar meu projeto aparece na parte de entrega, na barra superior junto de Reduzir. Aproxime com os controles vizinhos visíveis. Diferencie esse botão do Enviar dentro da janela.
- [ ] Confira o recado opcional “Como foi montar o seu jogo?” e o pedido de ajuda. Teste escrita e ditado, com e sem permissão de voz. Não prometa um microfone que pode estar indisponível.
- [ ] Marque cada verbo da narração no MP4. Veja a primeira demonstração, as retomadas, o exemplo errado, a correção e o convite final. Confira em movimento e em três quadros, antes, durante e depois. Se o sapo pula, veja impulso, ponto alto e pouso. Se a estrela foge, acompanhe o contato, o novo lugar e o placar. Conte um a um. Mostre a festa só na meta e toque o som só depois de programá-lo, salvo ao apresentar explicitamente o jogo pronto.
- [ ] Compare os resultados. Em De novo, de novo!, três pulos com o sino fora produzem um toque no fim. Dentro, há um toque a cada pouso. Em Pega três estrelas!, mostre a diferença entre correr, encostar, mudar de lugar, marcar pontos e terminar. Rode os [testes dos passos](conferir-passos-cena-viva.ts) e confira também um erro plausível.

## 4. Arte, elenco e movimento

- [ ] Use a paleta, os cenários, a tipografia e o elenco da faixa. Preserve o desenho flat 2D aprovado, com camadas SVG editáveis. Crianças precisam de silhuetas claras e gestos legíveis. Para adolescentes, use as versões da idade e exemplos da rotina deles. Para adultos, ilustre situações concretas como recolher os pratos, fazer o trabalho do sistema solar ou trocar figurinhas. Use texto breve de apoio em todas as idades.
- [ ] Nos cursos para pais, confira [quem apresenta e quem demonstra](../../../docs/aulas-interativas/pais/README.md#quem-apresenta-e-quem-demonstra). Dedé tem 12 anos e Debinha tem 8. Nos outros cursos, use os avatares da idade prevista, inclusive André e Débora quando adultos. Vivianne Lima, a Vivi, é psicóloga convidada. Preserve os traços aprovados de cada um. Use o SVG oficial do Zappy e confira os braços espelhados.
- [ ] Na primeira aula para pais, confira nome e formação em duas linhas na imagem. Leia a fala em voz alta. Ela soa como uma conversa? Retire travessões e apresentações de currículo. Confira o espaço das legendas.
- [ ] Corrija na fonte apenas a camada com problema. Compare antes e depois em repouso, aceno, apontar, braços erguidos e palmas. Preserve rosto, corpo, proporções de mãos e identidade. Confira cabelo atrás do pescoço, braços à frente do cabelo, gola, colar completo, alças, cotovelos, cintura sem faixas soltas e pés frontais. Mantenha o casaco leve e a calça ajustada da Helena.
- [ ] Em contagens, mantenha origem e destino visíveis. Cada objeto atravessa uma vez, no número falado. Atualize os totais quando a ficha mudar de lado e confira a soma nos dois lados. Se a quantidade for a resposta, segure o gesto até o fim da pausa. Para mostrar dois, use `mostrar-dois`. Confira o afastamento do cabelo de quem está ao lado.
- [ ] No aceno, palma para a frente. Ao apontar, indicador legível, polegar proporcional e outros dedos recolhidos, sem parecer um dedo médio levantado. Nas palmas, conserve a mão original e a orientação até o contato, dedos e palmas juntos, sem torcer, encurtar ou empilhar contornos. Confira o afastamento e o som no quadro do encontro.
- [ ] Na imitação, Dedé, Debinha ou quem conduz faz o gesto junto durante o tempo de resposta. Em uma pergunta de previsão, espere sem revelar a resposta com olhar, gesto ou destaque. Mude olhos, sobrancelhas e boca conforme a intenção. Confira surpresa, dúvida, alegria, cansaço e a volta ao repouso, inclusive nas cenas sobre carinhas.

## 5. Câmera e montagem

- [ ] No “Oi!”, enquadre quem fala desde o primeiro quadro, próximo e centralizado. Abra para o conjunto e depois aproxime o objeto, o controle ou o palco que importa. Garanta espaço para mãos e direção das setas. Ao comparar ou contar, sustente o enquadramento. Confira o [guia de câmera](CAMERA.md).
- [ ] Deixe a aula limpa. Logo, nome do curso, número da aula, parte e progresso ficam na plataforma. Use cenas, ilustrações ou capturas da ferramenta real quando ajudarem a entender. Mostre para qual lado vai a seta e o deslocamento correspondente.
- [ ] Quando a entrega reunir partes, gere um MP4 por aula com três segundos livres em cada junção, 45 quadros de cada lado a 30 fps. Termine ações e caudas de som antes da margem. Dê tempo à transição sem consumir a fala seguinte. Confira o primeiro quadro, cada corte e os últimos 15 segundos com e sem áudio.

## 6. Voz, boca e efeitos

- [ ] Ouça cada efeito sobre a fala no MP4, especialmente sons de personagens, palmas, sino e cliques. A voz tem que continuar inteira. A montagem compara a narração isolada com o áudio decodificado de cada parte antes de unir. Se acusar fala apagada, confira o trecho na voz, na mixagem e no vídeo. Não resolva cortando a sílaba ou criando outra pausa.
- [ ] Ao incluir um som, declare duração, síntese e ganho. Rode `bun test scripts/cursos/estudio/efeitos-de-voz.test.ts`. Um ganho indefinido apagava 360 ms de fala durante o efeito de bichinho. O teste cobre os 22 efeitos e a queda da voz no áudio final.

- [ ] Use as vozes aprovadas do ElevenLabs via MCP. Reaproveite as tomadas validadas. Dedé e André usam AndrePro, Debinha e Débora usam DeboraPro e Vivi usa ViviPro. Preserve o tom e o timbre das gravações originais em todas as faixas. Compare cada troca de voz no MP4 com a tomada original. Em citações diretas, mostre quem fala, use a gravação própria e mova só a boca correspondente. Confira também piscadas e a boca em repouso.
- [ ] A fala convidada substitui o trecho da voz guia. Ouça as duas bordas de **cada** participação, da frase anterior até a seguinte, no MP4 a 1× e a 0,75×. Procure sílaba repetida, final cortado, respiração interrompida e duas bocas falando. Compare com a faixa de voz isolada. O Estúdio procura silêncio junto ao corte e preserva o tempo da cena. Se não houver silêncio seguro, revise manualmente o alinhamento.
- [ ] Ouça **cada pausa** desde o começo da frase até a retomada, inclusive em instruções, contagens e ações no palco. Confira o áudio inteiro do MP4 da entrega em velocidade normal. Uma espera para observar o resultado só começa quando a palavra termina. Não acrescente uma pausa por frase.
- [ ] Antes de renderizar, rode `bun scripts/cursos/estudio/producao.ts conferir-pausas criacao-de-jogos-explorador 1`, trocando curso e número. A renderização e a união repetem a conferência, inclusive no reaproveitamento de um filme. A análise considera a voz sem efeitos. Se o silêncio inserido divide um som contínuo, a entrega é bloqueada. Se houver som curto isolado junto ao corte ou som no interior, confira a frase e a tomada original. O tempo do aviso é local à parte.
- [ ] Em “O robô explorador”, o alinhamento partiu “agora”, “solto” e “verde”. O fechamento de uma consoante pode parecer silêncio. Corrija `tratamentoVoz.tempos` na receita geradora com o SHA da tomada, sincronize o relógio da cena e refaça a parte. Verifique a boca, o toque e o resultado na tela. Só registre uma assinatura em `escutas-pausas.json` se ouvir uma pausa natural e explicar o que ouviu. A assinatura vincula o clipe, o áudio, as pausas e os avisos. Uma revisão diferente exige nova escuta.
- [ ] Confira também o interior da pausa. Ao montar uma nova revisão, o Estúdio avisa se detectar ao menos 60 ms consecutivos de som acima de −36 dBFS na voz isolada, desconsiderando 120 ms em cada borda. O tempo do aviso é relativo ao clipe. Confira também os cortes sem aviso, pois uma consoante curta pode passar pelo teste. Um intervalo marcado como silêncio pode conter fala. Em “Quando será que o sino vai tocar?”, a pausa dividia “Olha”. Corrija a marca de início da palavra, confira a abertura da boca e recalcule o tempo da parte seguinte.
- [ ] Escute cada sigla também na resposta curta. A mesma voz pode pronunciar a sigla corretamente na explicação e trocar uma letra depois da pausa. Para corrigir uma frase da própria narradora, grave a frase com contexto, use `regravacao: true` na fala correspondente em `dialogos` e confira o corte, a legenda e a boca antes e depois.
- [ ] Procure sons indevidos na tomada original, em `voz.mp3`, na mixagem e no MP4. Um bip antes de “Toque em Verificar projeto” já estava na voz isolada. Se o som estiver só na mistura, revise os eventos e a soma de volumes. Use zumbido, cliques, passos, palmas e sinos discretos e sincronizados. Compare a voz com a aula aprovada no mesmo volume. Meça intensidade integrada e pico real e confira cortes e distorções.
- [ ] Registre correções reproduzíveis na receita. Em `tratamentoVoz`, informe o SHA-256 da tomada, os pares de segundos de alinhamento original e corrigido em `tempos` e os intervalos de ruído entre palavras em `silenciar`. Use primeiro e último pares fixos. Os segundos são da gravação antes de pausas e margens. Confira [os dois exemplos do sapo](receita_de_novo_de_novo.py). Troca de gravação exige nova conferência.

## 7. Conferência e entrega

- [ ] Confira o MP4 exportado e o ZIP reaberto em outra pasta. Preserve o EdiAula com cada EdiSVG vinculado e editável, sons e legendas. O primeiro computador entrega o pacote para revisão manual ou por chat. A segunda pessoa fecha e exporta o vídeo. Quando pedirem MP4 para validação, entregue também essa prévia.
- [ ] Siga a [estrutura de pastas](README.md#onde-salvar-os-vídeos-para-validação). Deixe uma versão por aula ou vídeo solicitado com a legenda correspondente. Confira os links e o arquivo na pasta de quem vai assistir. Guarde fontes e histórico fora dela. Atualize a receita, o roteiro, as notas de câmera e o endereço do pacote no repositório. As tomadas e os ZIPs ficam no acervo privado.
- [ ] Para capas do Faísca, use as ilustrações do curso. A capa do curso leva só a imagem. Na capa de cada vídeo, inclua apenas o título da parte, um pouco acima dos controles do Vimeo. Guarde em `capas/` ao lado de `roteiros/`. Teste a miniatura no player.
- [ ] Quando houver pedido de publicação em staging, compare manifesto, ordem, vídeo e capa de cada parte, capa do curso e estado inicial da atividade. Teste como aluno novo que só a primeira aula está liberada e que concluir uma libera a próxima. Não confunda enviar código ao repositório com publicar aulas no admin.
- [ ] Antes de integrar, rode `bunx biome format --write art/aulas/direcao/criacao-de-jogos-faisca.json scripts/cursos/estudio/cena-viva-medidas.json` se tiver editado a direção ou as medidas da Cena Viva. Confira o diff e execute os testes do curso.

## Ficha para copiar nas notas de revisão

| O que registrar | Evidência da aula |
| --- | --- |
| Curso, aula, parte, versão, revisor | |
| Promessa, primeiro gesto e resultado testado no jogo | |
| Erro proposital, nova tentativa e conclusão | |
| Primeiro quadro, gesto, expressão, alvo e efeito no palco | |
| Minuto da pergunta, pausa e resposta | |
| Minuto de entrada e saída de cada voz, boca e efeitos | |
| Cortes, volume, últimos 15 segundos e reprodução sem som | |
| Caminho do MP4, legenda, ZIP reaberto e links conferidos | |
| Problema encontrado, correção na fonte e outros vídeos verificados | |
| Limitações ou pendências antes da publicação | |

## Falas breves e expressivas

Quando o MFA relata que o tamanho da busca impediu o alinhamento, `alinha.py` tenta uma vez com uma busca mais ampla na mesma tomada. Não há nova gravação nessa tentativa. Se aparecer o aviso, escute as bordas e compare o começo e o fim de cada palavra com o movimento da boca. Confira também se o silêncio entre palavras é real. Ajuste os tempos do convidado em `retiming` e os da narração em `tratamentoVoz` conforme a gravação. Rode `conferir-dialogos.ts` e ouça a troca de vozes no MP4.

## Conferência da entrega

Rode `python -B scripts/cursos/estudio/conferir_cortes.py "pasta da unidade"` com Python 3.11 ou superior e FFmpeg. Use a pasta da montagem que contém `unidade.json`. Para conferir as cópias, acrescente `--video "aula.mp4" --legenda "aula.pt-BR.vtt" --pacote "aula.zip"` com os caminhos de entrega.

O relatório separa as emendas das pausas internas e sugere onde ouvir sequências de quatro ou mais silêncios próximos. Assista a esses trechos com som. Uma sequência pode fazer sentido em uma contagem ou num jogo. Se for só uma espera entre frases, reposicione a ação durante a explicação. Efeitos sonoros podem esconder o silêncio da voz, por isso confira também a conversa inteira.

O objetivo continua sendo uma pausa de três segundos entre partes. O verificador sinaliza para revisão um silêncio medido abaixo de 2,9 s ou margem inferior a 1,3 s de cada lado até o áudio ou a legenda. Confira de ouvido as emendas e os efeitos e reabra o editável. A comparação de arquivos exige as cópias originais, antes da edição.
