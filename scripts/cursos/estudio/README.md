# Estúdio de aulas do Sistema Zero

A partir da pasta Vídeos, abra **Sistema Zero - Estudio SVG** e use **1 - Abrir Estudio**. O painel funciona neste computador em http://127.0.0.1:48726/. Os atalhos EdiSVG e EdiAula apontam para as compilações Windows de teste que leem os projetos da revisão 9. Preserve os repositórios e o cache de trabalho enquanto usar esses atalhos.

## Produzir um trecho

1. Escolha o curso e a aula. Após mudanças da equipe editorial, use **Reler roteiros**. Confira a fala, o objetivo e o elenco. Os materiais de origem continuam na pasta editorial.
2. Defina as peças e os movimentos. Em **Ilustrações**, relacione cada situação à arte que mostra a ação. Vale em todas as faixas. Uma fala sobre figurinhas pede cartas entrando num álbum. Uma conta pede objetos, quantidades ou uma transformação que o aluno acompanhe. Use títulos e valores como apoio.
3. Em **Gestos**, escolha o ator, a pose e o alvo. Em **Sons**, ajuste os volumes. Em **Falas**, marque as citações diretas. Use **Salvar direção** e **Gerar prévia**. A prévia é silenciosa e tem duração estimada. Mude as posições e a câmera até que rosto, mãos, objeto e legenda possam ser vistos juntos.
4. Para uma fala nova, use o pedido de estimativa no MCP do ElevenLabs. Importe o MP3 e o identificador da geração. O painel calcula os tempos localmente. O painel não compra vozes. Uma intervenção pede a gravação isolada das palavras exatas do personagem. Preserve a gravação integral da narração. Se trocar o texto ou a voz de uma intervenção, escolha um novo nome de tomada iniciado por fala-.
5. Use **Montar com voz**. Em **Conferir trecho**, escolha até 30 segundos. Confira cortes, respirações, visemas e gestos em velocidade normal e lenta. O botão **Renderizar MP4** gera o filme completo do clipe com uma faixa de áudio.
6. Use **Copiar para Projetos**. Cada cópia ganha uma pasta própria. Mantenha o arquivo .ediaula ao lado do aula.mp4. O arquivo .edisvg guarda a cena e o áudio. O arquivo voz.mp3 reúne as falas, narracao.mp3 contém o áudio usado pelo filme e sons.json registra os efeitos por quadro. Não sobreponha outra cópia da voz ao vídeo.

## Revisão 9

Na sala de pilotos, abra **Conferir os gestos dos 13 avatares**. O recorte mostra Helena e Debinha no primeiro filme a ¼ da velocidade. Use **Movimento** para conferir 25 quadros de cada personagem. Observe a passagem dos punhos por fora dos cachos, o enquadramento das mãos, a continuidade das mangas e a descida. Na primeira parte, confira também os instantes 26,6 s e 30,2 s. Ao alterar uma silhueta, rode `bun scripts/cursos/estudio/gestos.ts` e os testes. Preserve o contato das palmas e a posição de repouso quando alterar outro gesto.

- **Modelos** insere no rascunho peças independentes de uma fila, comparação, cópia, agrupamento, troca, reação, destaque, salto, condição ou orçamento. Defina posições e tempos conforme o roteiro. Os blocos usam a área central como ponto de partida. Revise sobreposições e pausas. A condição compara o valor com o limite e coloca a arte escolhida no ramo correspondente. Na reta, cada salto vale uma unidade.
- **Sincronia** abre a mixagem da cena montada, com o falante, a palavra, o quadro e o formato da boca. Use a onda sonora, a velocidade e os botões de avanço para selecionar a sílaba. Clique em **Ver quadro** e depois na região que deseja ampliar. A edição começa no primeiro quadro selecionado e termina antes do limite final. Use **Desfazer correção** para restaurar a revisão anterior. Renderize a nova versão depois de conferir.
- **Histórico** compara posições, tempos, arte e movimentos de peças das direções salvas. Recuperar traz a peça ao rascunho. Para recuperar uma peça do desenho use os comandos de fragmento abaixo.
- **Aula** lista as partes em ordem editorial, com pendências de direção, ilustração, gravação e filme. **Exportar kit deste trecho** guarda o ZIP em Kits. O novo leitor EdiSVG valida o manifesto, os arquivos SVG e a paleta. A tipografia usa fontes do acervo do aplicativo. O atalho de teste anterior pode ignorar o manifesto até a atualização do executável.
- Use **Ensaiar aula** antes de gastar créditos. Use **Renderizar lote** para aproveitar vozes e filmes existentes. **Montar aula completa** exige todas as partes válidas. Em Projetos, cada montagem tem pasta própria com aula.mp4, legendas.vtt, unidade.json, o projeto EdiAula e os originais de cada trecho. A gravação do Faísca tem 2.989 quadros. A versão mais recente aparece na pasta com a data e hora mais altas.
- No **Registro deste trecho**, informe os minutos adicionais de acervo, autoria ou revisão. A aprovação é local e vale para aquele MP4. O diagnóstico contabiliza apenas os filmes aprovados que continuam atuais. Nenhuma ação do diário publica a aula.

