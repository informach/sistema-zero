# Estúdio de aulas do Sistema Zero

Antes de gravar, abra o [guia de produção e revisão das aulas animadas](REVISAO-DAS-AULAS.md). Use a ficha do fim do guia para registrar o que foi conferido no jogo e no MP4.

Para **Estação Aberta**, consulte a [produção de Computação do Arquiteto](../../../docs/aulas-interativas/arquiteto/simuladores/GRAVACAO-COMPUTACAO.md). O guia reúne o caderno, o manifesto de cada aula e os comandos para recriar os editáveis e conferir os cortes.

**A entrega entre computadores é o ZIP editável do EdiAula.** Ele leva `aula.ediaula`, um projeto `.edisvg` por trecho, a imagem provisória de cada cena e uma faixa de áudio com as falas e efeitos sincronizados. O ensaio sem voz leva apenas os projetos e as imagens. Só a pessoa que fecha a revisão exporta o vídeo final.

## Onde salvar os vídeos para validação

Para o Faísca, use `Vídeos/Sistema Zero - Estudio SVG/Faísca/` e escolha a pasta do curso. Em `Computação`, `Matemática` e `Educação Financeira`, cada aula fica junto da sua legenda e da revisão. Em `Criação de Jogos`, use uma subpasta numerada por jogo.

| Pasta | Curso |
| --- | --- |
| 01 - Oi, Gato! | oi-gato |
| 02 - Toca que eu pulo | toca-que-eu-pulo |
| 03 - O caminho da estrela | o-caminho-da-estrela |
| 04 - De novo, de novo! | de-novo-de-novo |
| 05 - Acende e apaga | acende-e-apaga |
| 06 - Pega três estrelas! | pega-tres-estrelas |
| 07 - Meu jogo na mesa 3D | meu-jogo-na-mesa-3d |

No Explorador, a pasta é `Vídeos/Sistema Zero - Estudio SVG/Explorador/Criação de Jogos/`, com uma subpasta por jogo: `01 - O robô explorador` é o `o-robo-explorador`, e `02 - Cadê o pássaro` é o `cade-o-passaro`.

Mantenha na pasta uma única versão final de cada MP4. Use o mesmo nome de arquivo na legenda `.pt-BR.vtt` e links relativos na revisão. Preserve os projetos em `Projetos` e os pacotes em `Editaveis`. Ao substituir um vídeo, compare o arquivo entregue com a montagem, abra o ZIP e teste a reprodução no destino.

### Conferência do palco

- Reveja as frases que descrevem movimento, inclusive a primeira demonstração, as retomadas e a vez da criança. Quando a narração descreve a ação, confira o começo, o ponto alto e a chegada no MP4. Exiba primeiro o controle tocado e aproxime o palco para acompanhar o efeito inteiro.
- Se a aula começa com uma demonstração antes de montar os blocos, mostre o jogo em detalhe. Volte à mesa no estado real de partida. Nas perguntas de previsão, deixe a criança pensar antes de mostrar o resultado.
- Conte na imagem os passos, os pulos, os encontros e as mudanças no placar. Confira se cada som chega junto com a ação correspondente. Verifique a regra na atividade com o roteiro correto e com um erro plausível.

## Recebi uma aula para revisar

1. Baixe a revisão combinada em [editaveis no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/tree/main/editaveis). Com o EdiAula e o EdiSVG atualizados, dá para revisar sem instalar o Estúdio, configurar o ElevenLabs ou baixar o acervo inteiro.
2. No EdiAula, use **Abrir aula empacotada** e escolha o ZIP intacto. Salve a aula na pasta de trabalho. O aplicativo cria caminhos locais e refaz os vínculos. Extrair pelo Explorador e abrir só o JSON perde essa etapa.
3. Na faixa **Animações do EdiSVG**, use **Editar no EdiSVG** em cada clipe. A imagem inicial é provisória. Confira desenho, gestos, câmera e movimento da boca. Salve cada projeto, mesmo se a cena já estiver boa, e aguarde a atualização do clipe no EdiAula. A prévia de reprodução é gerada pelo EdiSVG ao salvar. O original continua editável.
4. Faça os cortes finos no EdiAula **depois** dessa primeira atualização, que ajusta o clipe à duração da animação. A faixa **Vozes e efeitos** já traz a mixagem. Se mudar a duração, confira os cortes e os áudios seguintes. Se mudar o texto falado, volte à receita e à gravação. Alterar a animação não troca o WAV da aula.
5. Confira a transição entre trechos, mãos, cabelo, sincronia da fala, pausas e som. Para passar adiante, use **Empacotar para outra pessoa (com as mídias)** com um nome de revisão novo. Verifique se os originais continuam presentes. Para finalizar, exporte no EdiAula em 1920 × 1080, 30 fps. Um ensaio silencioso não serve como versão final.

Para abrir pelo chat numa máquina com o Estúdio preparado, use o leitor nativo abaixo. Trabalhe na cópia indicada pelo comando. Preserve os IDs de prancheta e animação e os vínculos. Valide as mudanças com os leitores dos dois aplicativos. Abra e salve no EdiSVG depois de uma edição externa para atualizar a prévia. Continue pela revisão recebida em vez de gerar novamente a aula da receita.

```powershell
bun scripts/cursos/estudio/editavel.ts abrir "C:\Aulas\recebida.zip" "C:\Aulas\Revisao"
```

## Vou gerar aulas em outro computador

Use Windows 10 ou 11, Git com acesso à organização, Node 24.15.0, pnpm 9.15.0, Bun 1.3.11, Python 3.11 ou posterior, FFmpeg e ffprobe no PATH. O leitor nativo usa tar.exe do Windows. Os repositórios são irmãos na mesma pasta. Use um caminho curto. Com SSH configurado, execute uma vez em uma pasta de trabalho nova.

```powershell
git clone -b staging --single-branch git@github.com:informach/sistema-zero.git
Set-Location sistema-zero
.\scripts\cursos\estudio\preparar.ps1
.\scripts\cursos\estudio\abrir.ps1
```

