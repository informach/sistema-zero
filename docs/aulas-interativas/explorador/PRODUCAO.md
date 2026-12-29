# Explorador · Controle da produção

O [inventário](REVISAO-2026-12-25.md) conta 78 aulas em 11 cursos. Um vídeo de entrega reúne as partes de uma aula. Os 204 clipes passam por edição antes de ocupar os espaços na plataforma. A trava de 95% fica desativada até a validação de todos os vídeos definitivos de cada curso.

## Staging em 28/12/2026

Os 11 cursos têm capa, liberação sequencial e os 78 manifestos conferidos. As quatro trilhas usam [25 selos próprios](selos/staging.json), incluindo os das 14 bibliotecas. Os 204 vídeos finais estão publicados com as capas de cada parte. A atividade ou o Estúdio da parte abre após a criança assistir a 95% do vídeo correspondente. Os seis quizzes de Criação de Jogos sem vídeo próprio seguem a sequência da aula. Nas 13 primeiras aulas de Matemática, o vídeo Olho no engano vem depois da atividade.

Abra a [galeria](capas.html) no navegador. Cada curso tem uma ilustração sem título em JPG para o cadastro e um PNG por parte, com o título do manifesto acima dos controles. Os vetores editáveis ficam na subpasta `svg`. Em Criação de Jogos, escolha a pasta com o slug do curso em `criacao-de-jogos/capas`.

- Na raiz do projeto, com dependências instaladas, Node 24 e Chrome, execute `node scripts/cursos/estudio/capas-explorador.ts`. Para gerar apenas um conjunto, acrescente o nome da pasta, o slug, `selos` ou `galeria`. Os planos de composição ficam em `capas-explorador.json` e `selos-explorador.json`, junto do gerador.
- Execute `bun scripts/cursos/estudio/conferir-capas-explorador.ts` antes de publicar. O teste compara títulos e partes com os manifestos e verifica dimensões, unicidade, links e textos dos vetores.
- A geração é local. Ao receber os MP4 editados de outro curso, confira a correspondência com as gravações, releia o rascunho e a versão publicada no Admin. Preserve anexos e exemplos. Vincule cada vídeo e capa à sua parte, valide e publique. Confira as regras de projeto e o conteúdo publicado após resolver os identificadores de bloco e seção. Ative a trava de 95% apenas quando todos os vídeos do curso estiverem disponíveis e conferidos.
- Os recibos de publicação registram as revisões e os hashes dos arquivos. Atualize-os quando publicar uma nova versão.

| Curso | Aulas | Estado |
| --- | ---: | --- |
| [Computação](computacao/producao-flat2d/REVISAO-DE-PRODUCAO.md) | 12 | [32 partes finais publicadas em staging](computacao/publicacao-staging.json) |
| [Matemática olímpica](matematica-olimpica/producao-flat2d/REVISAO-DE-PRODUCAO.md) | 32 | [79 partes finais publicadas em staging](matematica-olimpica/publicacao-staging.json) |
| [Educação financeira](educacao-financeira/producao-flat2d/REVISAO-DE-PRODUCAO.md) | 19 | [42 partes finais publicadas em staging](educacao-financeira/publicacao-staging.json) |
| O robô explorador | 1 | [5 partes finais publicadas em staging](criacao-de-jogos/o-robo-explorador/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-ROBO.md) |
| Cadê o pássaro? | 2 | [6 partes finais publicadas em staging](criacao-de-jogos/cade-o-passaro/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-PASSARO.md) |
| O peixe vai e volta | 2 | [6 partes finais publicadas em staging](criacao-de-jogos/o-peixe-vai-e-volta/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-PEIXE.md) |
| Guarda-estrelas | 2 | [7 partes finais publicadas em staging](criacao-de-jogos/guarda-estrelas/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-GUARDA-ESTRELAS.md) |
| Decola, foguete! | 2 | [7 partes finais publicadas em staging](criacao-de-jogos/decola-foguete/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-DECOLA-FOGUETE.md) |
| O resgate do sapo | 2 | [8 partes finais publicadas em staging](criacao-de-jogos/o-resgate-do-sapo/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-RESGATE-SAPO.md) |
| O foguete na mesa 3D | 2 | [6 partes finais publicadas em staging](criacao-de-jogos/o-foguete-na-mesa-3d/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-FOGUETE-3D.md) |
| Meu jogo de explorador | 2 | [6 partes finais publicadas em staging](criacao-de-jogos/meu-jogo-de-explorador/publicacao-staging.json) · [Revisão](criacao-de-jogos/producao-flat2d/REVISAO-MEU-JOGO.md) |