## Direção que acompanha cada receita

- Em todas as faixas, use o quadro inteiro para a explicação. Deixe logo, curso, faixa, nome e número da aula, parte e progresso na interface do player e no catálogo. A identidade vem da paleta, tipografia, cenários e personagens. Mantenha no vídeo as perguntas, exemplos, valores e demais textos que ajudem a resolver a atividade. Confira abertura, cortes, capturas de tela e encerramento, inclusive quando importar material de terceiros.
- Nos vídeos de família atual, Helena narra como mãe, Júlio participa da cena, Debinha tem oito anos e Dedé tem doze. Usar debinha-crianca e dede-inventor. Para histórias dos cursos por faixa, escolher as versões próprias daquela idade. O Zappy vem do SVG oficial.
- Quando a fala é indireta, mostrar o acontecimento e a reação. Na fala direta, usar a tomada do personagem. Dedé usa AndrePro e Debinha usa DeboraPro. No quadro da fala, só a boca de quem fala recebe visemas. Conferir o começo e o fim de cada palavra. O campo opcional retiming relaciona instantes do alinhador aos instantes conferidos na gravação.
- Salvar a pose em gestos. Uma indicação visual precisa de alvo, lado correto e indicador estendido. Apresentar sem alvo abre a mão. Apresentar com alvo seleciona o apontar para o lado da peça. O alcance do braço é limitado para manter as proporções. Um alvo distante recebe a indicação na sua direção.
- Ao revisar o figurino, conferir os 12 modelos em repouso e os atores em movimento. A gola acompanha o pescoço sem frestas. As duas pontas do colar de Helena chegam às laterais do pescoço. Nos casacos abertos, a blusa interna chega ao cós sem uma faixa do casaco no meio. Nas camisas por dentro da calça, a barra termina sob o cinto. Verificar também com os braços erguidos.
- Em palma, marcar o quadro de contato. Usar um único perfil espelhado durante toda a batida, com as proporções das mãos de cada personagem. Manter o traço simples dos dedos, sem pregas ou camadas extras. Preservar a trajetória e o tempo de contato ao ajustar o figurino ou o desenho da mão. A referência orienta apenas o movimento e o contato. Do início da aproximação ao afastamento, manter os dedos voltados para cima, sem virar as mãos e sem alternar desenhos. No impacto, alinhar os punhos na mesma altura e encostar as duas bordas em uma linha contínua das pontas dos dedos à base da palma por cerca de 0,13 s. Conferir também sem o fundo da cena, pois o pescoço pode esconder uma fresta. Conferir quadro a quadro se os punhos sobem e descem sem cruzar. A abertura anterior e o afastamento posterior são calculados para cada ator. A batida é única quando mais de uma pessoa bate no mesmo quadro. Em maos-ao-alto, as mãos giram até mostrar a palma. Não alterar os desenhos de repouso e de apontar para corrigir outro gesto.
- O efeito de abelha acompanha a entrada da arte abelha. Palma e abelha podem ser silenciadas individualmente. Ambiente aceita jardim, noite e nenhum. As pausas de resposta ficam livres de efeitos e movimentos instrucionais.
- Na revisão visual, avaliar a relação entre cada ilustração e a fala, a posição das mãos em movimento, as mangas, o olhar, o enquadramento e os preços no celular. O gerador verifica referências e impede renderizar com avisos. A avaliação pedagógica e a escuta final cabem à equipe.

## Participação especial

Vivianne Lima, a Vivi, é psicóloga convidada. No treinamento que ela conduz para pais de crianças autistas, inclua `vivi` no elenco, nos atores e no campo `locutor` dos trechos narrados por ela. O Estúdio seleciona ViviPro no ElevenLabs. Use a sincronização por fonemas da tomada correspondente. Preserve a família nas cenas em que ela participa e mova somente a boca de quem fala.