O preparador clona os dois irmãos ausentes na main, instala as dependências, verifica o SHA-256 dos insumos, copia o que falta e reconstrói a fila. Preserva arquivos locais divergentes e interrompe a importação. Com HTTPS, clone os irmãos manualmente antes. O painel abre em http://127.0.0.1:48726/. No computador original também há um atalho em Vídeos → Sistema Zero - Estudio SVG.

| Local | O que se mantém ali |
| --- | --- |
| [sistema-zero / staging](https://github.com/informach/sistema-zero/tree/staging) | Este guia, scripts, roteiros, identidades visuais, avatares, artes e receitas |
| [informach-apps / main](https://github.com/informach/informach-apps/tree/main) | Motores, editores, leitor e gravador nativo de pacotes. Referência testada em `fd792919` |
| [sistema-zero-aulas-producao / main](https://github.com/informach/sistema-zero-aulas-producao) | Acervo privado de vozes, alinhamentos, modelos de português e ZIPs de revisão |
| `.cache/estudio-aulas` | Trabalho local. O cache não é um backup das edições manuais |

Se os aplicativos de desktop ainda não estiverem instalados, com as dependências preparadas, use o código atualizado em `informach-apps`. Em dois terminais nessa pasta, rode `pnpm --filter @informach/edisvg dev` e `pnpm --filter @informach/ediaula dev`. O ambiente de desenvolvimento do EdiAula requer as ferramentas de compilação do auxiliar nativo indicadas no README do app. A compilação de teste não é uma distribuição instalada.

- **Sem acesso ao acervo**, use `-SemAcervo` para ensaios silenciosos. Para só atualizar insumos e catálogo, use `-SemInstalar`.
- **Para gravar novas falas**, instale micromamba.exe no PATH e execute o preparador com `-ComAlinhador`. Ele cria o ambiente pt se precisar. Confira a versão 3.3.7 do MFA. Autentique o MCP do ElevenLabs em cada computador. Nunca transfira tokens pelo Git. Os pacotes existentes e as tomadas alinhadas dispensam nova cobrança.
- Confira o catálogo atual com `bun scripts/cursos/estudio/producao.ts fila`. Os números dependem das receitas salvas e das tomadas disponíveis no computador.

## Primeiros minutos de cada sessão

**Antes de produzir qualquer aula, revise a sequência pela perspectiva do aluno.** Faça essa leitura mesmo quando outra sessão já revisou o curso. Se houver dúvida sobre o que a criança deve entender ou fazer, melhore a fonte e repita a revisão antes de gravar. Os testes de arquivo, som e câmera só cobrem a parte técnica.

**Teste de clareza para cada rodada**. Antes de gravar, ouça a última fala e abra o desafio. Depois faça o caminho inverso e abra a atividade sem rever o vídeo. Em cada caso, confira se a criança consegue identificar o primeiro toque, o que muda, quando parar e como terminar. Se houver duas ações, demonstre a passagem de uma para a outra com um exemplo já resolvido. Só peça a segunda ação no jogo quando ela estiver disponível. Repita a verificação no MP4 e no player, inclusive ao errar e tentar de novo.

1. Comece pelo Faça você. Leia a atividade implementada, o enunciado, a segunda instrução, as pistas e o resultado esperado. Liste cada ação. Para cada uma, identifique a fala e a imagem que dão à criança o conhecimento necessário. Confira se o objeto, a ordem dos controles e o efeito são os mesmos. Se o exemplo mudar, mostre e explique a ligação antes de pedir a ação.
2. Releia o roteiro como uma criança da faixa que pode ainda não ler. Ela sabe quem quer o quê? O que aconteceu, por quê e o que mudou? Há um único pedido por vez? Explique um termo novo com uma imagem conhecida. Corte saltos, informações concorrentes e perguntas que exijam adivinhar algo ainda não apresentado.
3. Para cada pausa, registre a pergunta, o que a criança pode fazer, a imagem durante a espera e a primeira fala depois dela. A resposta deve concluir a mesma ação. Se pediu para procurar, mostre onde estava. Se pediu um gesto, mostre o efeito dele. Separe o fim de uma história da próxima brincadeira.
4. Ouça cada parte isolada e reveja o ensaio sem áudio. Confira se a segunda parte recupera o contexto, se cada ação tem um efeito visível e se o convite final corresponde ao que o aluno encontrará. Anote as verificações nos planos da aula. Faça as correções no gerador, regenere os derivados e confira outra vez. Depois da montagem, repita o teste no MP4 ou na reprodução do editável.

Na [aula 7 de Computação do Faísca](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/REVIEW.md), a procura termina com o ursinho na cama. A brincadeira seguinte começa com outra lâmpada apagada. O Dedé usa o mesmo ventilador que a criança vai controlar.

### Preparação técnica

Se outro curso estiver em revisão e suas âncoras ainda não coincidirem com a fala, você pode trabalhar apenas no Faísca. No PowerShell, defina `$env:EDISVG_SOMENTE_FAISCA='1'` antes dos comandos. A fila dos três cursos fica em `catalogo-faisca.json`, separada da fila geral. Ao terminar, use `Remove-Item Env:EDISVG_SOMENTE_FAISCA`.

Para produzir o Explorador em paralelo, defina `$env:EDISVG_SOMENTE_EXPLORADOR='1'` no PowerShell e rode `python -B scripts/cursos/estudio/revisar.py`. A revisão dos quatro cursos gera `catalogo-explorador.json` com as mesmas verificações de texto e elenco. Ative uma faixa por vez. Ao terminar, use `Remove-Item Env:EDISVG_SOMENTE_EXPLORADOR`.

Nos jogos com várias aulas, use o nome da pasta do jogo e o número da aula para verificar exatamente as partes que irão no pacote. Por exemplo, `bun scripts/cursos/estudio/conferir-dialogos.ts cade-o-passaro 1`, `bun scripts/cursos/estudio/entregar-cena-viva.ts cade-o-passaro 1` e `bun scripts/cursos/estudio/revisar-camera.ts cade-o-passaro 1 --video=CAMINHO_DO_MP4`. O número no ID do clipe indica a posição do jogo na trilha. A divisão em aulas vem dos manifestos.

1. Confira branch, estado e atualizações nos três repositórios. Use `git pull --ff-only` em cópias limpas. Combine curso, aula, trecho e responsável pela revisão. Divida o trabalho por aula. Evite gravar a mesma fala ou editar o mesmo ZIP em paralelo.
2. Rode `bun scripts/cursos/estudio/unidade.ts diagnostico`. Procure o ID em `.cache/estudio-aulas/producao/diagnostico.json`. Confira roteiro em `docs/aulas-interativas`, direção em `art/aulas/direcao`, receita em `art/aulas/receitas` e desenhos em `art/aulas`. Se já há uma revisão manual, comece por ela.
3. No painel, use **Reler roteiros** e **Ensaiar aula**. Resolva pendências e confira as cenas antes de gravar. Use **ZIP editável do trecho** para uma parte, ou **Aula → ZIP editável da aula** para a unidade completa. Use **ZIP de ensaio sem voz** quando ainda faltar a locução.
4. O resultado aparece em **Vídeos → Sistema Zero - Estudio SVG → Editaveis → curso**. Copie o ZIP para `editaveis/<curso>/` no repositório privado, confira o arquivo e faça commit e push na main desse repositório. Avise qual é o nome exato da revisão. O Estúdio nunca publica sozinho.
5. Salve as receitas e artes no Sistema Zero. Para disponibilizar uma tomada nova, rode `python -B scripts/cursos/estudio/insumos.py --separar CODIGO` com o nome de base `voz-…` ou `fala-…` da tomada alinhada. Confira e versione a pasta criada em `tomadas/` apenas no acervo privado. No outro computador atualize o acervo e rode o preparador com `-SemInstalar`. Guarde no Git privado os pacotes que contêm edições manuais.
6. Confira também a atividade da aula, sempre. Rode `bun packages/community-kids/e2e-scenes/fixtures/serve.ts` e abra `http://127.0.0.1:5198/faca-voce?manifesto=matematica-olimpica/6`, trocando curso e número. Passe pelos dois momentos, com erro e acerto, no computador, no tablet e no celular. Arraste as peças, não apenas toque. Compare enunciado, dicas, personagens e cenário com o vídeo. Se algo não combinar, ajuste a atividade e as artes na mesma entrega. Os personagens são os do acervo flat 2D. Para levar um deles à atividade, use `ilustra-das-atividades.ts`.
7. Teste o reconhecimento no tamanho em que o aluno vê as figuras. Com o áudio desligado e sem recorrer aos rótulos, confira se dá para reconhecer **o objeto, a ação e o que mudou** em cada miniatura. Se a ação depender de uma explicação, redesenhe a silhueta ou mude o enquadramento. Confira mãos, direção do movimento, contraste e espaço para as marcas. No calendário, mantenha a figura da história visível depois do xis.
8. Termine a atividade no player antes de fechar o vídeo. Preencha todas as vagas em ordem errada e corrija pelo centro das peças, por toque e arraste. Confira se a pista ajuda, se é possível tentar de novo, se o acerto libera o momento seguinte e se o último acerto conclui a aula. Teste também quando já há uma peça sobre o destino. Se mudar a arte ou o estado inicial do jogo, atualize a cena correspondente no EdiSVG e confira a nova exportação. Registre o que verificou e crie um teste para o defeito corrigido.

### Comandos de autoria na raiz do Sistema Zero

```powershell
bun scripts/cursos/estudio/editavel.ts ensaio computacao-faisca 1
bun scripts/cursos/estudio/editavel.ts trecho educacao-financeira-arquiteto/olitef-arquiteto-fundamentos-a01-p01
bun scripts/cursos/estudio/editavel.ts trecho pensar-tambem-se-treina/video-a1-abertura
bun scripts/cursos/estudio/editavel.ts ensaio matematica-olimpica-faisca 1
bun test scripts/cursos/estudio/editavel.test.ts
```

O primeiro e o último exemplos geram ensaios silenciosos das duas partes. Os dois exemplos de trecho com voz exigem as gravações do roteiro atual. Para entregar uma aula com voz, troque `ensaio` por `aula` quando todas as tomadas estiverem alinhadas. Os comandos de autoria não geram MP4 nem solicitam voz. O teste com voz depende das tomadas da primeira aula do Faísca. Ele verifica a ida e volta com edições nos dois projetos.

## Faísca · assistir junto ou em dias diferentes

Cada aula tem duas partes. Abra a segunda sozinha antes de aprovar. Uma criança que perdeu o começo deve entender quem está ali, o que mudou e o que observar. Em seguida, assista às duas em sequência. Uma situação nova que já se explica dispensa recapitulação. Quando a resposta depende de um dado anterior, mostre e diga esse dado sem revelar a solução. Na lagoa, mostre os cinco patinhos antes de dois saírem. Na troca de cenário de Computação, reapresente os pares do jardim e só então passe para o céu.

- **Edição**. Nos três cursos do Faísca, cada projeto reserva 45 quadros antes da narração e 45 depois, a 30 fps. Entre dois trechos há 3 s de margem, além das respirações. A borda entre clipes é o corte. A imagem continua visível. Evite inserir uma segunda pausa ou quadro preto. As pausas para a criança responder são independentes.
- **Sincronia**. Na receita, indique o tempo em segundos desde o início da tomada ou prefira a frase exata. O Estúdio desloca as ações, legendas e bocas com a fala. Os tempos do projeto aberto no EdiSVG já incluem as margens. Na edição final confira a primeira e a última sílaba de cada parte e deixe a imagem em repouso antes de cortar.
- **Troca de quadro**. Uma peça com `seca: true` aparece e some em um quadro, sem transparência. Use em sequências curtas, como a placa que vira na aula 3 de Educação Financeira. Sem essa opção, a peça precisa durar pelo menos 0,42 s.
- **Transição opcional**. Em Peças, use Adicionar retomada visual para escolher um fundo inicial de 1920 × 1080, a frase em que começa a fusão e a duração de 0,2 a 2 s. O fundo aparece atrás dos objetos e personagens. Na segunda parte de Computação, o jardim é substituído pelo céu em 1 s quando a Helena pergunta “E quando escurece?”. Mantenha a pergunta e a pausa de resposta livres de pistas novas.
- **Esboço**. Onde ainda falta receita, use Ensaiar esboço. Confira o storyboard, a lista de peças, quantidades, posições, alvos, enquadramentos e gestos aproximados. Ajuste os movimentos, relacione as situações às ilustrações e salve a direção. Uma fala de personagem vai para Falas e precisa de uma tomada própria. O ZIP exige uma direção salva sem avisos.
- **Revisão de roteiro**. Atualize as fontes dos geradores, rode o `conferir.py` de cada curso e use Reler roteiros. Compare a fala com a gravação antes de reutilizá-la. Pilotos antigos e pacotes já enviados conservam o texto e o tempo da época.

As aulas com direção própria nesta revisão são Computação 1 a 9, Matemática 1 a 12 e Educação Financeira 1 a 5. As demais têm esboços de partida. Cada uma das 27 segundas partes começa com uma fala de retomada. Confira a correspondência entre o áudio e o roteiro vigente antes de gravar.

Na contagem da pipa da aula 5, a peça `guia` usa `ajustarAoRitmoDaFala`. Cada lado começa na palavra correspondente. Quando o intervalo até a próxima palavra ou o fim da cena é curto, o Estúdio encurta os passos desse lado na mesma proporção. Os outros movimentos mantêm os tempos da receita. Confira os quatro lados no ensaio e na gravação.

### Padrão para as próximas produções do Faísca

Use a aula 1 de Computação como referência para o ritmo, os enquadramentos e a participação da família. Confira o [convite da aula 4 de Matemática](../../../docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/aula-04.camera.json). O mesmo padrão vale para Educação Financeira e os próximos cursos do Faísca.

1. Comece com uma situação que a criança reconhece. Dê uma intenção ao Dedé ou à Debinha. O Zappy pode perguntar ou experimentar quando isso ajudar. Aproxime a câmera de quem fala e abra o plano para mostrar a consequência da ação.
2. Convide a criança a prever, apontar ou imitar. Espere, mostre o resultado do exemplo e explique como chegar a ele. Deixe o desafio do jogo para a criança resolver. A segunda parte deve funcionar mesmo em outro dia.
3. Compare o vídeo com a atividade implementada. Mantenha os objetos da história quando fizer sentido. Se mudar o exemplo, mostre em imagem e fala o que permanece igual. Apresente o estado inicial do desafio com as quantidades, posições e pistas corretas. Confira se é possível reconhecer a brincadeira sem ler.
4. Faça uma pergunta e preserve o tempo para pensar. Volte ao cenário com Helena ou Júlio em destaque, em plano médio ao lado do desafio. Mantenha as pistas visíveis, inclusive durante gestos. Diga **“Agora é a sua vez!”** e convide a fazer a primeira ação do jogo. Deixe a instrução dos botões de navegação para a plataforma.
5. Assista aos últimos 15 segundos com som e depois sem som. Confira a transição, a boca, a pausa e o espaço para o gesto. O aluno precisa entender o que vai fazer e ainda ter uma escolha. Verifique o roteiro, o projeto e o MP4.

Mantenha as aulas já aprovadas, incluindo Computação 1 a 9 e Matemática 1 a 3. Reabra uma aula anterior quando houver erro de conteúdo, problema pedagógico ou falha que prejudique a criança. Aplique os refinamentos de estilo nas próximas produções.

### Referências para a próxima aula de Computação

Trabalhe em uma aula por vez enquanto a equipe valida o fluxo. Leia o [guia de câmera](CAMERA.md) e o storyboard da aula escolhida. Use as [receitas das nove aulas](../../../art/aulas/receitas/computacao-faisca) como exemplos de enquadramento, duração e gestos. Preserve o avatar oficial e adapte os planos à ação de cada cena. Mantenha a tela livre de marca, número de aula e cabeçalhos.

- [Aula 1, versão de câmera aprovada](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-1-2026-12-22T18-06-27-366Z-b7d77f.zip). A Helena abre perto e ao centro. A segunda parte retoma o cordão no jardim antes da passagem para o céu.
- [Aula 2, versão para validação](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-2-2026-12-22T19-09-03-582Z-1bf14e.zip). A Helena mostra o gesto de corpo inteiro. O Zappy responde com voz própria. O voo só começa depois da espera. Consulte as [notas por fala](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-2.camera.json).
- [Aula 3, Uma coisa de cada vez](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-3.camera.json). A primeira parte tem 1.493 quadros e a segunda, 1.483. A primeira tem o Zappy e a Debinha. A segunda retoma o gesto antes de apresentar o Dedé. A montagem usa as vozes da Helena, do Zappy e do Dedé. Para localizar a revisão da aula 3, consulte o [acervo privado](https://github.com/informach/sistema-zero-aulas-producao/tree/main/editaveis/computacao-faisca).
- [Aula 4, Um voo até a flor](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-4-2026-12-22T20-00-15-064Z-266444.zip). As [notas dos 17 planos](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-4.camera.json) acompanham a demonstração da abelha, a pergunta do Zappy e o mapa. São 1.341 e 1.545 quadros a 30 fps. O corte fica em 44,7 s.
- [Aula 5, Onde o plano parou?](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-5-2026-12-22T20-16-29-652Z-b98d5a.zip). As [notas dos 16 planos](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-5.camera.json) mostram a torre da Debinha, o voo interrompido e a previsão com os joinhas. São 1.343 e 1.494 quadros a 30 fps. O corte fica em 44,77 s.
- [Aula 6, E se o tempo mudar?](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-6-2026-12-22T20-39-09-011Z-6b978b.zip). Acompanhe os gestos e as mudanças do céu nas [notas dos 20 planos](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-6.camera.json). São 1.592 e 1.778 quadros a 30 fps. O corte fica em 53,07 s.
- [Aula 7, O botão e a mudança](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-7-2026-12-22T21-20-10-235Z-1d5696.zip). Confira a procura do ursinho, a luz e a força do vento nas [notas dos 25 planos](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-7.camera.json). São 1.756 e 1.854 quadros a 30 fps. O corte fica em 58,53 s.
- [Aula 8, Guarde e encontre](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-8-2026-12-22T21-39-03-795Z-871c11.zip). Veja a miniatura e a troca das caixas nas [notas dos 27 planos](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-8.camera.json). O clipe do álbum tem 1.396 quadros e o das caixas, 1.784. O corte fica em 46,53 s a 30 fps.
- [Aula 9, Posso mostrar?](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/computacao-faisca/computacao-faisca-aula-9-2026-12-22T21-56-46-696Z-f9dbbb.zip). Consulte as [notas dos 28 planos](../../../docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-9.camera.json) para conferir a decisão sobre a flor, a chamada da Debinha e o descanso. O clipe do Dedé tem 1.844 quadros e o da Debinha, 1.888. O corte fica em 61,47 s a 30 fps.

Para conferir a instalação depois de importar o acervo, execute `bun scripts/cursos/estudio/producao.ts montar computacao-faisca 2`. O resultado esperado para esta revisão é de 1.336 e 1.816 quadros a 30 fps. Esse comando usa as tomadas existentes e não gera MP4. Para continuar uma revisão, abra o ZIP indicado acima. Para testar outras aulas sem gravações, use os ensaios abaixo.

```powershell
bun scripts/cursos/estudio/editavel.ts ensaio computacao-faisca 1
bun scripts/cursos/estudio/editavel.ts ensaio matematica-olimpica-faisca 2
bun scripts/cursos/estudio/editavel.ts ensaio olitef-faisca-fundamentos 1
```

## Produzir um trecho

1. Escolha o curso e a aula. Após mudanças da equipe editorial, use **Reler roteiros**. Confira a fala, o objetivo e o elenco. Os materiais de origem continuam na pasta editorial.
2. Defina as peças e os movimentos. Em **Ilustrações**, relacione cada situação à arte que mostra a ação. Vale em todas as faixas. Uma fala sobre figurinhas pede cartas entrando num álbum. Uma conta pede objetos, quantidades ou uma transformação que o aluno acompanhe. Use títulos e valores como apoio.
3. Em **Gestos**, escolha o ator, a pose e o alvo. Em **Sons**, ajuste os volumes. Em **Falas**, marque as citações diretas. Use **Salvar direção** e **Gerar prévia**. A prévia é silenciosa e tem duração estimada. Mude as posições e a câmera até que rosto, mãos, objeto e legenda possam ser vistos juntos.
4. Para uma fala nova, use o pedido de estimativa no MCP do ElevenLabs. Importe o MP3 e o identificador da geração. O painel calcula os tempos localmente. O painel não compra vozes. Uma intervenção pede a gravação isolada das palavras exatas do personagem. Preserve a gravação integral da narração. Se trocar o texto ou a voz de uma intervenção, escolha um novo nome de tomada iniciado por fala-.
5. Use **Montar com voz**. Em **Conferir trecho**, escolha até 30 segundos. Confira cortes, respirações, visemas e gestos em velocidade normal e lenta. Para uma conferência opcional, **MP4 para conferência** gera um filme do clipe.
6. Entregue o ZIP editável. **Copiar para Projetos** também guarda uma cópia local com arquivos de apoio. O kit de design contém ilustrações, personagens e paleta. Ele não contém a montagem da aula.

## Vídeos que se passam no Estúdio da Cena Viva

Para os cursos de Criação de Jogos da Faísca, a tela do editor existe em peças SVG extraídas dele. O passo a passo, as regras e os dois clipes de modelo estão em [Criação de Jogos · produção](../../../docs/aulas-interativas/faisca/criacao-de-jogos/producao-flat2d/README.md). O comando `filme-mudo` gera um vídeo do ensaio sem voz, para conferir gesto e câmera antes de gravar.

Para os cursos do Explorador, a tela vem do player da aula (`captura-explorador.mjs` e `arte_explorador.py`), e a receita de modelo é a de O robô explorador (`receita_robo_explorador.py`). O passo a passo está em [Criação de Jogos do Explorador · produção](../../../docs/aulas-interativas/explorador/criacao-de-jogos/producao-flat2d/README.md).

A mão que toca na tela, em todo vídeo novo, de qualquer faixa, é a `explorador-cv-mao`: vista pelas costas, com o indicador esticado e só o alto dos outros três dedos. A antiga (`faisca-cv-mao`) fica apenas nas sete aulas de Criação de Jogos do Faísca gravadas com ela. O `mao.test.ts` reprova a antiga em qualquer outra receita.

## Revisão 9

Na sala de pilotos, abra **Conferir os gestos dos 13 avatares**. O recorte mostra Helena e Debinha no primeiro filme a ¼ da velocidade. Use **Movimento** para conferir 25 quadros de cada personagem. Observe a passagem dos punhos por fora dos cachos, o enquadramento das mãos, a continuidade das mangas e a descida. Na primeira parte, confira também os instantes 26,6 s e 30,2 s. Ao alterar uma silhueta, rode `bun scripts/cursos/estudio/gestos.ts` e os testes. Preserve o contato das palmas e a posição de repouso quando alterar outro gesto.

- **Modelos** insere no rascunho peças independentes de uma fila, comparação, cópia, agrupamento, troca, reação, destaque, salto, condição ou orçamento. Defina posições e tempos conforme o roteiro. Os blocos usam a área central como ponto de partida. Revise sobreposições e pausas. A condição compara o valor com o limite e coloca a arte escolhida no ramo correspondente. Na reta, cada salto vale uma unidade.
- **Sincronia** abre a mixagem da cena montada, com o falante, a palavra, o quadro e o formato da boca. Use a onda sonora, a velocidade e os botões de avanço para selecionar a sílaba. Clique em **Ver quadro** e depois na região que deseja ampliar. A edição começa no primeiro quadro selecionado e termina antes do limite final. Use **Desfazer correção** para restaurar a revisão anterior. Renderize a nova versão depois de conferir.
- **Histórico** compara posições, tempos, arte e movimentos de peças das direções salvas. Recuperar traz a peça ao rascunho. Para recuperar uma peça do desenho use os comandos de fragmento abaixo.
- **Aula** lista as partes em ordem editorial, com pendências de direção, ilustração, gravação e filme. **Exportar kit deste trecho** guarda o ZIP em Kits. O novo leitor EdiSVG valida o manifesto, os arquivos SVG e a paleta. A tipografia usa fontes do acervo do aplicativo. O atalho de teste anterior pode ignorar o manifesto até a atualização do executável.
- Use **Ensaiar aula** antes de gastar créditos. **Prévia MP4 em lote** e **Unir prévias MP4** são opcionais para conferência. O ZIP editável independe dessas prévias. A contagem de quadros de um piloto antigo pode diferir da edição atual. A versão mais recente aparece na pasta com a data e hora mais altas.
- No **Registro deste trecho**, informe os minutos adicionais de acervo, autoria ou revisão. A aprovação é local e vale para aquele MP4. O diagnóstico contabiliza apenas os filmes aprovados que continuam atuais. Nenhuma ação do diário publica a aula.

## Direção que acompanha cada receita

Antes da gravação, abra o [guia de câmera e revisão por fala](CAMERA.md). Confira cada plano do storyboard no ensaio. Depois da montagem, gere a comparação com o MP4 e confira os cortes em movimento. Uma câmera fixa é adequada para ler, contar e comparar. Na apresentação, aproxime a pessoa e dê espaço ao gesto.

- Em todas as faixas, use o quadro inteiro para a explicação. Deixe logo, curso, faixa, nome e número da aula, parte e progresso na interface do player e no catálogo. A identidade vem da paleta, tipografia, cenários e personagens. Mantenha no vídeo as perguntas, exemplos, valores e demais textos que ajudem a resolver a atividade. Confira abertura, cortes, capturas de tela e encerramento, inclusive quando importar material de terceiros.
- Em cada troca de voz, ouça o MP4 desde a última palavra de quem narra até a primeira frase depois da participação. Confira a entrada e a saída em velocidade normal e a 0,75×. A fala do convidado substitui o trecho correspondente da narração. O Estúdio silencia os resíduos nas bordas quando encontra uma pausa segura, preservando a duração. Se ainda ouvir uma sílaba repetida, confira o alinhamento do áudio original e ajuste os limites antes de exportar. Confira também se só a boca de quem fala se move.
- Nos vídeos de família atual, Helena narra como mãe, Júlio participa da cena, Debinha tem oito anos e Dedé tem doze. Usar debinha-crianca e dede-inventor. Para histórias dos cursos por faixa, escolher as versões próprias daquela idade. O Zappy vem do SVG oficial. Ele entra em `atores` com `de` e `ate`, e aparece e some nesses tempos. Quando ele fala, a frase entra em `dialogos` com uma tomada `fala-…`: o Estúdio troca o trecho da narração pela voz dele e move a boca e as asas. O Estúdio anima a entrada curta do Zappy quando há espaço antes da pausa. Ajuste os demais voos no EdiSVG.
- Quando a fala é indireta, mostrar o acontecimento e a reação. Na fala direta, usar a tomada do personagem. Dedé e André usam AndrePro. Debinha e Débora usam DeboraPro. A idade muda o desenho. Preserve as vozes originais em todas as faixas, sem mudar o tom ou o timbre. No quadro da fala, só a boca de quem fala recebe visemas. Conferir o começo e o fim de cada palavra. O campo opcional retiming relaciona instantes do alinhador aos instantes conferidos na gravação.
- Salvar a pose em gestos. Uma indicação visual precisa de alvo, lado correto e indicador estendido. Apresentar sem alvo abre a mão. Apresentar com alvo seleciona o apontar para o lado da peça. O alcance do braço é limitado para manter as proporções. Um alvo distante recebe a indicação na sua direção.
- Ao revisar o figurino, conferir os 12 modelos em repouso e os atores em movimento. A gola acompanha o pescoço sem frestas. As duas pontas do colar de Helena chegam às laterais do pescoço. Nos casacos abertos, a blusa interna chega ao cós sem uma faixa do casaco no meio. Nas camisas por dentro da calça, a barra termina sob o cinto. Verificar também com os braços erguidos.
- Em palma, marcar o quadro de contato. Usar um único perfil espelhado durante toda a batida, com as proporções das mãos de cada personagem. Manter o traço simples dos dedos, sem pregas ou camadas extras. Preservar a trajetória e o tempo de contato ao ajustar o figurino ou o desenho da mão. A referência orienta apenas o movimento e o contato. Do início da aproximação ao afastamento, manter os dedos voltados para cima, sem virar as mãos e sem alternar desenhos. No impacto, alinhar os punhos na mesma altura e encostar as duas bordas em uma linha contínua das pontas dos dedos à base da palma por cerca de 0,13 s. Conferir também sem o fundo da cena, pois o pescoço pode esconder uma fresta. Conferir quadro a quadro se os punhos sobem e descem sem cruzar. A abertura anterior e o afastamento posterior são calculados para cada ator. A batida é única quando mais de uma pessoa bate no mesmo quadro. Em maos-ao-alto, as mãos giram até mostrar a palma. Não alterar os desenhos de repouso e de apontar para corrigir outro gesto.
- **Pausa viva.** A pausa é da fala. Com `esperaViva: true` na receita, os personagens piscam e balançam a cabeça enquanto a criança responde. Marque `junto: true` no gesto, na peça ou no efeito sonoro que acontece numa pausa de brincar; o storyboard também precisa marcar aquela pausa como `junto`. Fora dela, o Estúdio recusa qualquer gesto na pausa, menos `olhar`, `piscar`, `pensar`, `escuta`, `e-agora` e as expressões.
- **Expressões.** `cara-feliz`, `cara-triste`, `cara-brava`, `cara-surpresa`, `cara-preocupada`, `cara-cansada` e `cara-curiosa` valem para todo o elenco e pedem `segundos` (no mínimo 0,5). Elas mudam sobrancelhas, olhos e boca, e podem acontecer junto de um gesto do corpo. Enquanto o personagem fala, a boca é a da fala; `bocaApos` diz em quantos segundos a boca da expressão pode aparecer mesmo assim, para uma palavra curta como “triste”. Duas expressões seguidas emendam sem voltar ao sorriso. Para ver a prancha, rode `bun scripts/cursos/estudio/rostos.ts <pasta>`. O desenho fica em `expressoes.ts`.
- **Quem está fora do plano** leva `ocultar` com `firme`, principalmente quando a câmera anda entre dois planos. Sem `firme`, a pessoa aparece aos poucos atrás da tela.
- **Trocar só o fim de uma fala.** `python scripts/cursos/estudio/emendar_fala.py --help`. Ele guarda a tomada pronta até o corte e emenda a frase nova, com o volume ajustado. O registro diz de quais gerações a voz veio. Escolha o corte num silêncio, alinhe de novo e compare as palavras de antes com o alinhamento anterior.
- **Tirar uma frase do meio de uma fala.** `python scripts/cursos/estudio/cortar_fala.py CLIPE --velha TOMADA --tira começo:fim`. Ele não gera voz: junta o antes e o depois da tomada aprovada, com o texto novo do catálogo. Corte nas duas pausas em volta da frase, deixe uns 0,3 s de silêncio entre as que ficam e alinhe de novo. O `alinha.py` roda uma fala por vez: duas ao mesmo tempo apagam a pasta temporária uma da outra.
- **Peça que entra no corte.** Uma peça com `antes` surge aos poucos, e o cenário de trás pisca por 0,2 s. Use `seca` na parede, na moldura e no palco. Para conferir, olhe o quadro logo antes e os três logo depois de cada corte.
- **Vídeo já editado.** Se a parte nova tem a mesma duração e a mesma voz, a imagem pode ser trocada dentro do vídeo editado, sem mexer na música nem na vinheta. Um efeito novo da pausa, como a palma, é somado por cima da edição, no volume dela. Use `python scripts/cursos/estudio/trocar_imagem.py EDITADO ANTIGO NOVO SAIDA`. Ele acha onde a parte começa, troca só os quadros que mudaram e para se a edição tiver mexido na imagem desses quadros. A comparação e a saída usam BT.709. O trecho pode começar no primeiro quadro, mesmo sem vinheta. Se o efeito ultrapassar o som editado ou faltar uma referência de voz, confira o corte no EdiAula. Para testar a sincronização localmente, rode `python scripts/cursos/estudio/trocar_imagem_teste.py`.
- O efeito de abelha acompanha a entrada da arte abelha. Palma e abelha podem ser silenciadas individualmente. Ambiente aceita jardim, noite e nenhum. As pausas de descobrir ficam livres de efeitos e de movimentos que instruem. Na pausa de brincar (`junto`), o personagem faz o gesto com a criança e o som acompanha cada batida.
- Na revisão visual, avaliar a relação entre cada ilustração e a fala, a posição das mãos em movimento, as mangas, o olhar, o enquadramento e os preços no celular. O gerador verifica referências e impede renderizar com avisos. A avaliação pedagógica e a escuta final cabem à equipe.

## Participação especial

Vivianne Lima, a Vivi, é psicóloga convidada. No treinamento que ela conduz para pais de crianças autistas, inclua `vivi` no elenco, nos atores e no campo `locutor` dos trechos narrados por ela. O Estúdio seleciona ViviPro no ElevenLabs. Use a sincronização por fonemas da tomada correspondente. Preserve a família nas cenas em que ela participa e mova somente a boca de quem fala.

## Pilotos e alcance

Em Vídeos, abra **Sistema Zero - Pilotos SVG 2026-12-22 / index.html**. Há três filmes Full HD a 30 quadros por segundo. Computação do Faísca reúne as duas partes da aula 1. Educação financeira do Arquiteto é a parte 1 de 2 da aula 1 de 14. A parte seguinte trata de conta, Pix e instituições. Pensar também se treina é a parte 1 de 3 da primeira aula.

Confirme no diagnóstico quais trechos já têm direção, arte e gravação compatíveis com a revisão atual. Uma ficha de roteiro não equivale a uma receita final. Não publicar automaticamente. Existem rascunhos divergentes e mídia provisória compartilhada no ambiente de revisão.

## Atualizar a mesma pasta de revisão

Depois de renderizar os quatro trechos dos pilotos, execute `python -B scripts/cursos/estudio/atualizar-pilotos.py`. Esse comando empacota os vídeos em área temporária, guarda uma cópia da entrega anterior em .cache/estudio-aulas/revisoes, confere os arquivos e atualiza a pasta que a equipe já usa. Se um arquivo tiver sido modificado à mão, ele será preservado e a atualização será interrompida. Feche o player se o Windows bloquear o arquivo em uso. O botão Copiar para Projetos é para o trecho individual.

## Comandos auxiliares para diagnóstico, arte e prévias

Usar Bun, FFmpeg, ffprobe, Python com fontTools e o repositório irmão informach-apps com o motor de aulas. Roteiros ficam em docs/aulas-interativas. As receitas ficam em art/aulas/receitas. Os projetos de trabalho ficam em .cache/estudio-aulas/producao. O painel abre por scripts/cursos/estudio/abrir.ps1.

```powershell
bun scripts/cursos/estudio/producao.ts fila
bun scripts/cursos/estudio/producao.ts modelo matematica-olimpica-faisca 1
bun scripts/cursos/estudio/producao.ts ensaio matematica-olimpica-faisca 1
bun scripts/cursos/estudio/producao.ts montar computacao-faisca 1
bun scripts/cursos/estudio/producao.ts quadros computacao-faisca 1
bun scripts/cursos/estudio/producao.ts lote computacao-faisca 1
bun scripts/cursos/estudio/producao.ts lote pensar-tambem-se-treina/video-a1-abertura
bun scripts/cursos/estudio/unidade.ts diagnostico
bun scripts/cursos/estudio/unidade.ts lote computacao-faisca 1
bun scripts/cursos/estudio/unidade.ts unir computacao-faisca 1
bun scripts/cursos/estudio/entregar-cena-viva.ts cade-o-passaro 1   # jogos com mais de uma aula por curso
bun scripts/cursos/estudio/pacote.ts
bun scripts/cursos/estudio/gestos.ts
python -B scripts/cursos/estudio/elenco.py
python -B art/aulas/flat-2d/pecas.py arquivar todos
bun test scripts/cursos/estudio --timeout 45000
```

No checkout isolado do Sistema Zero, a suíte reconstrói a fila editorial e confere textos, elenco, artes, estimativas de voz e a combinação de revisões. As cinco suítes de integração sinalizam a falta do repositório irmão com `skip`. Para executá-las, instale o `informach-apps` ao lado do Sistema Zero ou defina `EDISVG_APP` com o caminho de `apps/edisvg`. Nesse caso, um editor ausente ou incompleto falha no teste. A transferência nativa do ZIP requer Windows e as verificações de mídia usam as tomadas locais disponíveis.

O diagnóstico fica em .cache/estudio-aulas/producao/diagnostico.json. Os registros de tempo ficam na pasta tempo ao lado dele. O comando elenco recria as versões de apresentação com nomes, sem nomes e sem fundo na pasta Elenco. As comparações de desenho ficam em .cache/estudio-aulas/pecas. Para avaliar uma troca, use `python -B art/aulas/flat-2d/pecas.py comparar helena d0b24efa0a8c palma-d` com o código da versão arquivada. Troque comparar por fixar somente depois de conferir. A fixação cria a regra local em pecas-fixas e o gerador de protótipos a aplica sem modificar outras peças. Preserve a pasta de versões ao trocar de computador.

Modelo grava um ponto de partida em modelos no cache. Salve a direção no painel para criar a receita. Lote monta e renderiza usando as tomadas disponíveis. Filme renderiza uma revisão já montada. Se uma edição de cena conflitar com a nova direção, o sistema preserva a revisão anterior. Não altere uma revisão enquanto ela é renderizada.

Pedido e estimar operam sobre um clipe. O transporte MCP direto da CLI usa ELEVENLABS_MCP_TOKEN. A operação voz exige o identificador curso/clipe, o número da aula e o teto de créditos. Pode gerar cobrança. Verifique a estimativa atual e o histórico de sessões antes de gravar. O desconto informado de 50% termina em 31 de dezembro de 2026. Não projetar esse desconto para produções futuras.

Para regenerar os desenhos, edite as fontes em art/aulas/flat-2d. Execute gerar-prototipos.py, preparar-edisvg.ts e depois python -B scripts/cursos/estudio/cenas.py. Esta última etapa também gera as peças de arte.py. Os dois HTML da proposta possuem SVGs incorporados. Proteja alterações manuais antes de regenerar pelos scripts gerar-html.py e gerar-revisao.py. O comando bun scripts/cursos/estudio/perfis.ts atualiza a galeria de perfis.

O alinhamento usa MFA 3.3.7 e os [modelos de português](https://github.com/MontrealCorpusTools/mfa-models/releases) de McAuliffe e Sonderegger, v2.0.0a, CC BY 4.0. Na pasta .cache/estudio-aulas ficam acoustic-portuguese_mfa.zip, dictionary-portuguese_brazil_mfa.dict e g2p-portuguese_brazil_mfa.zip. O ambiente local pt usa MAMBA_ROOT_PREFIX em mfa-edi no perfil do usuário. Preserve os arquivos de voz e os registros de geração ao transferir a produção.

Antes de montar, compare as palavras alinhadas com o som. O MFA às vezes marca silêncio onde há voz, e a boca ficaria fechada durante a fala. Rode de novo com `--soltar` (`alinha.py TOMADA --soltar`), que devolve esse trecho às palavras vizinhas. Quando uma palavra cai do lado errado de uma pausa, corte ali: `7.05:18` alinha as 18 primeiras palavras até 7,05 s. O corte fica no começo da pausa. O teste é `python scripts/cursos/estudio/solta_fala_teste.py`.

Para testar a detecção de uma fala isolada na pausa, execute `bun test scripts/cursos/estudio/emenda.test.ts`. O teste usa amostras de áudio geradas em memória e funciona sem o ediSVG. A conferência da montagem completa continua usando o acervo, o ediSVG e o alinhamento das falas.

Quando outro personagem fala, a voz dele entra no lugar da citação. Se a palavra vizinha estiver mal alinhada, ela sai cortada no vídeo. Na união das partes, `emenda.ts` mede o som em cada troca e para com o nome da palavra. O conserto é alinhar de novo com o corte na pausa. Depois, confira se o que vem em seguida mudou de lugar.

### Gravações para responsáveis

O catálogo usa a ordem e a numeração de cada `producao-flat2d/cenas.json`. A chave do clipe identifica a fala. Em Finanças, os 14 clipes **Em casa** vêm antes das 12 partes das aulas 15 a 20. O prefixo do roteiro próprio reinicia em `a01` na aula 15. Preserve as chaves ao editar a formação.

Para atualizar os quatro cursos, deixe `EDISVG_SOMENTE_FAISCA` desativado, rode `python -B scripts/cursos/estudio/revisar.py` e formate os JSON alterados em `art/aulas/direcao` com o Biome do repositório. Repita a geração e confira que os arquivos continuam iguais. Antes de gravar, confira a receita da abertura de **Pensar também se treina** com a intervenção do Zappy e compare os tempos com o roteiro novo. Preserve os vídeos já editados.