## Entrega para edição em 28/12

A pasta `Vídeos/Sistema Zero - Estudio SVG/Explorador` tem 78 MP4, cada um com sua legenda `.pt-BR.vtt`. A pasta irmã `Editaveis` contém os 78 ZIP do Explorador nos quatro diretórios técnicos correspondentes. Para corrigir em outra máquina, leve o ZIP da aula com o vídeo e a legenda. Abra o EdAula do pacote e mantenha a pasta de mídia com os EdSVG vinculados. As pastas em `Projetos` incluem versões anteriores para trabalho interno.

- Em Computação, use as cópias de 26/12 das aulas 10 e 12. Em O robô explorador, use o MP4 com “Fala revisada” no nome.
- Os 78 vídeos têm imagem H.264 a 1920 × 1080 e 30 quadros por segundo, com áudio AAC. Há 126 separações entre partes. Nos arquivos entregues, o silêncio medido em torno de cada corte varia de 3,10 a 3,37 segundos. Use o centro desse intervalo para separar as partes. Confira novamente a fala, os efeitos e as legendas depois de incluir a vinheta e a música.
- Para repetir a conferência técnica na máquina de montagem, rode `python -B scripts/cursos/estudio/conferir_entrega_explorador.py`. O comando aceita a pasta raiz do estúdio como argumento e requer FFmpeg e FFprobe. Compara os arquivos com as montagens em `Projetos`, confere os ZIP e verifica se cada uma das 204 partes consta uma vez. A escuta e a avaliação visual complementam essa checagem.
- Os MP4 são a entrega para edição. Após a aprovação dos vídeos editados de cada curso, confira a ordem e as capas no Admin e ative a trava de 95% daquele curso.

## Conferência da mixagem em 27/12

Comparei as 158 partes das 64 aulas anteriores com suas vozes isoladas. O verificador de queda de voz não encontrou fala apagada por efeitos. Em Cadê o pássaro?, a primeira montagem da aula 1 revelou um ganho ausente no efeito de bichinho. Corrigi a origem e conferi as três partes novas no áudio final. Confira a voz de novo depois de acrescentar música e vinhetas.

## Personagens nas aulas

Use Helena, Júlio, Dedé e Debinha nos exemplos do Explorador. Zappy dá apoio. Uma colega ou um feirante podem aparecer pela função. Confira também os nomes nas artes, nos apelidos, nas opções do jogo, nas dicas, nas respostas e nas tarefas para casa. Mantenha a mesma pessoa do enunciado até a solução. Rode `python -B scripts/cursos/estudio/revisar.py` antes de gravar. A verificação detecta cinco nomes que já apareceram por engano. Ela não lê texto convertido em curvas dentro do desenho.

Em 26/12 foram substituídos os MP4 e os pacotes editáveis de Computação 10 (garrafinha com flor, Helena) e 12 (conta da Debinha). A narração, o áudio completo e as legendas são idênticos aos da entrega anterior. Nos dois MP4 ouvi todas as partes e conferi os cortes e os diálogos após reabrir os editáveis. Os três testes de navegador das duas atividades passaram.

Em Matemática 4, a corrida é da Debinha. Em 21, 22 e 23, a terceira opção é Helena. Em 32, as pistas ligam Debinha ao peixe, Dedé ao cachorro e Júlio ao gato. A escolha de cores da atividade para casa usa as mesmas pessoas. A correção na aula 4 está no desafio, sem mudança no MP4.

## Conferência da narração em 26/12

Revisei as 38 aulas entregues. São 12 de Computação, 19 de Educação Financeira, 6 de Matemática e O robô explorador. Conferi as bordas das 205 pausas em 97 partes. Em O robô explorador, a versão “Fala revisada” substitui “Ritmo revisto”. Ouvi o MP4 corrigido inteiro. Nas demais aulas, a escuta desta revisão foi por trechos, cobrindo as pausas da montagem.