## Pilotos e alcance

Em Vídeos, abra **Sistema Zero - Pilotos SVG 2026-12-22 / index.html**. Há três filmes Full HD a 30 quadros por segundo. Computação do Faísca reúne as duas partes da aula 1. Educação financeira do Arquiteto é a parte 1 de 2 da aula 1 de 14. A parte seguinte trata de conta, Pix e instituições. Pensar também se treina é a parte 1 de 3 da primeira aula.

O catálogo desta rodada tem 182 trechos, incluindo 28 do Arquiteto. Quatro têm projetos com voz e filme. Dois de matemática do Faísca têm ensaios silenciosos. As demais 176 entradas ainda precisam de direção, arte e gravação. Uma ficha de roteiro não equivale a uma receita final. Não publicar automaticamente. Existem rascunhos divergentes e mídia provisória compartilhada no ambiente de revisão.

## Atualizar a mesma pasta de revisão

Depois de renderizar os quatro trechos dos pilotos, execute `python -B scripts/cursos/estudio/atualizar-pilotos.py`. Esse comando empacota os vídeos em área temporária, guarda uma cópia da entrega anterior em .cache/estudio-aulas/revisoes, confere os arquivos e atualiza a pasta que a equipe já usa. Se um arquivo tiver sido modificado à mão, ele será preservado e a atualização será interrompida. Feche o player se o Windows bloquear o arquivo em uso. O botão Copiar para Projetos é para o trecho individual.

## Comandos na raiz do Sistema Zero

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
bun scripts/cursos/estudio/pacote.ts
bun scripts/cursos/estudio/gestos.ts
python -B scripts/cursos/estudio/elenco.py
python -B art/aulas/flat-2d/pecas.py arquivar todos
bun test scripts/cursos/estudio/producao.test.ts scripts/cursos/estudio/gestos.test.ts scripts/cursos/estudio/unidade.test.ts scripts/cursos/estudio/modelos.test.ts --timeout 45000
```

O diagnóstico fica em .cache/estudio-aulas/producao/diagnostico.json. Os registros de tempo ficam na pasta tempo ao lado dele. O comando elenco recria as versões de apresentação com nomes, sem nomes e sem fundo na pasta Elenco. As comparações de desenho ficam em .cache/estudio-aulas/pecas. Para avaliar uma troca, use `python -B art/aulas/flat-2d/pecas.py comparar helena d0b24efa0a8c palma-d` com o código da versão arquivada. Troque comparar por fixar somente depois de conferir. A fixação cria a regra local em pecas-fixas e o gerador de protótipos a aplica sem modificar outras peças. Preserve a pasta de versões ao trocar de computador.

Modelo grava um ponto de partida em modelos no cache. Salve a direção no painel para criar a receita. Lote monta e renderiza usando as tomadas disponíveis. Filme renderiza uma revisão já montada. Se uma edição de cena conflitar com a nova direção, o sistema preserva a revisão anterior. Não altere uma revisão enquanto ela é renderizada.

Pedido e estimar operam sobre um clipe. O transporte MCP direto da CLI usa ELEVENLABS_MCP_TOKEN. A operação voz exige o identificador curso/clipe, o número da aula e o teto de créditos. Pode gerar cobrança. Verifique a estimativa atual e o histórico de sessões antes de gravar. O desconto informado de 50% termina em 31 de dezembro de 2026. Não projetar esse desconto para produções futuras.

Para regenerar os desenhos, edite as fontes em art/aulas/flat-2d. Execute gerar-prototipos.py, preparar-edisvg.ts e depois python -B scripts/cursos/estudio/cenas.py. Esta última etapa também gera as peças de arte.py. Os dois HTML da proposta possuem SVGs incorporados. Proteja alterações manuais antes de regenerar pelos scripts gerar-html.py e gerar-revisao.py. O comando bun scripts/cursos/estudio/perfis.ts atualiza a galeria de perfis.

O alinhamento usa MFA 3.3.7 e os [modelos de português](https://github.com/MontrealCorpusTools/mfa-models/releases) de McAuliffe e Sonderegger, v2.0.0a, CC BY 4.0. Na pasta .cache/estudio-aulas ficam acoustic-portuguese_mfa.zip, dictionary-portuguese_brazil_mfa.dict e g2p-portuguese_brazil_mfa.zip. O ambiente local pt usa MAMBA_ROOT_PREFIX em mfa-edi no perfil do usuário. Preserve os arquivos de voz e os registros de geração ao transferir a produção.