Para cada nova aula, confira a voz isolada e ouça o MP4 inteiro. Siga a [conferência da narração](../../../scripts/cursos/estudio/REVISAO-DAS-AULAS.md#6-voz-boca-e-efeitos). O comando `bun scripts/cursos/estudio/producao.ts conferir-pausas criacao-de-jogos-explorador 1` verifica o áudio local de uma aula já montada. Troque o curso e o número para verificar outra.

## Retomada em outra máquina

Use o [guia do estúdio](../../../scripts/cursos/estudio/README.md) e a [ficha de revisão](../../../scripts/cursos/estudio/REVISAO-DAS-AULAS.md). Produza uma aula por vez. Antes de gravar, jogue com o manifesto atual, erre de propósito, corrija e conclua. Confira se a ilustração, os nomes e a posição dos controles correspondem ao que a criança vê. Revise a fala, o gesto, a expressão, o efeito no palco, a pausa sem resposta antecipada e a retomada da parte seguinte. Teste as vozes, os cortes e a reabertura do ZIP antes da entrega.

A aula 9 de Computação usa `python -B scripts/cursos/estudio/registros_explorador.py` e `explorador-registros.spec.ts`. Os intervalos ESCUTA_DE_SOM em gerar.py preservam a narração e reservam espaço para a gravação. Confira os dois exemplos ouvindo a mixagem final.

Na aula 10, use `python -B scripts/cursos/estudio/arquivos_explorador.py` e `explorador-arquivos.spec.ts`. Ao editar DesenhoDoConvite no jogo, regenere os cartões e confira a cópia, o original e o mural.

A aula 12 usa `python -B scripts/cursos/estudio/mural_explorador.py` e `explorador-mural.spec.ts`. Confira a recusa da colega, o gesto de pare e o botão Sair dentro do tablet. O desenho da colega é extraído do jogo.

A aula 11 usa `python -B scripts/cursos/estudio/pesquisa_explorador.py` e `explorador-pesquisa.spec.ts`. Compare as duas buscas da demonstração com o jogo. A figura do coelho é compartilhada.

Para Computação, gere os desenhos e as receitas com `python -B scripts/cursos/estudio/clube_explorador.py`. Para as aulas 2 e 3, execute respectivamente `python -B scripts/cursos/estudio/entrega_explorador.py` e `python -B scripts/cursos/estudio/prensa_explorador.py`. Para a aula 4, use `python -B scripts/cursos/estudio/trem_explorador.py`. Para a aula 5, execute `python -B scripts/cursos/estudio/verdade_explorador.py` na raiz do repositório. Esse gerador lê as formas do robô e da caixa da própria atividade. A aula 6 usa `python -B scripts/cursos/estudio/teatro_explorador.py`. Confira o gesto `pulo-com-a-mao` durante a pausa e o pouso do sapo em cada folha. A aula 7 usa `python -B scripts/cursos/estudio/aparelhos_explorador.py`. Confira as duas etapas da escolha com `explorador-aparelhos.spec.ts`. A aula 8 usa `python -B scripts/cursos/estudio/sinal_explorador.py` e `explorador-sinal.spec.ts`. Confira o contato com o botão antes e durante a pausa. Revise a direção e os textos antes de montar. O empacotador detecta mudanças durante a transferência e recusa misturar versões. Confira a direção com `python -B docs/aulas-interativas/explorador/computacao/producao-flat2d/conferir.py`. Após preparar as vozes, use `bun scripts/cursos/estudio/unidade.ts lote computacao-explorador 1` para a primeira aula. Com os projetos montados, execute `bun scripts/cursos/estudio/conferir-dialogos.ts computacao-explorador 1` antes de gerar os filmes. O comando indica avisos de montagem que impediriam a exportação. Escute as emendas indicadas. Confira a saída da fala anterior, a entrada de cada convidado e o movimento da boca. Para conferir uma montagem recebida de outra máquina, passe como terceiro argumento o diretório da aula reaberta que contém a pasta media. Um teste de animação não detecta uma sílaba restante no áudio. As marcações de tempo dependem da gravação original. Ao regravar, confira novamente os tempos de tratamentoVoz e retiming antes de renderizar. Transfira o ZIP da pasta Editaveis junto com o MP4 e a legenda. As gravações locais não estão no Git.
