# CLAUDE.md — @sistemazero/pinta

## A galeria "Meus desenhos" da Faísca (19/12/2026)

Canvas "Galeria do Pinta da Faísca (5–6 anos): proposta" (https://claude.ai/artifact/Sywifu1ChSZM3WeJjM9x1k);
decisões dela: modelos com as figuras da Cena Viva, cenário nasce `meu-cenario`, "Tirar daqui"
guarda 30 dias (o host, lote 2), nome novo só pelo Família. Só a Faísca muda.
- **Onde:** com `bandVisual === 'faisca'` a `GalleryScreen` troca as três faixas pela
  `gallery/faisca/FaiscaDrawingsGallery.tsx`, carregada SOB DEMANDA. Leitura, criação, nuvem, caixa
  do responsável, avisos (`avisos`, formato novo e recuperação) e janelas (`dialogs`) seguem na
  `GalleryScreen`; a galeria só desenha. O arranjo é o da galeria do Estúdio da Faísca (`.pin-fx-*`
  no fim do `pinta.css`, sem camada e com `[data-pinta-theme]`), sobre as peças `fx-*` de
  `@sistemazero/ui/faixa-faisca.css` (o playground passou a importar).
- **Tela:** "Meus desenhos" com o Ouvir da página (nunca nome de desenho), o selo de guardar e os
  Apoios (`FaiscaApoios`); o Zappy; "Continuar" (o mais novo); "Desenhar" (a janela personagem ou
  cenário, `JanelaDesenhar`) e "Começar de um modelo"; ladrilhos 4:3, "Ver mais desenhos" depois
  de 6. Saem busca, filtros, cartão lilás e as três ações à vista.
- **Ladrilho:** a miniatura é o botão (`GalleryEntryThumb`, exportada do `AssetCard`), selo pelo
  papel (`faiscaTipoDoDesenho`: personagem e cenário vetoriais; o resto "Outro desenho"), o nome
  como a criança lê (`core/displayName.ts`: hífen vira espaço, acento só nas palavras da
  plataforma) com o Ouvir da voz do APARELHO, segurar 550 ms diz o nome, "⋯" com "Fazer uma cópia"
  (`gallery.duplicate`, o número vem do `uniqueName`) e "Tirar daqui" (some na hora, Desfazer por
  6 s; ao vencer, ao abrir outro, ao fechar o aviso ou ao desmontar chama `onRemove`, que hoje é o
  `gallery.remove`). Peças usadas por um mapa recusam antes (`drawingInUse`).
- **Modelos** (`faisca/faiscaModelos.ts`, `FaiscaModelosDialog.tsx`): fantasminha e céu com sol do
  catálogo + gato, sapo, peixe, estrela, praia e lagoa da Cena Viva, criados por
  `gallery.createPrepared`. ⭐ As figuras são lidas NA HORA do `@sistemazero/core/cena-art`
  (`templates/cenaViva.ts`, `svgParaFormas`): `circle`/`ellipse`/`rect`/`path` (M/L/H/V/C/Q/T/Z) e
  `g` com scale/rotate/translate viram formas do Pinta, caminho só com M/L/C/Z absolutos; elemento
  desconhecido LANÇA (o teste pega a arte nova). Personagem 128 com os dois desenhos do palco
  (animação "mexer"), cenário 590 x 300 (o palco à metade). Ficam FORA do `PINTA_TEMPLATES`.
- **Estados:** espera (`fx-espera` com o pincel), primeira vez ("Vamos fazer o seu primeiro
  desenho?"), leitura que falha ("Seus desenhos não vieram agora…", "Tentar de novo", "Desenhar
  mesmo assim"; nunca o vazio) e o desenho do responsável ("Chegou um desenho que um adulto mandou
  para você.", com "Ver" no primeiro que chegou; o toast antigo segue nas outras faixas).
- **Marcas do host (lote 2):** `PintaHostAdapter.drawingMarks?` (`PintaDrawingMarks`, o contrato do
  Estúdio) e `state/drawingMarks.ts` (`usePintaDrawingMarks`): lido uma vez por galeria, depois da
  primeira leitura; os tirados somem em TODA faixa (os nomes seguem em uso: `takenNames` sai de
  `allAssets`), os vencidos neste aparelho são apagados pelo relógio do SERVIDOR (`checkedAt`; sem
  ele, só esconde) e o nome novo é aplicado com `uniqueName`. Com o adaptador, o "Tirar daqui" grava
  a marca em vez de apagar. Teste: o bloco "as marcas do host" de `faiscaGalleryUi.test.tsx`.
- Frases em `faisca/faiscaGaleriaCopy.ts`, FORA do `COPY` (o player regional gerado não muda).
- Testes: `gallery/faisca/faiscaGalleryUi.test.tsx`, `templates/cenaViva.test.ts`,
  `core/displayName.test.ts`; ajustados `galleryHeaderUi`, `faiscaEditorUi` e
  `pedagogicalPresentationUi` (o cenário nasce `meu-cenario`).


## A Faísca no celular (19/12/2026)

O editor da Faísca (vetor e pixel, raiz `.pin-faisca[data-pin-faixa="faisca"]`) no celular: bloco
"A Faísca no celular" no FIM do `pinta.css` (lá, sem avisos de especificidade). Em pé
(< 48rem) empilha como o Explorador: a folha com altura própria (`clamp(16rem, min(52dvh, 100vw -
1rem), 32rem)`), a raiz rola, a carta no fluxo acima da folha, cores e Zappy embaixo, e a barra
com as ações em cima e o nome com o "Guardado" na linha de baixo. Deitado (altura < 35rem e largura
de 48rem ou mais) ficam as três colunas, compactas e sem rolar (toque 48, trilho de 6rem, coluna
de 11,5rem, carta no fluxo). Antes a folha sumia em pé (altura 0) e ficava com 135 px, coberta pela
carta, deitado. Conferido no Chrome sem janela (390 x 844, 360 x 640 e 844 x 390), com um traço de
dedo que desenha sem rolar a tela; não há teste automático de layout.
- **Sem faixa vazia no cenário (em pé):** a raiz recebe `--pfx-proporcao` (largura ÷ altura do
  desenho) e `--pfx-folga` (a margem do encaixe: 24 no vetor, 32 no pixel) por
  `faisca/proporcaoDaFolha.ts`, e a folha tem a altura do desenho na largura da tela, entre 10rem e
  o teto de antes (metade da tela, 32rem). Cenário 480 x 360: folha de 287 (era 374, papel 263).

## Sem as "Dicas rápidas" de primeiro uso (18/12/2026)

Decisão dela: a faixa de dicas que abria no editor mais atrapalhava. Saíram o `CoachMarks`, o
teste dele e o `COPY.coach`; o editor abre direto. As provas que clicavam em "Entendi!" já tratavam
a dica como opcional. As regras `[data-band]` do `pinta.css` leem `var(--fx-*, <Realizador>)`: o
Família marca a raiz com a faixa sem o `regua.css` do Kids (`packages/ui/src/kids`).
## O Pinta do Visionário (18/12/2026)

Plano: `~/.claude/plans/implemmente-a-proposta-transient-spindle.md` (§2, §5), prancha 3 do canvas
"Pinta e Molda para o Visionário". O personagem e o cenário VETORIAIS do Visionário (15–17) abrem no
`FaiscaVectorEditor` com `band="visionario"`, que só monta o `VisionarioEditor` (partes em
`faisca/Visionario*.tsx`, `visionario.ts` puro, `visionarioCopy.ts` fora do `COPY`). Portão no
`EditorScreen`: `creationEditorBand('visionario')` (pede `VISIONARIO_FORMATO.grava` e os do Arquiteto
e do Inventor) + `naAulaVale`, só `vector-sprite`/`vector-background`. Desligado = editor comum.
O pixel do Visionário é outra frente (`faisca/pixel/**`).

- **O Arquiteto por baixo**: o trabalho do Arquiteto (`arquiteto`: critérios, comparação, decisões,
  referências, cores com nome, setas) segue igual; o que é só do Visionário mora em `visionario`
  (`@sistemazero/core/creations/visionario-work`), sempre por `comVisionario(asset, parte)`, que passa
  pelo `sanitizeVisionarioWork` do núcleo (vazio tira o campo). ⭐ O critério da Proposta da pessoa é
  o critério do Arquiteto com o MESMO id (`novoCriterioNaProposta`): o Comparar vota e os Contextos
  conferem o mesmo critério. Na tela, `ajuda` = "Contribuição", `zappy` = "Sugestão de IA",
  `reuso` = "Referência"; licença e "como entrou e o que mudei" por id de referência.
- **Trilho em grupos** (`VISIONARIO_TOOLS`, `GRUPOS_DO_TRILHO`): Escolher (Escolher V, Pontos A, Mão
  H), Desenhar (Lápis B, Caneta P, Linha L, Formas U = Retângulo e Círculo, Polígono Y, Estrela S,
  Texto T), Cor (Balde G, Degradê, Pegar cor I), Combinar (Misturar, Apagar E). Polígono e Estrela
  são novos: marca #A3271F e a `CartaNova` do Arquiteto (ganhou `info?`) até a primeira vez
  (`sz:pinta:visionario:usadas`, que também guarda o "alinhar"); lados/pontas 3 a 12 na carta.
  Degradê e Misturar seguem sem letra (o dicionário comum não tem D/M).
- **Desenhar**: "Protótipo | Arte final" (`faseDe`: sem fase escrita = protótipo). No protótipo a
  paleta da tela são 4 cinzas (`CinzasDoPrototipo`, também na carta da ferramenta) e o cartão "o que
  este protótipo quer verificar" (os critérios da Proposta e o resumo dos testes). "Passar para a
  arte final" = `passarParaArte`: `saveVectorVersion("Protótipo")` + `fase`/`prototipoVersao` num
  commit. Composição: "Alinhar e distribuir" (novo) pelo `alignSelected`/`distributeSelected` do
  escopo (`alignSelectedUnits`/`distributeSelectedUnits` com máscara), um commit cada.
- **Comparar**: o do Arquiteto. O critério com "N KB" (`metaDePeso`) é MEDIDO, não votado: o peso
  dos dois retratos (`pesoDoRetrato`) contra a meta vira a nota (`notaDoPeso`) só na tela
  (`ColunaComparar` ganhou `medidos?`); "Ficar com" grava essa nota junto, no mesmo commit.
- **Testar**: Contextos (o `ColunaConferir`/`PalcoConferir` do Arquiteto; critério novo vai para a
  Proposta), Pessoas e Custo. Pessoas: "A pessoa topou ajudar" e "Ela sabe que pode parar" são só
  estado da tela (NUNCA gravados) e liberam "Mostrar por 5 s" (`MOSTRAR_POR.ms`; o desenho no tamanho
  do jogo, sem nome; com menos movimento nada anima); a intenção do desenho fica em
  `intencoes[asset.id]`; pergunta aberta, tarefa ou escrita (com o aviso de `perguntaInduz`; o
  registro dela sai como `induz`, fora da conta do `resumoDosTestes`); registros sem dado pessoal
  (rótulo ≤ 40); "Virar decisão" (`decisaoDosTestes`) escreve no diário do Arquiteto num commit. Na
  aula a aba Pessoas só existe com `proposta.pedirTeste`. Custo: formas, pontos (`custoDoDesenho`) e
  peso do `.pinta.json` (`pesoDoArquivo`), calculados só com a aba montada; a meta da Proposta;
  "Simplificar num estudo" = `abrirEstudo` + `simplificarDesenho` (o `smoothPath` do pincel nos
  traços) num commit, "Voltar ao desenho" pelo `sairDoEstudo` do Arquiteto.
- **Estados**: os do Arquiteto (setas no documento; SEM a migração das setas do aparelho, que é só
  do Arquiteto) + a intenção por animação (`IntencaoDoEstado`, `intencoes[animId]`).
- **Painéis** (um por vez, Esc fecha): Proposta (objetivo/público; critérios com "Pessoas: n de m";
  primeira versão e fora; marcos com Começar/Terminar, o real ±1, Renegociar com recado obrigatório;
  a nota de `folgaDasEstimativas`; as contas dos marcos e do `novoAprender` delegam ao núcleo,
  `visionarioNovoMarco` e irmãs em `core/creations/visionario-work.ts`, comuns ao Molda), Decisões e Versões (os do Arquiteto), Entrega (ficha: para quem,
  como usar, créditos com licença e "o que mudei", limites com "Trazer do que registrei", Baixar,
  Exportar, Usar no jogo pelo `prontoParaOJogo`, "Trazer de volta"; "entregar não publica") e Apoios
  (Começar por aqui = estudos numa cópia; Aprofundar = critério novo na Proposta; "O que eu quero
  aprender" com o "Como fazer" do `askHelp`; "Pedir orientação à equipe" pelo
  `PintaHostChrome.askGuidance?` novo em `core/types.ts`, ausente = some; as chaves).
- **Rodapé**: linha de estado (`role=status`); o Zappy só com "Pedir uma dica" (o apoio "O Zappy só
  quando eu pedir" desligado volta ao rodapé do Arquiteto). O Ouvir só lê frase fixa da plataforma.
- **Aula**: `useFaixaNaAula` (some o não liberado; sem estudo, Voltar, "Trazer de volta" nem "Usar no
  jogo"; "Pronto!" envia o bloco). A Proposta da aula mostra objetivo/público/critérios da parte
  (`proposta` do `<PintaLesson lessonBrief>`) só para ler; objetivo e público nunca são gravados.
  ⭐ Os critérios da parte entram no documento como no Molda (`comCriteriosDaParte` em
  `visionario.ts`, comum ao vetor e ao pixel): ids `parte-N`, na Proposta com origem `parte` e no
  Arquiteto como hipótese sem contexto, na PRIMEIRA gravação da Proposta ou de um teste (as duas
  cascas dão ao painel Proposta e ao Pessoas o documento com eles, `assetDaProposta`, e o critério
  novo dos Contextos/Aprofundar também os leva). Daí em diante são votados no Comparar, conferidos
  nos Contextos e ligados aos testes; na Proposta seguem só para ler (no bloco da aula, nunca na
  lista da pessoa: sem apagar nem renomear). Os que a pessoa acrescenta entram com origem `meu`.
- CSS no bloco "O PINTA DO VISIONÁRIO" do fim do `pinta.css` (toque 44, raio 12, contorno 1, degrau
  2, ladrilho 28, chão #F4F6FB; #A3271F só nas marcas de novo).

Testes: `faisca/visionarioEditorUi.test.tsx` (portão nas duas posições, trilho e letras, carta nova,
protótipo → arte num desfazer, alinhar num desfazer, Pessoas com consentimento/induz/registro/"Virar
decisão", Custo com o estudo, Comparar medido, Estados, Proposta, Entrega, Apoios, rodapé, aula) e
`faisca/visionario.test.ts` (puros).

## O formato do Visionário (18/12/2026)

`core/visionarioFormat.ts` (molde do `core/arquitetoFormat.ts`): o campo `visionario`
(`@sistemazero/core/creations/visionario-work`, saneado pelo núcleo; vazio some) no vetor leva o
carimbo `PINTA_VECTOR_VISIONARIO_SCHEMA` (4, vence o 3, também com o `arquiteto` ao lado);
`PINTA_VECTOR_MAX_SCHEMA` = 4, o 5 é recusado. O pixel lê o campo pelo `sanitizePixelWork`
(`PIXEL_FAIXA_KEYS` ganhou `visionario`). Envelope `.pinta.json` 13 (`assetNeedsV13`) com o campo
no vetor ou no pixel; `MAX_PINTA_BACKUP_ENVELOPE_VERSION` (e o `MAX_LESSON_GALLERY_VERSION` da aula)
= 13. Gravadores pelo `withPintaWriterGates`: sem `VISIONARIO_FORMATO.grava` o campo sai do vetor e
do pixel (no pixel também sem `FAIXA_NO_PIXEL.liga`), byte a byte como antes. As impressões o
ignoram (`semTrabalhoDoArquiteto` tira os dois campos; `conteudoDoPixelParaConferir` também) e o
retrato das versões nunca o guarda. Teste: `core/vectorVisionarioFormat.test.ts` (os testes de
"futuro" dos outros formatos passaram a usar o carimbo 5 e o envelope 14).

**Versões no pixel (18/12/2026, plano `implemmente-a-proposta-transient-spindle.md` §A)**: decisão
dela, as versões do pixel moram NO DESENHO (viajam com a conta, como as do vetor). `versions?:
PintaPixelVersion[]` no `pixel-sprite` e no `pixel-background` (`core/project.ts`). O retrato
(`PintaPixelVersionSnapshot`) guarda paleta (`paletteId`, `customPalette`, `extraColors`), camadas e
quadros (sprite: `frameWidth`/`frameHeight` + animações com os cels por camada; cenário:
`width`/`height` + `cels`), com os bitmaps CODIFICADOS (`EncodedBitmap` do `core/bitmapCodec.ts`,
RLE em base64): o retrato é JSON puro e passa pela nuvem (o `pintaAssetToWire` espalha o asset), pelo
`.pinta.json` (o `encodeAsset`/`decodeAsset` também) e pelo IndexedDB sem codec novo. Nunca guarda
trabalho de faixa (plano, conferências, créditos, Arquiteto, Visionário). Funções puras em
`core/pixelVersions.ts` (`snapshotPixelAsset`, `savePixelVersion`, `restorePixelVersion` com
"Antes de voltar a …", `quadroDoRetratoDoPixel` para a miniatura), sobre o
`appendNamedVersion`/`restoreNamedVersion` do núcleo (medida padrão: o JSON). Leitor
`sanitizePixelVersions` (tetos `CREATION_VERSION_LIMITS`, saem as mais antigas): o retrato é
ESTRITO (tamanho, nº de camadas = cels por quadro, e o RLE tem de cobrir exatamente o quadro,
conferido por `sanitizeEncodedBitmap` SEM alocar o bitmap); retrato torto tira só a versão, nunca o
desenho. O tamanho do retrato é o dele (voltar a um retrato de outro tamanho troca o tamanho, como
no vetor). Gravadores: `withVisionarioWriterGate` tira as `versions` do pixel sem
`VISIONARIO_FORMATO.grava`, e `withPintaWriterGates` sem `FAIXA_NO_PIXEL.liga`; com elas,
envelope 13 (`assetNeedsVisionarioEnvelope`). As impressões (`conteudoDoPixelParaConferir`, logo
`impressaoDoPixel`) ignoram as versões; a do bloco de aula (`assets/lessonFingerprint.ts`) as
CONTA, como já conta as do vetor (nenhuma das duas tira `versions`). Histórico: o
`retainedAssetBytes` conta o JSON das versões do pixel e o `sharedAssetParts` as entrega como parte
compartilhada (chave = a lista, que passa igual entre passos). ⚠️ O pixel NÃO tem carimbo: um
leitor anterior apaga `versions` calado ao regravar. A produção precisa receber este leitor no
MESMO passo A do Visionário, antes do `grava` ligado (com o `grava` já ligado nesta branch, o
leitor e o gravador sobem juntos; uma aba antiga aberta ainda pode regravar sem as versões).
Testes: `core/pixelVersions.test.ts` e `core/pixelVisionarioFormat.test.ts`.

## O Pinta do Arquiteto (17/12/2026)

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§1, §4), prancha 3 do canvas
"Pinta e Molda para o Arquiteto". O personagem e o cenário VETORIAIS do Arquiteto (13–14) abrem no
`FaiscaVectorEditor` com `band="arquiteto"`, que só monta o `ArquitetoEditor` (partes em
`faisca/Arquiteto*.tsx`, `arquiteto.ts`, `arquitetoCopy.ts`, `arquitetoContextos.ts`). Portão no
`EditorScreen` (`faixaDoEditor`): `band === 'arquiteto' && naAulaVale && ARQUITETO_FORMATO.grava`,
só `vector-sprite`/`vector-background`. Desligado = editor comum. Faixa EXATA.

- **Formato** (`core/arquitetoFormat.ts`): o campo `arquiteto` (`@sistemazero/core/creations/
  arquiteto-work`, saneado pelo núcleo; vazio some) no vetor leva o carimbo
  `PINTA_VECTOR_ARQUITETO_SCHEMA` (3, vence o 2); `PINTA_VECTOR_MAX_SCHEMA` = 3, o 4 é recusado. O
  pixel lê `plan`, `testLog`, `checks` e `arquiteto` (`sanitizePixelWork`; os `credits` seguem no
  11). Envelope `.pinta.json` 12 (`assetNeedsV12`) com o trabalho do Arquiteto no vetor ou qualquer
  campo das telas de faixa no pixel; o teto de leitura é `MAX_PINTA_BACKUP_ENVELOPE_VERSION`
  (`export/projectJson.ts`), que o bloco de aula usa (`MAX_LESSON_GALLERY_VERSION`). Leitores no
  passo A; gravadores por `withPintaWriterGates` (dentro do `withPintaSchemaStamp`): sem
  `ARQUITETO_FORMATO.grava` o vetor sai sem `arquiteto`, sem `FAIXA_NO_PIXEL.liga` o pixel sai sem
  os campos novos, byte a byte como antes. ⚠️ As versões (`core/vectorVersions.ts`) também passam
  pelo carimbo: com o gravador desligado, salvar/voltar versão tira o trabalho do Arquiteto já da
  memória (coerente com o arquivo; a tela só existe com ele ligado). O retrato das versões nunca o
  guarda; as impressões (`conteudoParaConferir`, `semTrabalhoDoArquiteto`) o ignoram.
- **Trilho** (`ARQUITETO_TOOLS`, nomes e letras de `PINTA_VECTOR_TOOL_NAMES`): Escolher V, Pontos
  A, Lápis B, Caneta P, Linha L, Formas U, Texto T, Balde G, Degradê, Misturar, Apagar E, Pegar cor
  I, Mão H. As novas (Pontos, Caneta, Texto, Degradê, Misturar) têm o ponto verde até a primeira vez
  (`sz:pinta:arquiteto:usadas`) e abrem a `CartaNova` ("Experimentar num estudo" = `abrirEstudo`,
  uma versão temporária; "Voltar ao desenho" = `sairDoEstudo`). Degradê e Misturar agem na escolha
  (`applyGradientPreset`/`clearGradient`, `pathfinderSelected`).
- **Tarefas**: Desenhar (o `PainelDesenhar` do Inventor, guias em terços só de vista e as cores do
  projeto: trocar uma cor com nome recolore as formas dela em TODOS os quadros num commit,
  `trocarCorComNome`; a variação troca a paleta inteira); Comparar ("Fazer uma alternativa" guarda
  a A, a B é o desenho; votos A/Empate/B por critério; "Ficar com" volta a versão e escreve a
  decisão; "Testar as duas no jogo"); Conferir (contextos dia, noite, ícone 32, sem cor,
  deuteranopia, protanopia, silhueta, de longe; tritanopia só pelo apoio; o selo e a nota de cada
  um por `lerContexto`, contraste WCAG; critérios Hipótese/Conferido/Mudou depois/Não passou por
  `conferirCriterio`: o contexto precisa estar ligado, o medido decide sozinho, a impressão é a do
  Inventor); Estados (as animações com nome, as setas e a continuidade por `saltosDaAnimacao`).
- **Painéis** (`ArquitetoPaineis.tsx`): Decisões (diário: decidi, critério, o que vi, ainda não
  sei; "Outro critério" cria a hipótese no mesmo commit; pendências mínima/depois e as partes do
  plano), Versões (`PainelVersoes` do Inventor com "Fazer uma alternativa"), Arquivo (referências
  com tipo, inclusive "Sugestão do Zappy", e "como informou"; os arquivos do Inventor), Apoios.
- **Aula**: `useFaixaNaAula` (some o não liberado via `arquitetoLiberada`; Degradê segue `fill`,
  Misturar segue `select`), sem estudo, sem arquivos sem `podeExportar`, sem "Trazer de volta",
  sem Voltar, "Pronto!" no fim da barra (`useProntoDaFaixa`/`Festa`).
- **Rodapé**: dica com `fixa`; o Ouvir lê a frase da tarefa quando a dica tem texto da criança.
  Frases em `arquitetoCopy.ts` (fora do `COPY`). CSS no bloco "O PINTA DO ARQUITETO" do fim do
  `pinta.css`.
- **Pendências da rodada 2 (18/12/2026)**:
  - "Usar no jogo" no fim do Conferir (fora da aula), o caminho do Inventor (flush, impressão de
    agora, `buildStudioMapBundle` + `sendToStudio` com `projectRef`; sem ele, `semJogo`). A prancha
    não diz quando libera; decisão: `prontoParaOJogo` = pelo menos um critério e TODOS "Conferido"
    com a impressão de agora (o "Não passou" segura e diz o nome com `fixa: false`; "Hipótese" e
    "Mudou depois" contam como falta).
  - Falar nas Decisões: o `renderVoiceInput` do host ao lado de Guardar (ausente = some); o texto
    ouvido vai para o ÚLTIMO campo tocado (de início "Decidi"), nunca para a voz.
  - "Suavizar o quadro N" (prancha 3) na Continuidade: `quadroParaSuavizar` escolhe o quadro fora
    do lugar (o que salta dos dois lados; senão o depois do primeiro salto); `suavizarQuadro` leva
    só as partes que saltam (mesmas chaves dos saltos) ao meio do caminho entre o anterior e o
    seguinte, um commit. Com 2 quadros não aparece (o meio seria o outro quadro).
  - Setas no DOCUMENTO (`arquiteto.setas`, `ArquitetoSeta` do núcleo, teto 24, carimbo 3/envelope
    12): `novaSeta`/`setasValidas`/`comSetas`, cada mudança um commit; seta cuja animação sumiu some
    da tela e do documento no próximo commit das setas (desfazer o estado apagado a traz de volta).
    Migração da chave antiga `sz:pinta:arquiteto:setas:<id>`: ao abrir sem setas no documento, a
    tela mostra as do aparelho e as leva no PRIMEIRO commit (o `commit` da tela as junta no mesmo
    passo; um commit fora da tela, como um traço, as junta por `replace` num microtask, sem entrada
    nova de desfazer). A chave sai quando o documento com elas fica salvo (`!dirty`). ⚠️ Desfazer
    esse primeiro commit tira as setas junto (refazer devolve).
  - Critério com contexto de vista do Molda (`frente`...) é de olhar no Pinta (não pede "ligar").

Testes: `faisca/arquitetoEditorUi.test.tsx` (portão, trilho, carta nova, tarefas, Misturar e
Degradê, Comparar, Estados com Suavizar, setas no documento e a migração do aparelho, contextos com
contraste e tritanopia, critérios, Usar no jogo, cores com nome num desfazer, Decisões com o Falar,
Arquivo, aula), `faisca/arquiteto.test.ts` (puros) e
`core/vectorArquitetoFormat.test.ts` (formato).

## O pixel de cada faixa (17/12/2026)

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§3). Com `FAIXA_NO_PIXEL.liga`
(`@sistemazero/core/creations/named-versions`, passo B), o personagem e o cenário de PIXEL
(`pixel-sprite`/`pixel-background`) abrem a casca da faixa `faisca/pixel/FaiscaPixelEditor`; mapas e
peças seguem no editor comum. Portão no `EditorScreen` (`faixaNoPixel`): faixa EXATA; Construtor,
Inventor e Arquiteto também pedem o `*_FORMATO.grava` da faixa; na aula só com `naAulaVale`
(`FAIXA_NA_AULA.liga`), em toda faixa. Desligado = tudo como antes. Motivo: o Admin cria o bloco do
Pinta em pixel por padrão, e o bloco usa a tela da faixa de quem estuda.

- **Mesmo motor**: o `PixelCanvas` de sempre (sem props, pelo contexto do editor, com a barra do
  pedaço da seleção) e as ações das stores de sessão e de editor. Cada ação = um commit = um
  Desfazer. Raiz com os modificadores das cascas de vetor (`.pin-faisca--explorador`, `--construtor`,
  `--inventor`) e `.pin-pixel`; o Arquiteto ganha `.pin-pixel--arquiteto` (toque 44, raio 14). CSS
  no bloco "O PIXEL DE CADA FAIXA" no fim do `pinta.css`.
- **Por faixa** (`pixel/pixelFaixa.ts`, nomes e letras de `PINTA_PIXEL_TOOL_NAMES`): Faísca Lápis
  (grossura 2), Apagar, Balde, 9 cores, Grade; Explorador + Linha, Retângulo, Círculo, Pegar cor,
  Espelho, Cheia, grossura e até 4 quadros com Ver mexer; Construtor + Escolher, Camadas com nome
  (teto do formato, `PINTA_LIMITS.maxPixelLayers`, sem subir), 8 quadros e Plano; Inventor + Trocar
  cor, Espelhar/Girar (o pedaço escolhido; sem pedaço, o QUADRO por `withActiveCels`, recusa com
  camada trancada), 12 quadros com papel de seda (nasce ligado) e Conferir no jogo; Arquiteto +
  Contextos (dia, noite, ícone 32, sem cor, deuteranopia, protanopia, silhueta, de longe;
  tritanopia pelo painel Apoios dele) com critérios, Comparar, cores com nome, Decisões, Estados,
  Arquivo e "Usar no jogo". Zappy na coluna até o Construtor, no rodapé no Inventor/Arquiteto.
- **Trabalho no documento**: `plan`, `checks` e `arquiteto` do pixel só por `comTrabalhoNoPixel`, que
  devolve o MESMO asset com `FAIXA_NO_PIXEL` desligado. A impressão das conferências
  (`impressaoDoPixel`) é o wire sem trabalho do Inventor/Arquiteto e sem nome/cadeado das camadas.
  ⚠️ Quem lê/grava esses campos no arquivo (saneador, envelope 12) é a frente do formato; sem o
  saneador eles não voltam de uma recarga.
- **Aula** (`useFaixaNaAula`): ferramenta e ajuste não liberados somem; sem Voltar; sem o reenvio
  ao Estúdio (`useStudioResync` sem `send`) nem "Usar no jogo"; o Arquivo do Arquiteto só com
  `podeExportar`; a casca não redimensiona; "Pronto!"
  é o `useProntoDaFaixa` (grava, `aoTerminar`, festa só com `true`, sem "Meus desenhos" e com a
  frase de enviado). A festa é a MESMA `Festa` das cascas de vetor (`ProntoDaFaixa.tsx`), que
  ganhou `obra?`/`obraClassName?`/`fala?` (sem `obra`, o quadro do `VectorEditorScope`).
- **Girar e espelhar o pedaço (18/12/2026)**: `PixelCanvas` ganhou props OPCIONAIS (o editor comum
  não passa nada e não muda): `control` (ref com `flip(eixo)`/`rotate()`, devolvem `ok | nada |
  travada | naoCabe`) e `onSelectionChange`. O giro é `rotateFloatingInside` (`pixel/selection.ts`):
  um quarto de volta em volta do centro, troca largura e altura, preso dentro do quadro, `null`
  quando girado não cabe. O pedaço fica levantado (flutuante, como o espelhar da barra) e assenta
  num commit só ao sair do Escolher/tocar fora. Na casca, com pedaço os giros dizem "o pedaço"
  (`P.girosPedaco`) e o Girar vale mesmo no personagem não quadrado; sem pedaço, o quadro como
  antes. ⚠️ O `fieldset` dos giros leva `data-pin-mantem-selecao` (`PIXEL_KEEP_SELECTION_ATTR`): sem
  ele o `pointerdown` de "tocar fora" carimbava a seleção antes do clique e o Girar girava o quadro.
- **Arquiteto: critérios, Comparar, Arquivo, Usar no jogo (18/12/2026)** (`pixel/contasDoArquiteto.ts`
  puro, `PixelArquiteto.tsx`, `PixelComparar.tsx`): critérios no painel Contextos (Hipótese,
  Conferido, Mudou depois, Não passou pelos `estadoDoCriterio`/`novoCriterio`/`marcarCriterio` do
  vetor; `conferirCriterioNoPixel` é a régua do `conferirCriterio` com a leitura nos pixels,
  `lerContextoDoPixel`; o "ligado" é o contexto escolhido no painel; as vistas do Molda viram
  critério de olhar; impressão `impressaoDoPixel`). Comparar: "Fazer uma alternativa" abre
  `arquiteto.comparacao` no documento e guarda a A ⚠️ NESTE APARELHO
  (`sz:pinta:pixel:alternativa:<assetId>`, só a última, e na memória da aba): o pixel não tem
  versões no formato. Em outro aparelho a A não aparece e "Ficar com a A" fica desligado. "Ficar
  com" (`ficarComNoPixel`/`comArteDe`: a arte da A com a identidade e o trabalho de agora) escreve
  a decisão, num commit. Arquivo (pílula só com `podeExportar`): `.pinta.json` por
  `workshopAssetBundleToJson` e o PNG do quadro achatado (`bitmapToPngDataUrl`). "Usar no jogo" no
  Conferir no jogo, só fora da aula com `projectRef` + `sendToStudio`, pede as três conferências
  (flush + `buildStudioMapBundle` + `sendToStudio`, como o Inventor). As falas destes passos nunca
  levam o nome do critério nem do desenho (o Ouvir do rodapé as lê).
- **Visionário no pixel (18/12/2026)** (plano `implemmente-a-proposta-transient-spindle.md` §3,
  `pixel/PixelVisionario.tsx`): portão `creationEditorBand('visionario')` (pede
  `VISIONARIO_FORMATO.grava` e os do Arquiteto/Inventor) + `FAIXA_NO_PIXEL.liga` + `naAulaVale`. É o
  Arquiteto inteiro (`faixaChega(band, 'arquiteto')`: mesmas ferramentas e letras, 12 quadros, cores
  com nome, Comparar, Decisões, Estados, Plano, Conferir no jogo) com: Proposta, Entrega (no lugar
  do Arquivo: ficha, créditos com licença, limites, `.pinta.json`/PNG só com `podeExportar` e "Usar
  no jogo" só fora da aula com `projectRef` + `sendToStudio`, liberado pelas três conferências) e os
  Apoios do Visionário (só `zappySoQuandoPedir`, `ouvir`, `menosMovimento`, `tritanopia` pelo
  `chaves`, e o papel de seda como `children`), todos os painéis do VETOR por import. Para isso os
  tipos foram ALARGADOS sem mudar o vetor: `comArquiteto` aceita `{arquiteto?}`;
  `novoCriterioNaProposta`/`decisaoDosTestes` aceitam `DocumentoDaFaixa` (`visionario.ts`);
  `PainelProposta`/`PainelEntrega`/`PainelApoiosDoVisionario`/`ColunaPessoas` são genéricos no
  documento; `IntencaoDoEstado` aceita qualquer personagem com `animations`; `FaseDoDesenhoBloco`
  ganhou `arteNota?`. Testar (pílula, `PainelTestarDoPixel`): Contextos = `CorpoDosContextos` (o miolo
  do `PainelContextos`, que virou casca dele) com `naProposta` (o critério novo entra no Arquiteto e
  na Proposta com o MESMO id); Pessoas = `PalcoMostrarPixel` (o quadro achatado no tamanho do jogo,
  sem nome) + `ColunaPessoas` (consentimento só na tela; na aula só com `proposta.pedirTeste`);
  Custo = `ColunaCustoDoPixel` (`custoDoPixel`: quadradinhos pintados e cores usadas nos quadros
  achatados, quadros; `pesoDoPixel` = `.pinta.json`, com as versões, como o do vetor; meta da
  Proposta; sem "Simplificar"). Protótipo | Arte final: a paleta mostrada vira as 4 cores DA PALETA
  mais perto do cinza (`cinzasDaPaleta`, do claro ao escuro; a cor na mão é puxada para elas).
  Rodapé: linha de estado e o Zappy só com "Pedir uma dica" (a dica do painel aberto); o Ouvir lê a
  frase da ferramenta quando o recado tem texto da pessoa (`setRecado(texto, fixa)`).
  - **Versões no desenho (18/12/2026)** (formato em "O formato do Visionário"): "Passar para a
    arte final" = `passarParaArteNoPixel` (`pixel/versoesDoPixel.ts`): a versão "Protótipo" +
    `fase`/`prototipoVersao` num commit (a nota da arte é a do vetor, `V.arteNota`; volta ao
    protótipo = só a fase). Pílula Versões (só no Visionário, depois de Decisões):
    `PainelVersoesDoPixel` (`pixel/PixelVersoes.tsx`, as classes do `PainelVersoes` do vetor, sem o
    lado a lado): miniatura do primeiro quadro achatado do retrato com a paleta DELE, "Guardar
    versão" com o porquê e "Voltar a esta" (guarda "Antes de voltar a …"), um commit cada; voltar
    acerta a sessão (animação/camada que sumiram, quadro 0). Apoios: "Começar por aqui" com os
    `V.estudos` do vetor (`onEstudo` do `PainelApoiosDoVisionario`): `abrirEstudoNoPixel` guarda a
    versão temporária "Antes do estudo de …", a faixa "Voltar ao desenho" (`.pin-arquiteto-estudo`)
    chama `sairDoEstudoNoPixel` (o desenho volta, o estudo fica em Versões como "Estudo de …").
    Entrega: "Trazer de volta" (`onTrazer`) pelo `faisca/useTrazerDeVolta.ts`, o hook comum que saiu
    do `useArquivoVetorial` (mesmo caminho da galeria: `readPintaBackupFile`, o leitor da oficina,
    `gallery.importAssets`). Na aula: sem estudo e sem "Trazer de volta". O Comparar do pixel
    (Arquiteto e Visionário) segue guardando a A no aparelho.
  Raiz `.pin-pixel--arquiteto.pin-pixel--visionario` (CSS no bloco "O PIXEL DE CADA FAIXA": toque 44,
  raio 12, contorno 1, degrau 2, ladrilho 28).
- ⚠️ Fora do escopo: "Ajustar o quadro" no pixel; "Usar no jogo" do Inventor no pixel (só o
  Arquiteto tem); "Testar as duas no jogo" e o "caso em que a escolhida perde" do Comparar do
  vetor; os contextos ligados ao mesmo tempo (no pixel, um por vez). Frases em
  `pixel/pixelFaixaCopy.ts` (nunca no `COPY`: o player regional o embute).
- Testes: `faisca/pixel/faiscaPixelEditorUi.test.tsx` (portão por faixa e formato, tileset no
  comum, ferramentas e letras por faixa, um Desfazer por ação, teto das camadas, Plano, Conferir com
  "Mudou depois", Arquiteto, Estados, aula com curadoria e `onFinish`; pedaço girado e espelhado
  num Desfazer, critérios, Comparar com "Ficar com a A", Arquivo e "Usar no jogo"; o Visionário:
  portão nas duas posições, trilho, Protótipo | Arte final guardando o protótipo num Desfazer,
  Versões com miniatura, guardar e voltar, o estudo que abre e volta, "Trazer de volta" fora da aula
  e ausente nela, Proposta, Testar com Contextos, Pessoas e Custo, Entrega, rodapé e aula com
  Pessoas a pedido),
  `pixel/pixelFaixa.test.ts` (com as contas do Arquiteto) e `pixel/selection.test.ts`
  (`rotateFloatingInside`).

## A tela da faixa no bloco de aula (17/12/2026)

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§2), prancha 5 ("Na aula") do
canvas do Arquiteto. Com `FAIXA_NA_AULA.liga` (`@sistemazero/core/creations/named-versions`, passo
B) o bloco de aula do vetor abre a tela da faixa de quem estuda (Faísca, Explorador, Construtor e
Inventor; o portão é o `faixaDoEditor` do `EditorScreen`, `naAulaVale`). Desligado, a aula do
Explorador/Construtor/Inventor segue no editor comum, como antes. Fora da aula NADA muda.

- **Uma régua para toda casca** (`faisca/faixaNaAula.ts`, `useFaixaNaAula()`): `liberada(id)` (a
  curadoria `allowTools` com os ids de `core/toolCuration.ts`), `podeExportar`,
  `podeRedimensionar` e `aoTerminar` (o `onFinish` do `<PintaLesson>`). ⚠️ Fora da aula
  `liberada` é sempre verdadeiro: o Pinta livre do Kids também manda `allowTools`
  (`essencialDaFaixa`) e a tela da faixa fora da aula não pode perder as Formas por isso.
- **Ferramenta não liberada SOME** (nunca cadeado): `instrumentoLiberado(band, info, liberada)`
  (`faiscaEditor.ts`) filtra o trilho pela ferramenta do escopo de cada instrumento; Formas pede
  alguma de `rect|ellipse|polygon|star` (na Faísca e no Explorador também o `select`, porque a forma
  entra pronta e o trilho vai para o Mexer/Escolher); Peças pede o `select`. Na carta, cada forma
  segue a ferramenta que desenha (`formaLiberada`; coração e nuvem seguem o instrumento). O
  instrumento de partida que sumiu vira o primeiro liberado, e o atalho de teclado para uma
  ferramenta não liberada volta para a do instrumento.
- **Sem exportar**: somem "Fazer imagem" e "Baixar arquivo" (Versões do Construtor) e o
  `.pinta.json`/PNG do Arquivo do Inventor. **Sem redimensionar**: some "Ajustar o quadro ao
  desenho". **Sempre na aula**: sem "Trazer de volta" (trocaria o desenho do bloco), sem "Usar no
  jogo" e sem o reenvio ao Estúdio (`useStudioResync` sem `send`), sem Voltar (`onBack` nulo). Os
  painéis ganharam props opcionais (`onFazerImagem?`, `onBaixarArquivo?`, `onBaixar?`,
  `onImagem?`, `onTrazer?`, `onAjustar?`, `onUsar?`): ausente = o botão some.
- **"Pronto!" envia o bloco** (`faisca/ProntoDaFaixa.tsx`: `useProntoDaFaixa` + a `Festa`, que
  saiu do `FaiscaVectorEditor`): grava (`flush`), chama `aoTerminar` e só com `true` abre a festa,
  SEM "Meus desenhos"; `false` = sem festa (o bloco já mostrou o porquê). Bloco sem envio
  (experimentar) = grava e faz a festa. Faísca e Explorador usam o "Pronto!" de sempre; o
  Construtor mantém o Conferir (vira pílula) e ganha o "Pronto!" no fim da barra; o Inventor ganha
  o "Pronto!" no fim da barra (a prancha: o fim da barra envia). O rótulo é o `COPY.faisca.done`.
- O envio, a impressão do conteúdo e o "envio em dia" são do bloco (`member-shell`
  `pinta-block.tsx`); a voz do Zappy no Ouvir chega pelo `renderPlatformListen` do `<PintaLesson>`
  (só o Kids passa).

Testes (as duas posições do interruptor): `faisca/exploradorEditorUi.test.tsx`,
`faisca/construtorEditorUi.test.tsx` e `faisca/inventorEditorUi.test.tsx` (desligado = comum;
ligado = a casca, ferramenta e forma não liberadas sumindo, sem Baixar/arquivo/Trazer de volta/Usar
no jogo, com exportar e redimensionar de volta, "Pronto!" chamando o `onFinish` com festa sem "Meus
desenhos" e sem festa no `false`) e `vector/faiscaVector.test.tsx` (a montagem simplificada só com
o interruptor desligado).

## Ajustes das faixas (17/12/2026, pedidos dela com as telas da Faísca)

- **A carta flutua**: `.pin-faisca-opcoes` é `position: absolute` dentro do `.pin-faisca-centro`
  (`relative`), na altura do padding (`--pfx-centro-y/x`, por faixa). A folha ocupa o centro
  inteiro (o `zoomToFit` do `ResizeObserver` a refaz). A faixa não pega toque
  (`pointer-events: none`), só a carta. Empilhado (Faísca abaixo de 48rem) e no retrato/janela
  baixa do Explorador/Construtor (a folha de altura fixa), a carta volta ao fluxo
  (`position: static`). As alturas fixas de 118/100/86 px saíram.
- **Formas só com o contorno**: `construirForma` (`faisca/pecas.ts`) nasce com `fill: 'none'` e o
  contorno NA COR escolhida; o Quadrado com `rx: 0`. As peças prontas não mudaram. O Explorador
  começa em "Contorno" (a "Cheia" é a forma cheia com o contorno escuro); Construtor e Inventor
  começam em "Contorno". `IconeForma` desenha como vai nascer (`cheia`).
- **O miolo vazio** em `vector/hitTest.ts` considera retângulos, elipses, polígonos e caminhos
  fechados. Para o Balde e o Mexer da Faísca, `hitMovableShapeAt` usa `topmost` para respeitar a
  sobreposição mesmo sobre um fundo pintado. As outras faixas com `layout="faisca"` usam
  `fallback` e só escolhem o miolo se o toque não acertar tinta. O editor comum usa `ignore`.
- **"Desenhar" pergunta** (`GalleryScreen`, Faísca): um `Dialog` "O que você vai desenhar?" com o
  Ouvir (`FaiscaOuvir`) e duas figuras: Personagem (`vector-sprite` 128 x 128,
  `FAISCA_CHARACTER_SIZE`, `meu-personagem-N`) ou Cenário (o de antes). Antes tudo nascia
  cenário, e no Estúdio a Cena Viva só lista personagem em "Quem vai entrar?". Frases em
  `COPY.faisca.draw*` (o `regionPlayer.generated.ts` foi regenerado).
- Testes: `faiscaEditorUi.test.tsx` (contorno, Quadrado reto, Balde e Mexer no miolo, traço do
  Lápis, a pergunta), `exploradorEditorUi.test.tsx`, `pecas.test.ts`, `vector/hitTest.test.ts` e
  `pedagogicalPresentationUi.test.tsx`.

## O Pinta do Inventor (17/12/2026, canvas "Pinta e Molda para o Inventor")

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§0, §1, §4). O personagem e o
cenário VETORIAIS do Inventor (11–12) abrem no `FaiscaVectorEditor` com `band="inventor"`, que só
monta o `InventorEditor` (as partes do Inventor moram em `faisca/Inventor*.tsx`, `inventor.ts` e
`inventorGrupos.ts`; as outras faixas viraram o `EditorDasFaixas` interno, sem mudança). Portão no
`EditorScreen` (`faixaDoEditor`): `band === 'inventor' && !lesson && INVENTOR_FORMATO.grava`
(`@sistemazero/core/creations/named-versions`), só `vector-sprite`/`vector-background`. Pixel,
mapas, peças e aula seguem no comum. Faixa EXATA, nunca `creatorBandLayout`.

- **Formato (passo A, o leitor)**: `PintaVectorLayer.groupId?` e `vectorLayerGroups?`
  (`PintaVectorLayerGroup` `{id, name, hidden?: true, locked?: true}`, até 8, nome até 40; `groupId`
  sem grupo existente some), `plan?`, `testLog?`, `credits?`, `checks?` pelos saneadores do núcleo
  (`@sistemazero/core/creations/inventor-work`) e `PintaVectorVersion.why?` ("o que mudou e por
  quê", até 80). O leitor aceita 12 camadas (`PINTA_VECTOR_LAYER_LIMITS.maxLayers`; a tela do
  Construtor segue em 6 pelo `CAMADAS_MAX`). Carimbo: `PINTA_VECTOR_INVENTOR_SCHEMA` (2) com
  qualquer campo do Inventor (`vectorNeedsInventorFormat`, inclusive mais de 6 camadas ou um retrato
  de versão com grupos); 1 continua para o que só tem campos do Construtor; acima de
  `PINTA_VECTOR_MAX_SCHEMA` (2) o sanitizador recusa. Envelope `.pinta.json` 11 (`assetNeedsV11`).
  Sem os campos, o documento é o de sempre. O retrato das versões guarda os grupos, nunca o trabalho
  do Inventor: voltar a uma versão não apaga plano, registro, créditos nem conferências.
- ⚠️ **Créditos no pixel**: o "Trazer foto" do Inventor cria pixel; `credits?` também é lido no
  `pixel-sprite`/`pixel-background` (`pixelNeedsInventorFormat`, envelope 11). O pixel não tem
  carimbo: a proteção é a ordem A→B do rollout e o envelope. O conjunto de peças trazido por foto
  fica sem crédito (não tem onde guardar).
- **Camadas em grupos** (`inventorGrupos.ts` puro + `InventorCamadas.tsx`): a camada é a do
  Construtor (`camadas.ts`, que ganhou `max` e preserva o `groupId`); o grupo junta camadas, aparece
  no lugar da camada mais da frente; olho e cadeado do grupo marcam as formas das camadas dele
  (mostrar o grupo mostra todas). Subir/Descer: a camada troca com a vizinha DO MESMO GRUPO; o grupo
  troca de bloco (normaliza as camadas dele juntas). "Novo grupo" leva a escolhida; "Nova camada"
  num desenho sem camadas leva as formas soltas. Tudo em todos os quadros, num commit.
- **Desenhar** (`InventorDesenhar.tsx`): "Só a camada | O grupo todo"; Mover (passo
  `passoDeMover`), Tamanho (1,2; sem "Manter a proporção", largura e altura separadas), Girar ⅛
  (`rotateShapesAround` ±45, alça com ímã de 45° no mouse), Espelhar em volta do centro do
  escolhido. O "Comparar a mudança" conta os toques (`MudancaLiquida`, não a caixa: girar muda a
  caixa sem mudar o tamanho) desde a PRIMEIRA mudança do escolhido; Desfazer ou edição por fora
  desfaz a comparação. Números e "como era antes" pelo `VectorStage overlay`.
- **Conferir no jogo** (`InventorConferir.tsx`): prévia de 640 x 360 com herói de 48 px; contraste
  WCAG da cor principal (a forma cheia de maior área) com o céu; "Contorno claro" e "Ajustar o
  quadro ao desenho" (`resizeAsset` depois de levar o desenho ao canto, folga 4) são commits. ⭐
  Cada conferência guarda `impressaoParaConferir`: `pintaContentFingerprint` do `pintaAssetToWire`
  SEM trabalho do Inventor, versões, camadas/grupos (nomes e ordem), carimbo e cadeado das formas.
  Mexer no desenho → "Mudou depois" (`inventorCheckState`). "Usar no jogo" recalcula a impressão e
  só envia com as três conferidas (flush + `buildStudioMapBundle` + `sendToStudio`, com `projectRef`).
- **Painéis** (`InventorPaineis.tsx`, o `Painel` do Construtor): Plano (`planoDoInventor`: as
  `planParts` da missão entram no documento quando a criança mexe; espera por
  `inventorPartWaitsFor`), Versões (o "por quê", duas lado a lado, critérios só da tela), Registro
  (`renderVoiceInput` do host), Arquivo (autoria pelo `authorNickname`, créditos, `.pinta.json`, PNG
  e o "Trazer de volta" da galeria), Apoios, atalhos ("?") e a Referência (só de vista).
- **Rodapé**: a dica com o Ouvir. Quando a dica tem texto da criança (`fixa: false`), o Zappy
  lê a orientação da tarefa. Só as frases da plataforma chegam ao `renderPlatformListen`.
- **Contrato novo** (`core/types.ts`, exportado): `PintaHostAdapter.renderVoiceInput?(props:
  PintaVoiceInputProps)` e `authorNickname?: string | null`.
- **Frases**: `COPY.inventor`. ⚠️ Gerado: `regionPlayer.generated.ts` regenerado (só entrou o bloco).
- CSS: `.pin-faisca--inventor` e `.pin-inventor-*` no fim do `pinta.css` (a raiz leva também os
  modificadores do Explorador e do Construtor e reaproveita as peças `.pin-construtor-*`).

Testes: `faisca/inventorEditorUi.test.tsx` (portão ligado/desligado, pixel e aula no comum,
Construtor intacto, tarefas, trilho com letras, transformar com e sem proporção e o comparar,
grupos em todos os quadros com um Desfazer, Animar com 12 quadros e ritmo, Conferir com "Mudou
depois", ajustar e usar no jogo, Plano, Registro com Falar, Arquivo com apelido e crédito, Versões
com "por quê", Apoios e atalhos), `faisca/inventor.test.ts` (puros), `core/vectorInventorFormat.test.ts`
(formato) e `gallery/inventorFotoCredito.test.tsx`. Ajustado: `core/vectorConstrutorFormat.test.ts`
(12 camadas lidas, carimbo 2 conhecido, envelope 11 legível).

## A moldura do Família (17/12/2026)

A conta adulta do Família manda `frame` no chrome (`PintaHostChrome.frame?: EditorFrameInfo |
null`, tipo de `@sistemazero/ui/editor-frame`; a fonte única é `familia/src/lib/criar.ts`). Com ele,
o editor COMUM veste as peças compartilhadas `EditorFrameHeader`/`EditorFrameBar`/`EditorFrameFooter`
(CSS `.sz-ed-*` no `tool-chrome.css`). Sem ele (Kids, aulas, playground), DOM e comportamento de
sempre. `useEditorFrame()` (`components/editor/EditorFrame.tsx`) devolve `null` numa aula mesmo que
o host mande; o `FaiscaVectorEditor` (Faísca/Explorador) nunca lê a moldura.

- **Cabeçalho marinho** (montado no `EditorTopbar`): `menu` = `HostMenuButton`; `back` = o
  `chrome.back` ("Voltar para Criar"); título = o nome do desenho, com o lápis ligado ao MESMO
  `gallery.rename` do "Renomear" da galeria (depois de um `flush`; o nome volta ao editor por um
  `commit`, então a autogravação não traz o nome antigo e o Ctrl+Z desfaz a troca; sem lápis no
  cenário regional e no mapa projetado, que gravam pela autoridade de revisões); `save` =
  `frameSaveOf` (erro "Não deu para guardar", gravando "Guardando…", pendente "Alteração ainda não
  guardada"; gravado: nuvem subindo "Guardando…", nuvem com aviso ou sem conta "Guardado neste
  aparelho", senão "Guardado na conta"); `status` = a região viva de antes (`FrameSaveAnnouncer`,
  `sr-only`) + o `HostCloudStatus` só com tom warn/danger; "Meus desenhos" = o Voltar de sempre
  (`onBack`, o flush e a galeria); `prefs` = `CreatorPresentationControls`.
- **Barra branca**: os comandos de sempre, na mesma ordem (tamanho, o aviso do reenvio, atalhos,
  Baixar, Jogar meu mapa, Usar no Estúdio); Desfazer e Refazer no `end`. Saíram dela o Voltar, o
  menu, os Apoios, o ícone do papel com o nome e o `SaveBadge`. Os diálogos (tamanho, baixar,
  atalhos) são os mesmos.
- **Rodapé** (`FramedEditorFooter`): à esquerda o zoom, só quando o corpo é o `EditorBody`
  (pixel e vetor; `FRAME_ZOOM_KINDS`): o `EditorFooter` deixa de pôr o zoom na faixa azul (a faixa
  fica com os quadros ou as peças; o cenário fica sem faixa). Os mapas (tilemap, regional, projetado,
  conjunto) guardam o zoom na faixa deles, junto das medidas. À direita a ação principal "Ver
  desenho": não havia prévia grande, então abre um `Dialog` do Pinta (foco, Esc, trap) com o
  `AssetThumb` do desenho aberto e "Fechar".
- ⚠️ As frases moram em `FRAME_COPY` (`EditorFrame.tsx`), não no `COPY`: o
  `regionPlayer.generated.ts` embute o `COPY` inteiro.
- CSS: `pinta.css` só garante 44px aos `.pin-icon-btn`/`.pin-bar-btn` dentro de `.sz-ed-bar`/
  `.sz-ed-foot` e o fio da `.pin-zoom` no rodapé branco.
- Playground: `?familia=1` embrulha o app no chrome com `frame` (as quatro ferramentas), a seta para
  Criar, a conta ligada e `data-sz-system="familia"` no `<html>` (o `styles.css` importa o
  `system-familia.css` depois do `tool-chrome.css`); sem `?desenho=`, semeia o cenário vetorial
  `quarto-da-ana` e abre o editor direto nele.
- Testes: `components/editor/editorFrameUi.test.tsx` (Pinta e o nome no cabeçalho, comandos na
  barra com Desfazer/Refazer no fim, zoom no rodapé, "Meus desenhos" volta à galeria, "Ver desenho"
  abre e fecha, o lápis renomeia e grava, os estados de guardar, sem moldura a `.pin-bar`) e
  `lesson/pintaLessonFrame.test.tsx` (a aula ignora a moldura).

## O Pinta do Construtor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o Construtor")

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§2). O personagem e o cenário
VETORIAIS do Construtor (9–10) abrem no MESMO `FaiscaVectorEditor`, com `band="construtor"`. O
`EditorScreen` escolhe a faixa EXATA (`faixaDoEditor`): `construtor` só fora da aula, só com
`CONSTRUTOR_FORMATO.grava` (`@sistemazero/core/creations/named-versions`, o passo B do rollout) e
só em `vector-sprite`/`vector-background` (as peças vetoriais seguem no comum). Pixel, mapa, aula
e o Inventor seguem no editor comum. Nunca `creatorBandLayout` nem `creatorBandDeProjeto`.

- **Régua**: a raiz leva `.pin-faisca--explorador` (a arrumação compacta) e `.pin-faisca--construtor`
  (fim do `pinta.css`): toque 52, item de lista 44 (`--pfx-lista`), raio 16, degrau 4, trilho 104
  com instrumentos de 88 x 66, coluna 300. As peças novas são `.pin-construtor-*`.
- **Barra**: Voltar, miniatura, nome e "Guardado", Desfazer, Refazer, Plano, Versões, Apoios,
  "Como fazer" (o `askHelp` do host, o mesmo link da Faísca) e Conferir no lugar do "Pronto!".
  Os painéis (`ConstrutorPaineis.tsx`) são cartões por cima da tela, um por vez, com Fechar e Esc.
- ⭐ **Reenvio ao Estúdio em TODA faixa**: a tela da faixa não monta o `EditorTopbar`, então o
  `useStudioResync` passou a ser montado no `FaiscaVectorEditor` (Faísca, Explorador e Construtor).
  Antes um desenho da Faísca/Explorador já levado a um jogo não chegava ao jogo depois de mudar.
- **Trilho** (`CONSTRUTOR_TOOLS`, `construtorToolFor`): Escolher `select` (abre nele, com o desenho
  todo escolhido), Lápis `brush`, Linha `line`, Formas (a ferramenta de ARRASTAR da forma:
  `rect`/`ellipse`/`polygon` de 3 lados/`star`; Cheia, Contorno ou Os dois pelo `adoptStyle`),
  Balde `fill` (O fundo ou O contorno: `VectorStage baldePinta`), Apagar `eraser` (só alcança a
  camada escolhida: `VectorStage onlyGroup`) e Pegar cor `picker` (até 4 "cores do projeto").
  Na primeira sincronização o escopo segue o trilho (o escopo nasce no pincel).
- **Escolher** (`ConstrutorEscolher.tsx`): a etiqueta "Escolhido: o desenho todo (N camadas)",
  "só a camada X" ou "N formas" (`alvoDaSelecao`), com a troca num toque. O desenho todo são as
  formas visíveis e destrancadas (`idsDoDesenhoTodo`); a camada é o grupo. Três jeitos, um por
  vez: Mover (passo fixo `passoDeMover` = lado menor / 20, pelo `nudgeSelected`, agora no contexto
  do escopo), Tamanho (Menor/Maior, `PASSO_DE_TAMANHO` 1,25 em volta do centro) e Girar (⅛ ↺/↻ =
  `rotateShapesAround` ±45°, Espelhar e De ponta pelo `flipSelected`). Camada travada (ou, no
  desenho todo, qualquer travada) recusa com frase. Copiar põe a cópia numa camada NOVA (um grupo
  novo) e deixa a seleção no original; Tirar no desenho todo só explica. A alça de girar para a
  cada 45° só com o MOUSE (`VectorStage rotationSnap`, `pointerType`).
- **Original**: o retrato do escolhido antes da PRIMEIRA mudança (a chave é quadro + ids) aparece
  tracejado em roxo pelo `VectorStage overlay`, só de vista.
- ⭐ **Prever** (`prever.ts`, puro; apoio ligado ao abrir): antes de ⅛, Espelhar e Maior, o cartão
  na folha pergunta (2–3 respostas + "Não sei, mostra") e só depois aplica; o Zappy compara
  (`falaDepois`). O desenho não tem "cabeça": a régua são duas setas do escolhido, a PARTE DE
  CIMA e a FRENTE (`Orientacao`), giradas/espelhadas a cada mudança, então a pergunta seguinte
  conta os giros de antes. Maior: `cabeDepoisDeCrescer` pela caixa. De ponta e Menor não perguntam.
- ⭐ **Camadas** (`camadas.ts` puro + `ConstrutorCamadas.tsx`; até 6): a camada é o GRUPO
  (`groupId` = `PintaVectorLayer.id`), o nome e o cadeado moram em `vectorLayers` (ordem = do fundo
  para a frente), o olho é o `hidden` das formas. Desenho sem `vectorLayers` mostra um grupo por
  linha, "Camada N", e a lista só é GRAVADA por uma ação (nome, olho, cadeado, Subir/Descer,
  Tirar, Nova). Toda ação vale para todos os quadros de todas as animações num commit
  (`acaoNasCamadas`, molde do `withAnimation`); a ordem reordena cada quadro por "vagas" (as soltas
  ficam no lugar). A travada não sai; a única fica. A escolhida recebe as formas novas
  (`setNewShapesGroupId`). Formas soltas (sem grupo) não são camada e ficam onde estão.
- **Quadros** (`ConstrutorQuadros.tsx`, só personagem): até 8, o novo copia o ÚLTIMO; várias
  animações (lista, nome digitado, "Nova animação"); "O que muda" escolhido (as camadas, o lugar, o
  tamanho, a pose); Papel de seda (`onion`, ligado ao abrir); Velocidade em palavras (Devagar 4,
  Normal 8, Rápido 12 fps); Ver mexer (`ExploradorTocador`; "menos movimento" mostra o seguinte).
- **Ver no cenário**: escolhe um cenário VETORIAL da própria galeria (os do mesmo `projectRef`
  primeiro) e o desenha atrás (`VectorStage behind`, cobrindo a folha); no cenário o botão vira
  "Ver com o personagem" (o personagem na frente, do tamanho de verdade). Nunca entra no documento.
- **Plano**: as partes vêm de `PintaHostAdapter.planParts` (o host passa os `assetSlots` da missão
  do Pensa) ou a criança escreve; Fazer → Fazendo → Feito.
- **Versões** (`core/vectorVersions.ts`, do formato): nome, Guardar versão, "N de 12", Comparar
  (o retrato ao lado da folha) e "Voltar a esta" (guarda "Antes de voltar a …"). Embaixo, "Fazer
  imagem para mostrar" (PNG do quadro pelo `vectorPngDataUrl` + `onImageExported('png')`) e
  "Baixar arquivo" (o `.pinta.json` editável pelo `workshopAssetBundleToJson`, o do Baixar).
- **Conferir**: a ferramenta marca camadas com nome, versão guardada HOJE e (personagem) "a
  animação volta ao começo" (`animacaoVoltaAoComeco`: em toda animação de 2+ quadros, o centro do
  que aparece no último fica a até 1/8 do lado menor do centro do primeiro; uma pose passa). A
  criança marca o contraste no cenário e "alguém de fora entendeu". A prévia mostra o desenho no
  cenário escolhido, do tamanho do jogo. Tudo marcado e com `projectRef` + `sendToStudio`: "Usar
  no jogo" (flush, `buildStudioMapBundle`, `sendToStudio`).
- ⭐ **Neste aparelho, sem formato novo** (`construtor.ts`, `localStorage`):
  `sz:pinta:cores-projeto:<projectRef.id|asset.id>`, `sz:pinta:plano:<assetId>`,
  `sz:pinta:conferir:<assetId>` e `sz:pinta:o-que-muda:<assetId>` (por animação).
- **Galeria do Construtor** (faixa exata e `grava`): saem Trazer foto, Trazer de volta e Trazer
  mapa; Selecionar e Baixar tudo ficam. O Inventor (mesma galeria) não muda.
- **Frases**: `COPY.construtor` (as do canvas; o "herói" virou "o desenho" e o "braço", a camada).
  ⚠️ Gerado: regenerar o `regionPlayer.generated.ts` (o `COPY` inteiro vai nele).

Testes: `editor/faisca/construtorEditorUi.test.tsx` (portão com `grava` ligado e desligado,
Inventor e aula no comum, galeria; Escolher com alvo e três jeitos; ⅛ = 45° com o Prever; a alça
com ímã; Copiar; camadas em todos os quadros com um Desfazer; Nova camada recebendo formas;
Quadros; Ver no cenário fora do documento; Plano; Versões; imagem e arquivo; Conferir e Usar no
jogo; o reenvio ligado), `faisca/camadas.test.ts` e `faisca/prever.test.ts` (puros). Ajustados:
`pedagogicalPresentationUi.test.tsx` e `vector/faiscaVector.test.tsx` (o vetor da caixa comum
passou do Construtor para o Inventor).

## O Pinta do Explorador (17/12/2026, prancha 2 do canvas do Explorador)

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§1). O vetor do Explorador
(7–8) abre no MESMO `FaiscaVectorEditor`, com `band="explorador"` (nunca uma terceira cópia). O
`EditorScreen` escolhe a faixa EXATA (`faixaDoEditor`): `faisca` sempre, `explorador` só fora da
aula (`!lesson`). ⚠️ O bloco de aula do Explorador segue no editor comum (a montagem simplificada
de 16/12, testada pelo `PintaLesson` em `faiscaVector.test.tsx`). Nunca `creatorBandLayout`.

- **Régua**: `.pin-faisca--explorador` no fim do `pinta.css` (toque 58, raio 18, relevo 5 pelos
  `--fx-*` da faixa; trilho 120, instrumento 96 x 78, ladrilho 40, carta numa faixa de 100, coluna
  280, rótulos 13–15 px em `.pin-faisca-rotulo`). A Faísca não muda.
- **Barra**: a da Faísca mais **Refazer** (`redo`/`canRedo`).
- **Trilho** (`EXPLORADOR_TOOLS`, `exploradorToolFor`): Lápis `brush`, Linha `line`, Formas,
  Balde `fill`, Escolher `select`, Apagar `eraser`. Sem Peças. `toolsDaFaixa`/`trilhoToolFor`
  escolhem pela faixa; `TrilhoTool` é a união dos dois trilhos.
- **Cartas** (`CartaDoExplorador`): grossura 4/8/16 com rótulo (Lápis, Linha, Apagar); Formas =
  Quadrado, Bola, Triângulo, Estrela, Coração + Cheia/Contorno (a forma escolhida entra ONDE a
  criança toca: `onPointerDownCapture` na `.pin-faisca-folha` pega o toque antes do palco, centra
  a forma no dedo, um commit, e o trilho vai para o Escolher); Escolher = Copiar, Maior, Menor,
  **Girar (90° por toque, `rotateShapesAround` no pivô da seleção)**, Espelhar (`flipSelected('h')`),
  Na frente, Atrás, Tirar, todos com rótulo.
- ⭐ **Partes sem formato novo** (`partes.ts`, `ExploradorPartes.tsx`): o vetor NÃO tem camadas
  (o painel Camadas é uma linha por forma). A parte é o GRUPO `parte-<ceu|chao|personagem|coisa|
  detalhe>`: viaja no arquivo, tocar numa forma escolhe a parte inteira, e o olho é o `hidden`
  (some de todo export, como a camada escondida do pixel; mostrar TIRA a chave). Até 4, nomes
  prontos (sem digitar). A parte escolhida recebe as formas NOVAS pelo
  `VectorEditorScope.setNewShapesGroupId` → `groupNewShapes` no `commitShapes` (mesmo commit, sem
  desfazer a mais; formas que já têm grupo, como a cópia de outra parte, ficam no grupo delas).
  Uma cópia de parte nasce num grupo novo (fora das Partes), então "Tirar" tira só a cópia.
- **Quadros** (`ExploradorQuadros.tsx`): só no `vector-sprite`. Até 4; "Novo quadro" =
  `duplicateFrame` do quadro de agora. "Papel de seda" = o `onion` da sessão (nasce ligado), a 28%
  no palco da faixa (`VectorStage` com `layout="faisca"`, `data-pin-onion`), nunca no documento.
  "Ver mexer" = `ExploradorTocador` por cima da folha com o `useAnimationPlayer`; com "menos
  movimento" (apoio `supports.reducedMotion` ou `prefers-reduced-motion`) cada toque mostra o
  quadro seguinte.
- **Coluna**: as 12 cores (com a legenda "Cores"), as Partes e o Zappy compacto
  (`FaiscaZappyFala compacto`: 54 px, o Ouvir redondo do aparelho ou o `renderPlatformListen`).
- **Frases**: `COPY.explorador` (as do canvas; o "gato" do exemplo virou "o primeiro desenho").
  Uma ação, parte ou quadro põe um `recado` por cima da frase do instrumento; trocar de
  instrumento volta para a dele. A Faísca nunca usa o `recado`.
- **Galeria do Explorador**: `semArquivos` (Faísca ou Explorador) tira Trazer foto, Trazer de
  volta, Trazer mapa, Baixar tudo e Selecionar. O `guardianInbox` vale em toda faixa.
- ⚠️ **Gerado**: o `export/phaser/regionPlayer.generated.ts` embute o `COPY` inteiro; mexer no
  `copy.ts` pede `bun packages/pinta/scripts/generate-region-phaser.ts` com o Bun do CI (1.3.11)
  ou o `check:region-phaser` reprova.

Testes: `editor/faisca/exploradorEditorUi.test.tsx` (barra e Refazer, trilho, cartas, frases,
Linha, forma no toque e Contorno, Girar 90°, Espelhar, Partes com limite/nomes/olho/grupo,
Quadros com limite/papel de seda/Ver mexer/menos movimento, Faísca sem mudança, aula do
Explorador no editor comum, galeria, `partes.ts`). Ajustados: `faiscaEditorUi.test.tsx` (o
Explorador agora abre aqui), `faiscaVector.test.tsx` (a montagem de 16/12 testada na aula; a caixa
sem Borracha/Balde no Construtor) e `pedagogicalPresentationUi.test.tsx` (o vetor no Construtor).

## O Pinta da Faísca (16/12/2026, prancha 2 do canvas aprovado)

Plano: `~/.claude/plans/cantinho-do-adulto-fica-quirky-peach.md` (§2). O desenho VETORIAL da Faísca
abre no `FaiscaVectorEditor` (`components/editor/faisca/`). O `EditorScreen` o escolhe com
`presentation.band === 'faisca'` e o asset vetorial (nem regional nem projetado). ⚠️ Nunca
`creatorBandLayout`: ele inclui o Explorador, que desde 17/12 tem a seção própria acima (o mesmo
editor com `band="explorador"`). Pixel e mapa seguem no editor comum.

- **Por baixo é o mesmo editor**: `VectorEditorScope` + `VectorStage layout="faisca"`. O palco fica
  sem réguas, sem o `VectorPaperPicker` (folha branca), sem a barra flutuante da seleção e com
  `zoomToFit()` ao montar e no `ResizeObserver`. Mesmo documento, mesmo desfazer, mesmo autosave.
- **Barra** (96 px): Voltar (o mesmo flush do `EditorTopbar`; some numa aula), miniatura, nome e
  "Guardado", Desfazer, Apoios (`FaiscaApoios`: o `ApoiosMenu` da ui com a régua de gravar do
  `CreatorPresentationControls`, sem o Ouvir), "Me ajuda" (só com `hostChrome.askHelp`) e "Pronto!".
  Saíram Tamanho, nuvem, atalhos, Baixar, Usar no Estúdio e Refazer.
- **Trilho**: Lápis `brush`, Balde `fill`, Formas, Peças, Mexer `select`, Apagar `eraser`
  (`faiscaEditor.ts`). As figuras prontas e as peças exigem `select`. Em Formas, Linha usa
  apenas `line`. Arrastar mostra a prévia com a cor e a grossura escolhidas. Soltar conclui um
  traço e mantém a Linha ativa. Cada traço tem seu próprio desfazer. Uma troca por fora (atalho)
  move o trilho (`faiscaToolFor`) ou volta para a do instrumento.
- **Cartas** (flutuam por cima da folha desde 17/12/2026; antes, faixa fixa de 118 px): grossura 3/8/16 (abre no médio 8), formas e peças
  (`pecas.ts`), Mexer (Maior/Menor com `FAISCA_SCALE_STEP`, Copiar, Na frente/Atrás = `moveOrder(±1)`,
  Tirar). Forma e peça nascem no meio (um terço do lado menor), num commit só, escolhidas, e o trilho
  vai para o Mexer. A segunda igual nasce deslocada (`offsetInsideDoc`). Peça de várias partes nasce
  num grupo.
- ⚠️ **`pecas.ts`**: desenhadas na caixa de 24 do ícone e só com M/L/C/Z absolutos. Um `a` ou um
  relativo seria ignorado por `parsePathD`, e mover ou redimensionar deixaria a peça para trás.
  `makePath` nasce sem preenchimento (é o pincel): coração, nuvem e boca reacendem o `fill`.
- **Cores**: as 12 do canvas. A cor e a grossura moram no editor da Faísca e são re-armadas no estilo
  do escopo (`adoptStyle`) ao voltar para Lápis, Balde ou Apagar. Assim o estilo da forma escolhida
  no Mexer não vaza para o próximo traço. No Mexer, a cor pinta a seleção pela régua do Balde
  (`paintShape`).
- **Borracha**: passar o dedo apaga. O gesto `erase` do `VectorStage` tira cada forma tocada sem
  desfazer próprio e o solto fecha um desfazer. O alcance é a grossura escolhida.
- **Frases** (`COPY.faisca.fala`, fixas, sem texto da criança): o balão do Zappy (`/zappy/happy.webp`)
  as mostra com o Ouvir. "Pronto!" faz `flush()` e abre a festa (`Dialog`): a criação grande, a
  frase da festa, "Continuar" e "Meus desenhos" (o mesmo caminho do Voltar).
- **Galeria da Faísca**: sem Trazer foto, Trazer de volta, Trazer mapa, Baixar tudo e Selecionar
  (nem no erro de leitura). "Começar de um modelo" só mostra modelos vetoriais
  (`templateStyle` → `TemplatePicker style`).

**Contrato novo** (`core/types.ts`, exportado no index):
- `PintaHostAdapter.renderPlatformListen?({ textos, rotulo? })`: o Ouvir do host (voz do Zappy). Sem
  ele, a pílula lê com a voz do aparelho e some onde o aparelho não fala. O tipo usa
  `import('react').ReactNode` inline, porque `types.ts` é alcançável do barril puro `/assets`.
- `PintaHostAdapter.newDrawingSize?: {width, height}` dá a área de referência do cenário novo
  em Desenhar. A Faísca usa `faiscaSceneSizeOf` em `GalleryScreen` para aproximar essa área com
  a proporção do palco da Cena Viva (1180 × 600). Pequena gera 413 × 210, Média gera 590 × 300
  e Grande gera 1003 × 510. Se faltar uma dimensão ou ela sair dos limites inteiros de 16 a
  2048, vale a folha de 590 × 300. O personagem continua com quadros de 128 × 128.
  Fora da aula, a grade de seis colunas e quatro linhas é uma guia do editor de cenários.
  Nos desenhos antigos ela indica o recorte central. O arquivo conserva suas dimensões e a
  exportação inclui somente a arte.
- `PintaHostAdapter.guardianInbox?: { list(), ack(id) }` (`PintaGuardianInbox`): ao carregar a
  galeria, em qualquer faixa, cada arquivo entra por `importBackupFile`, o mesmo caminho do "Trazer de
  volta". `ack` só depois de entrar. Falha não confirma, só vai para o `console.warn`. Depois vem um
  aviso: `COPY.faisca.inboxOne` ou `inboxMany`. ⚠️ O Blob vira `File` pelos BYTES
  (`arrayBuffer`): no happy-dom, `new File([blob])` grava "[object Blob]".
- `PintaHostChrome.askHelp?: { href, label, onNavigate? }` (`PintaHostChromeAskHelp`): só dados. O
  clique simples chama `onNavigate`; com modificador, quem navega é o navegador (`isPlainClick`, agora
  exportado de `hostChrome.tsx`).

CSS: as receitas `.pin-faisca*` no fim do `pinta.css`. Elas usam `--fx-toque`, `--fx-raio` e
`--fx-relevo`, com os números do canvas como reserva. As cartas e as cores são `<fieldset>` (o lint
pede o elemento semântico), por isso a moldura do navegador é zerada.

Testes:
- `editor/faisca/faiscaEditorUi.test.tsx`: a barra, Me ajuda, as cartas, as frases, formas e peças
  com um desfazer, o Mexer, as cores, o `renderPlatformListen`, a festa, a galeria, o tamanho da
  folha, o `guardianInbox`, e Explorador e pixel sem mudança.
- `editor/faisca/pecas.test.ts`: cada forma e peça volta igual do sanitize; os caminhos passam no
  `parsePathD`.
- Ajustados: `vector/faiscaVector.test.tsx` e `pedagogicalPresentationUi.test.tsx`. Neles o vetor da
  Faísca não tem mais caixa nem "Mais ferramentas", e o vetor desse teste passou para o Explorador.

## Os números do cartão do Estúdio (16/12/2026)

`listGalleryForStudio` (`export/studioLibrary.ts`) devolve, opcionais, `frames`/`width`/`height`
(personagem: soma dos quadros e o quadro; cenário: o tamanho), `tiles` (peças) e `cols`/`rows`
(mapa; o conjunto lê o mapa de dentro), por `galleryCardFacts`, só do registro: nada é desenhado
nem exportado. Mapa regional não traz números. É o "Personagem · 4 quadros" das janelas "Trazer" do
Estúdio. Teste: "traz os números do cartão" em `studioLibrary.test.ts`.

## Virada, lote V6 (07/12/2026)

A nuvem das criações desta ferramenta vem da fábrica `creationsCloudFor` do member-shell
(`lib/canonical-creations-cloud.ts`): em `legacy`, a nuvem V1 de sempre; com a fonte canônica, o
transporte canônico, com as mesmas marcas. Detalhes: `docs/implantacao/escola/README.md`.

## A curadoria da caixa tem contexto próprio (07/12/2026, trilhas por faixa, lote T8b)

- `adapter.allowTools` (o bloco de aula e, agora, o Pinta essencial da faixa) chega pelo
  `PintaToolCurationProvider` (`components/editor/editorContext.tsx`), montado pelo `EditorScreen`
  em TODO editor. Antes a curadoria morava no contexto do editor, que o cenário grande
  (`TilemapEditor regional`, `RegionalSetEditor`) e o mapa projetado não montam: lá ela chegava
  vazia e todas as ferramentas apareciam. `useToolCuration()` lê só o contexto novo.
- O Pinta essencial da faixa etária usa `PINTA_TOOL_PRESETS.essencialDaFaixa` (o essencial das aulas
  mais o nível "Começar" do mapa: `select`, `pan` e os objetos básicos). ⚠️ Nunca aplique o preset
  `essencial` ao Pinta livre inteiro: a camada de objetos do mapa ficaria sem caixa.

## LG05 — oficina única, autoria 9 (27/11/2026)

Plano e recibos: `docs/superpowers/plans/2026-11-27-lg05-regras-projecoes.md`. O contrato desta fonte é leitor causal 8, gravador 8 e teto nativo 9, definido uma vez em `pinta-workshop-capabilities.ts` e usado pelos hosts Kids, adulto e Arquipélago. A promoção do gravador depende da implantação prévia de todos os leitores e da imagem compatível; preparar a fonte não comprova implantação.

Mapas ortogonais, isométricos e hexagonais e livros de autorregras usam o catálogo, a autoridade, o histórico, o autosave e a fila causal comuns. O gesto publica cada pincelada na autoridade e registra um desfazer ao terminar; regras armadas permanecem prévia até aplicar. PNG 6/cena 5 passa pelo mesmo ponto de admissão do PNG 5. O preparador comum substitui o exportador anterior. Não conservar gravador, seletor ou implementação pública alternativa.

Arquivos anteriores continuam legíveis/importáveis e migram pela mesma autoridade; o codec conserva o envelope mínimo exigido pelo conteúdo. O contexto de aula mantém seu isolamento e suas permissões. Os registros de 23/11 abaixo são históricos: recusas de editor projetado, PNG 6 e teto público 8 não descrevem este contrato. Python e seus catálogos continuam na LG08.

## Painéis da oficina regional — revisão visual de 27/11/2026

`MapSidePanels` em `TilemapPanels.tsx` é a coluna compartilhada do editor regional, janela focal e mapas projetados: 12 px internos, 12 px entre grupos, largura 272 px em desktop e rolagem própria no celular. O `Panel` continua usando o visual existente. A janela focal usa `.pin-bar`, `.pin-bar-name` e o `SaveBadge` compartilhado (`EditorSaveBadge.tsx`), preservando as mensagens anteriores de falha. Seu rodapé usa duas linhas em tela estreita para manter desfazer/refazer, dimensões e zoom inteiros. Provas: 37 testes focados, tipos Pinta e oito percursos de projeção em desktop/toque; medidas reais em 390 px sem transbordamento e alvos de 44 px. Publicação da fonte é conferida no plano LG05, não inferida por este registro.

## Oficina de cenários: como está em 23/11/2026

Estado e próximos passos: `docs/superpowers/plans/2026-11-23-pinta-estado-da-retomada.md`. Os
números de formato moram em `@sistemazero/core/creations` (`pinta-format.ts`), nunca aqui.

### Oficina, nativo 8/9 e físico 3

A oficina é a persistência `createWorkshopPintaPersistence({ nativeCeiling })`
(`state/workshopPersistence.ts`). Ela guarda os documentos que o editor clássico não guarda:
- **nativo 8:** mapa por regiões (`RegionTilemapAsset`, chunks de 32 × 32, coordenadas
  assinadas). Na nuvem é `formatVersion` 7;
- **nativo 9:** mapa com livro de autorregras (`automapping`) ou mapa projetado (`projection`).
  Na nuvem é 8;
- **físico 3:** o registro do mapa regional no IndexedDB, com cabeçalho e chunks gravados à parte
  (`localRegionAssetAuthority.ts`, `localRegionEditing.ts`).

O Pinta solto (Kids e adulto) monta a oficina com teto **8**. O teto 9 fica só na qualificação
local (é o padrão da função). Gravar acima do teto lança `WORKSHOP_NATIVE_CEILING_MESSAGE` e não
grava nada. Um leitor antigo (6) vê o regional como "feito numa versão mais nova do Pinta"; nada é
apagado nem regravado. O Pinta da aula não tem oficina: persistência própria, sem mapas na galeria.

### Regiões e "Mundo gigante" (etapa 1, sem flag)

- **Criar:** cartão "Mundo gigante" no passo de tamanho do `NewAssetDialog` (1024 × 768 peças;
  só ocupa espaço onde se pinta). Aparece quando o armazenamento é a oficina e não há pedido de arte
  de missão.
- **Editar:** `RegionMapWorkspace.tsx` e a janela focal (`FocalEditorScreen`/`FocalRegionMapStage`).
  Ao sair de uma janela que gravou, um mapa já levado ao Estúdio é atualizado por
  `resyncStudioCopies`.
- **Na conta:** cada gesto da janela focal grava junto com a fila causal, numa transação só
  (`LocalRegionCausalBinding`; plano `2026-11-23-pinta-focal-na-conta.md`).
- **Ainda fora:**
  - etapas 3–5: terreno, objetos, conjuntos, caminhos, portas, animações e profundidade nas regiões;
  - etapa 6: mensagens, níveis, teclado/Esc e p95;
  - o menu de exportação, que só abre mapas de tamanho fixo;
  - a biblioteca do Estúdio, que recusa a captura regional com recado.

Plano: `docs/superpowers/plans/2026-11-23-pinta-etapa-1-regioes.md`.

### Nuvem causal para todo aluno (sem flag)

Todo aluno ativo usa a fila causal V4: o perfil kids com a conta responsável e o adulto com a
própria conta. O host lê o escopo que o servidor entrega (`PintaAccountSession` →
`usePintaAccount`). Saíram `NEXT_PUBLIC_PINTA_CAUSAL_CLIENT_V1`, `PINTA_CAUSAL_CANDIDATE`,
`PINTA_PALETTE_WRITE_CANDIDATE`, `PINTA_CAUSAL_QA_PROFILES`, `PINTA_WORKSHOP_SERVICE_READER` e os
`STUDIO_SEALED_*`. `scripts/ci/pinta-sem-flags.test.ts` impede que voltem.

O BFF só precisa da infraestrutura: `MEMBER_SHELL_HMAC_SECRET` e o R2 privado. Sem ela, as rotas
`/api/pinta/causal/*` respondem 404. O corpo nativo 9 depende da constante
`WORKSHOP_BODY_READABLE = PINTA_INVENTORY_READER_VERSION >= 8`; hoje o leitor é 7, então fica
fechado. O suporte em modo leitura ainda não recebe o escopo. Detalhes:
`docs/superpowers/plans/2026-11-23-pinta-sem-flags.md`.

### Autorregras

Ficam em `tiles/automapping/` (`book`, `engine`, `editor`, `import`, `native`), com o painel
`components/editor/MapAutomappingPanel.tsx`. São regras próprias do Pinta, feitas por exemplos em
várias camadas, e o livro viaja no nativo 9. Por isso só abrem com teto 9.

Vocabulário aprovado em 23/11, que a etapa 6 aplica na tela:
- **"Copiar o antes"**, **"Guardar o depois"** e **"🎲 Sortear de novo"**;
- sem o UUID da camada;
- sem o "Uma folha mudou" mostrado enquanto carrega.

### Projeções

Isométrica em diamante e hexagonal: `core/projectedDocument`, `export/workshopProjection.ts`
(nativo 9 com `projection`) e Scene 5 (`export/projectedScene.ts`). Geometria e provas:
`docs/pinta-cenarios/geometria-das-projecoes.md`. Tiled, Phaser e Godot levam o projetado; o
Pygame recusa de propósito.

A etapa 8 está fora do escopo atual: abrir e editar na oficina, PNG 6 e o Python projetado. Não
anunciar nativo 9 / nuvem 8 antes destes quatro passos:
1. teto 9 na oficina;
2. leitor e escritor 8 no host;
3. `PINTA_INVENTORY_READER_VERSION` 8 no core;
4. leitura do corpo 9 no BFF.

### Exportadores regionais e runners reais

`export/regionScenePackage.ts` monta os quatro pacotes com Scene 4. Guia de uso e limites:
`docs/pinta-cenarios/compatibilidade-exportadores-regionais.md`.

Os ensaios com os programas de verdade rodam em `packages/pinta`:

| Destino | Comando | Variável |
|---|---|---|
| Tiled | `bun test ./src/export/tiled/regional.test.ts ./src/export/tiled/rasterizer.test.ts` | `PINTA_TILED_BIN` |
| Phaser | `bun scripts/homologacao/verify-region-phaser.ts` | nenhuma (Node + Chromium do Playwright) |
| Pygame | `bun scripts/homologacao/verify-region-pygame.ts` (física precisa e antiga) | `PINTA_PYTHON_BIN` |
| Godot | `bun scripts/homologacao/verify-region-godot.ts [--dense]` | `PINTA_GODOT_BIN` |
| Raylib 2D | `src/export/pythonRegional2dBackends.test.ts` e o `pintaScenesModule.test.ts` do Estúdio | `PINTA_RAYLIB_PYTHON` |

Sem a variável, o ensaio pula com aviso. O Raylib precisa de janela, então pula no CI. Com `PYTHON`
apontado, faltar pygame-ce ou pgzero reprova em vez de pular (`src/testing/ciPython.ts`).

`check:homologacao` (mapas de tamanho fixo) usa **outros nomes**: `PYTHON`, `TILED` e `GODOT`, com
`--exigir-pygame`, `--exigir-tiled` e `--exigir-godot`. Nesta máquina, Tiled e Godot ficam em
`.tmp/pinta-tools/` da árvore principal.

### Conferências dos gerados

Rodar a cada integração. Outras frentes já deixaram arquivos gerados velhos duas vezes.

```powershell
bun run --cwd packages/pinta check:region-phaser          # export/phaser/regionPlayer.generated.ts
bun run --cwd packages/pinta check:phaser                 # Phaser embutido: SHA-256 e licença
bun run --cwd packages/studio check:pinta-region-runtime  # tocador regional do Estúdio
bun run --cwd packages/studio check:pro-engine-copies     # cópias do motor no Pro
bun run --cwd packages/studio-runtime check:validation-profile
cd packages/studio && bun scripts/gen-pinta-scene-python.ts --check   # trecho de cena do pinta.py
bun packages/core/scripts/gen-pinta-scene-transform.ts --check
```

### Tetos do motor 2D com cenário (Estúdio)

Os tetos de `f79c03025` foram aprovados pela dona em 23/11:

| O que | Teto |
|---|---|
| Motor com cenário (Jogo 2D / Avançado) | 394.000 / 435.000 |
| Fragmento sobre o legado | 25.000 |
| Tocador privado antes dos dados (Jogo 2D / Avançado) | 422.500 / 464.000 |

Os valores ficam em `official-extensions/map-2d/bootstrap.ts` e `regionBootstrap.ts`. Todo
aumento futuro vai com a medida de `bun packages/studio/scripts/measure-pinta-runtime.ts`.

## Retomada do rollout e regiões (21/11/2026)

O código integrado lê nuvem 6 e declara escrita 6 para mapas, folhas e conjuntos.
Isso não atesta a versão implantada: o leitor de rollback 85d16fcd9 declara 4.
Conferir a fonte publicada e executar produtor real, CAS, cliente antigo e
rollback antes de concluir o rollout. As seções datadas abaixo incluem o histórico
do corte anterior; os números atuais pertencem a `core/creations/pinta-format.ts`.

O ciclo do gravador 6 foi homologado com login em staging em 21/11: B → A → B,
edição local conservada em A e sincronizada intacta por B; serviço temporário
removido, frontends compartilhados preservados. Alcance e recibos em
`qa/rollback-publicado-2026-11-21/`, no diretório da missão. Não confundir essa
prova com ativação dos futuros contratos de regiões ou com o ciclo final do jogo.

Em 21/11, `RegionTilemapAsset`/codec 8 ainda eram preparação interna. Desde 23/11 as regiões
estão ligadas para todos (seção acima). As frases "não é suporte no host" e "constantes públicas
inalteradas" dos parágrafos seguintes registram os lotes de 21–22/11.
Plano aprovado: `docs/superpowers/plans/2026-11-21-pinta-missao-retomada.md`.

`export/regionScene.ts` é emissor privado de cena 4. Compartilha metadados e
recursos/imagens com o conversor legado, admite todos os cabeçalhos e orçamento
agregado antes dos payloads, mede o JSON UTF-8 completo e usa o codec do Core.
Retorna `json` para transporte e `scene` para memória; nunca serializar os
`Int16Array` da segunda como DTO. `physics` conserva o modo autoral, independente
da versão de armazenamento. Imagens reais e reabertura da Vila em outro contexto
estão em `qa/emissor-de-cena-regional-2026-11-22/`. Não é suporte no host,
PNG 5, runtime ou exportadores externos regionais; constantes públicas inalteradas.

O compositor existente `sceneDrawing.ts` também aceita a cena regional privada,
visitando células armazenadas pelo leitor comum em ordem global. A definição de
conjunto desconta sua própria origem depois da escala; a imagem final desconta
a origem do mapa. `scenePng` confere o orçamento regional antes de DOM/imagens,
mantendo o comportamento legado. Provas de pixels, arte real e miniatura 512
estão em `qa/composicao-de-cena-regional-2026-11-22/`. Essa composição não é
exportação de dados PNG 5, runtime de jogo ou ativação na oficina pública.

`export/regionImage.ts` prepara/embute uma cena wire 4 em metadados privados
Pinta 5 no PNG. JSON e memória decodificada continuam separados; o encoder
compartilhado recebe texto já serializado e conserva a aquisição/serialização
assíncrona legada. Capa estática limitada a 4.096/lado, 4 Mi pixels e arquivo
final de 16 MiB; metadados/cena têm tetos próprios. PNG com dados Pinta anteriores
é recusado para não criar duas autoridades. Descritores de mundo não equivalem
a validar seus PNGs filhos: falta integração do loader/encoder do mundo e dos
motores antes do host. Fixture do leitor PNG 4 é autêntica e congelada, sem
seleção no produto. Provas em `qa/envelope-png-regional-2026-11-22/`.

`tiles/regionCells.ts` reexporta consulta/visita do Core; a implementação única
está em `creations/pinta-region-reader.ts`. Mutação permanece no editor e usa
as mesmas chaves/ordem/índice em memória. Não usar esses helpers como autoridade
de IO ou validação de documento. A leitura é para snapshots imutáveis já
admitidos; não há cache global de documentos. Provas e comparações exatas em
`qa/leitura-regional-compartilhada-2026-11-22/`. Motores ainda precisam consumir
regiões sem materializar `rows × cols`, respeitando a física legada/precisa.

`state/localRegionChunkStorage.ts` prepara o físico 3 como política opt-in do
IO transacional existente. `parsePintaRegionLayerLocations` confere cabeçalhos
antes das requisições de buffers; limites globais, IDs e dono das chaves são
obrigatórios. O padrão público continua no codec denso 1/2. Não selecionar a
política 3 na fábrica pública antes de integrar autoridade/CAS 8, espelho,
inventário/host, transporte e adaptadores. Abertura ainda lê os chunks do
documento; não anunciar carregamento sob demanda. Provas em
`qa/io-regional-interno-2026-11-21/`, no diretório da missão.

`createLocalAssetAuthority` é o mesmo mecanismo para as políticas nativas;
exports públicos conservam 0–7. `localRegionAssetAuthority.ts` seleciona 8 só
internamente e usa espelho compacto vinculado à revisão exata da autoridade,
sem repetir buffers. Validação conserva a origem causal da RAM. Quota da
persistência usa resumos por transação: não reutilizar cache de identidades
mutáveis entre gravações. Permitir exclusão estrita de dados inalterados para
liberar espaço acima do teto. A fábrica pública/host ainda não selecionam 8.
Provas e limites em `qa/autoridade-regional-interna-2026-11-22/`.

`createLocalPintaPersistence` compartilha a fábrica existente por política de
formato, conservando o padrão público. `localRegionPersistence.ts` é opt-in
privado: escolhe autoridade 8, físico 3 e quota regional completa, sem passar
regiões pelo cache/RLE legado da galeria de sprites. Namespace, FIFO, eventos,
CAS, cópias e lápides são os mesmos. O espelho compacto nunca substitui a
autoridade. Não exportar/selecionar essa fábrica no host antes de completar
galeria, transporte, adaptadores e segurança do inventário parcial da nuvem.
Provas em `qa/fabrica-regional-interna-2026-11-22/`. Abertura ainda reconstrói
todos os chunks do documento; isso não é carregamento sob demanda.

`captureRegionPintaAssetForImage` usa o capturador transacional comum com essa
política e inclui os lugares ligados por padrão, inclusive portas de conjuntos
usados como raiz. Captura regional estrita recusa inventário incompatível e
folhas indisponíveis; a captura visual pública conserva sua política anterior.
`regionAssetBundleToJson` reutiliza o coletor portátil e o backup privado 8,
conservando IDs e vínculos. Não selecionar no host antes dos adaptadores/cena
e da proteção de inventário parcial da nuvem. Provas e pacotes da Vila real em
`qa/captura-e-transporte-regional-2026-11-22/`; não homologam cena 4 ou exportadores
externos regionais, nem ativam importação 8 na galeria pública.

`RegionMapSetAsset`/codec 8 também permanecem internos. Captura, instância e
separação usam células por regiões e o clonador comum; a separação esparsa conserva
a árvore de grupos. O gesto admite no máximo 65.536 células ocupadas, além do teto
global de chunks; recusa conserva o mesmo mapa. Inserção/atualização de objetos
usam a admissão estrita para posições assinadas/fracionárias. Render e protocolo 3
ainda precisam ser integrados. Provas em
`qa/conjuntos-por-regioes-2026-11-21/`, no diretório da missão.

Seleção/clipboard e templates já usam o mesmo grafo e o modelo interno de regiões.
Colar religa também dependentes indiretos das versões privadas, com admissão atômica
de objetos/recursos; alinhar valida todos os destinos antes do gesto. O espelho de
clipboard 3 conserva posições assinadas/fracionárias e é recusado pelo módulo antigo;
1/2 mantêm os bytes anteriores. O template usa base neutra sem materializar o mundo.
Isso não ativa formato 8 público. Provas em `qa/objetos-por-regioes-2026-11-21/`.

O espalhamento também usa limites assinados e deltas fracionários no núcleo
interno. Amostras têm teto de 65.536, e objetos/recursos são admitidos juntos.
O clonador comum aceita IDs determinísticos por gesto; cada cópia religa as peças
privadas. `MapObjectArtwork` resolve a arte no snapshot exibido, inclusive prévia,
e não apenas no editor salvo. O formato 8 ainda não está ativo na oficina.
Provas, comparação com 48 composições legadas e retificação do hook de CPU em
`qa/espalhamento-de-objetos-por-regioes-2026-11-21/`, no diretório da missão.

O render de chunks também usa o leitor comum e `mapCellBounds`, com coordenadas
globais assinadas. O recorte esparso visita apenas chunks armazenados; leitor por
camada/frame e cache de 32 MiB. A referência densa de QA mantém o alinhamento
global e o mesmo orçamento. O lote não ativa a oficina 8. Provas e achado de
precisão entre composição direta/cache com opacidade de camada estão em
`qa/renderizacao-por-regioes-2026-11-21/`, no diretório da missão. Esse achado foi
corrigido em `qa/precisao-de-opacidade-2026-11-21/`: `directPixels` exige alpha
composto 1; opacidade parcial conserva chunks canônicos. `usedBytes` inclui o
scratch. Os casos diretos qualificados continuam sem canvases; não ampliar o
orçamento nem relaxar igualdade de pixels para admitir uma composição diferente.

O teto efetivo de parallax continua 4, agora em `maxLayerParallax`: a edição não
aceita mais 16 para o leitor cortar na reabertura. Separar conserva o parallax
herdado e recusa uma composição densa fora do contrato. Nenhum estilo mudou.

O LRU de chunks reutiliza composições canônicas por conteúdo, com um único dono
por entrada: posição/camada não gera aliases retidos. Fingerprint é só índice;
atlas, tamanho, contagem de peças, fase e todas as células precisam coincidir.
Há uma colisão real nos testes e prova de mutação da comparação integral.
Expulsão/clear limpam o índice; bytes/scratch conservam o orçamento.
O atlas continua imutável por identidade. Não inferir fluidez global desse lote:
provas, controles sem repetição e medições em `qa/cache-por-conteudo-2026-11-21/`.

O lote seguinte refina estimativas que excedem a capacidade por composições
distintas, usando a mesma identidade e preparo do LRU. Receitas admitidas são
transitórias ao quadro e reaproveitadas no desenho. Excesso de bytes ou buckets
com oito colisões conserva a estimativa nominal/caminho anterior. Os guardas de
alpha/transformação não mudam. A capacidade segue em 32 MiB; nenhum dado autoral
é convertido em imagem. Medição do renderer e limites, incluindo o controle sem
repetição, em `qa/pressao-por-composicoes-2026-11-21/`. Não é SLA da oficina/IO.

O minimapa aceita o contrato interno de regiões com visão geral de no máximo
256 × 256 pixels e desempate global, visitando células armazenadas. O painel
existente usa a origem lógica nos destinos e conta buffers no orçamento; as cores
brutas legadas continuam sem cache, enquanto a interface compartilha cache por
identidade imutável. Não é exportação visual completa. Provas em
`qa/minimapa-por-regioes-2026-11-21/`, no diretório da missão. Miniaturas/imagens,
IO 3 e ativação pública 8 continuam pendentes; estilos do painel preservados.

As imagens de peças pixel/vetor também aceitam regiões internamente, pelo leitor
comum com visita opcional em ordem global linha/coluna. O percurso padrão por
chunks permanece igual. PNG de regiões tem admissão prévia de 8.192 px/lado e
16 Mi pixels; a miniatura tem teto 512 e o SVG 8 Mi unidades UTF-16. O SVG entregue
ao decoder usa o tamanho raster, conservando o viewBox lógico. `withSvgRootSize`
foi extraído do compositor portátil, sem duplicação; a área de `scenePng` conserva
o limite anterior compartilhado. A imagem antiga achatada permanece igual, e o
novo contrato usa composição completa das camadas. Provas em
`qa/imagens-por-regioes-2026-11-21/`. Objetos/conjuntos na imagem 8 ainda dependem
do adaptador Scene 4 existente no plano; não há outro compositor independente.

Pincéis usam o escritor comum com resultado de recusa; linhas/retângulos são
admitidos antes de gerar pontos e carimbos expandem blocos distintos. Cada coleção
e traço aceita até 65.536 destinos; revisitas não gastam o teto, e o pincel fica
estável até soltar. `replaceIfCurrent(expected, next)` é CAS **em RAM**: passe o
snapshot produzido pelo próprio gesto, não uma leitura recente para legitimar uma
proposta antiga. O retorno é o snapshot que sobreviveu aos assinantes, ou `null`.
A fachada de conjuntos possui identidade por revisão externa e adapta essa mesma
operação. Recusa/cancelamento não restaura a base sobre outra revisão do mesmo ID.
O CAS persistente/local da issue 026 permanece separado. Outros gestos contínuos,
geometria/câmera e ativação pública 8 continuam no plano. Provas e limites em
`qa/pinceis-por-regioes-2026-11-21/`, no diretório da missão.

Objetos e opacidade de camada usam a sessão `state/editorGesture.ts`, sobre o
mesmo CAS em RAM: término/cancelamento só atua na própria revisão sobrevivente.
Recusa no meio restaura a base; Esc, pointercancel e desmontagem cancelam o gesto.
Keyup não fecha um arrasto de ponteiro no range. O rascunho de polígono/caminho
retém revisão e camada iniciais e é descartado se mudarem. Estilos preservados;
isso não migra automaticamente os gestos de vetor/recursos, nem promove formato 8.
Provas em `qa/gestos-de-objetos-e-camadas-2026-11-21/`, no diretório da missão.

O papel/canvas usa `mapCellBounds` e conversões comuns de mundo, ponteiro e CSS.
Seleção, cursor, destinos do minimapa e ponto de inserção descontam a origem.
O canvas de oficina aceita o documento interno por regiões, com colisões pelo
leitor comum e bitmap limitado ao viewport. A biblioteca conserva coordenadas
assinadas/fracionárias e o deslocamento herdado; o legado conserva sua régua.
A grade passou a visitar somente linhas que podem atingir o canvas, com margem
de antialiasing em pixels e pontas/coordenadas originais. O lote isolado conserva
RGBA e orçamento; não resolve a pressão do cache em mapas densos. Provas e escopo
do perfil em `qa/recorte-da-grade-2026-11-21/`, no diretório da missão.
Isso não ativa edição pública 8: movimento SVG de objetos, recursos, modelos de
store/IO e adaptadores continuam no plano. Provas em
`qa/geometria-do-papel-2026-11-21/`, no diretório da missão.

O SVG de objetos usa `tiles/objectEditorSpace.ts`: origem global, limites locais
com offsets e frações regionais; o ramo denso conserva a aritmética anterior.
O overlay aceita leitura regional, mas o store público continua denso. Sem layout
válido, o gesto é cancelado; mudar zoom, anel, snap, ferramenta, camada ou store
também cancela somente a própria revisão. Não simular edição 8 por casts.
Provas em `qa/espaco-de-objetos-2026-11-21/`, no diretório da missão.

`ObjectScatterStroke` coleta posições do mundo com limites assinados e teto de
65.536 destinos distintos; segmentos excessivos são recusados antes da linha.
Uma recusa é terminal e não admite parte do segmento. A prévia da biblioteca
usa `MapLibraryPreview`, conservando estilos e compensando a origem no SVG.
Biblioteca/espalhamento confirmam pela sessão condicional, sem registrar histórico
se um assinante adotar outra revisão durante a escrita. As geometrias dos hooks
são conferidas também nos eventos, antes da limpeza dos efeitos. Preparação interna;
o store público continua denso. Provas em `qa/confirmacao-de-previas-2026-11-21/`.

**Terrenos por regiões (preparação interna):** `paintTerrain` usa o leitor comum
e `editMapCellBatch`, com vizinhança e gesto limitados a 65.536 casas. A busca de
variações conserva ordem/semente; falta de encaixe e de orçamento recusam tudo.
`collectTerrainRegion` distingue recusa de região vazia; `terrainRegion` conserva
a API de array. Formato 8 público, protocolo 3 e mensagens da oficina expansível
continuam condicionados aos demais consumidores. Provas e limites em
`qa/terrenos-por-regioes-2026-11-21/`, no diretório da missão.

Versões de recursos usam o mesmo núcleo para mapas densos e regiões internas.
A captura 8 e a migração densa conferem snapshots canônicos integralmente, sem
normalização com perda nem cópia dos buffers já guardados. Troca de objeto
recusada não deixa snapshot solto. Origem/horário inválidos e carimbos futuros
não geram uma versão ilegível. Dependências e limpeza conservam cadeias privadas.
Provas em `qa/versoes-de-recursos-por-regioes-2026-11-21/`, no diretório da missão.
O formato 8 continua interno; store/IO e adaptadores seguem condicionados aos
consumidores completos.

Memória de regiões é contada por buffer de chunk; `snapshotShared` delega para
`sharedAssetParts`, sem outro histórico. `retainedAssetBytes` inclui regras e
propriedades nas edições/capturas. O leitor legado conserva a métrica de payload
de `assetBytes`: não recusar retroativamente seus catálogos por uma estimativa
nova. O leitor interno 8 e a migração usam a métrica ampliada. Tetos preservados;
isso não é medição de heap nem ativação de store/IO 3. Provas em
`qa/memoria-por-regioes-2026-11-21/`, no diretório da missão.

Camadas internas por regiões usam os mesmos comandos de árvore, com criação
vazia e teto compartilhado de 32. `tilemapLayerHeader` exclui payload da comparação;
`sanitizeRegionLayerHeader` compartilha a admissão com o leitor 8. Defaults
explícitos e offsets fracionários não são canonicalizados para o legado. A troca
de folhas conserva o vínculo explícito e a trava herdada; o ramo denso mantém
sua política. Provas em `qa/camadas-por-regioes-2026-11-21/`. Achatar, remapear,
store/IO e adaptadores ainda precisam completar os consumidores antes da promoção.

Remapeamento de peças também admite regiões internamente: duas passagens de
orçamento antes do payload, chunks inalterados compartilhados e recusa atômica
de índices fora do contrato. `remapTilesetConsumers` sobrepõe todos os pendentes
antes de filtrar consumidores; não ressuscitar referências da galeria confirmada
entre dois comandos antes do autosave. `commitLinked` informa aceitação efetiva
para a seleção acompanhar somente a operação aceita. Mesmos estilos e tetos.
Provas em `qa/remapeamento-por-regioes-2026-11-21/`. Isso não promove store/IO 3.

Consultas por casa e detecção de frente admitem regiões internas. Os achatados
aceitam a origem lógica, com recusa antes do payload acima de 65.536 casas;
`flattenMapWindow` oferece recorte explícito com o mesmo teto fixo. Não aumentar
esse teto ao ampliar o mundo autoral. A grade contém índices/folhas e não é cena
estruturada nem substituto do documento. O ramo denso conserva os resultados
anteriores. Provas em `qa/consultas-por-regioes-2026-11-21/`; promoção pública,
IO e adaptadores continuam no plano.

Crescimento/redimensionamento regional usa limites globais: expandir não move
portas, caminhos ou células. Recortar conserva objetos nas coordenadas globais,
inclusive fora da área visível, e só copia chunks com peças retiradas. Objetos
fora da tela continuam no documento; peças recortadas voltam pelo desfazer.
O ramo denso conserva âncora/deslocamento anteriores. A curadoria lê os chunks.
O diálogo de tamanho só fecha/anuncia sucesso quando a edição é aceita, e o topo
confere a própria revisão antes de gravar. Provas e distinção entre React agrupado,
Chromium e oficina real em `qa/tamanho-por-regioes-2026-11-21/`. Não promove formato 8.

## Formatos 4/5/6/7, tetos em dois níveis e carimbo na gravação (19/11/2026)

**Admissão interna 8:** o store existente é genérico, com `PintaAsset` como padrão
público. Consumidores internos explícitos podem usar `PintaMemoryAsset`; não usar
casts para simular suporte da oficina. Metadados de candidatos/lotes ligados são
conferidos antes de host, histórico e autosave. O cache fraco por instância exige
revisões imutáveis; não reutilizar seus resumos para wire mutável. O conjunto e
seu mapa compartilham o orçamento antes de decodificar chunks. Isso não ativa
backup/transporte 8, físico 3, cena 4 ou PNG 5; o orçamento JSON com encoder
efetivo ainda precisa ser integrado. Provas em `qa/admissao-de-metadados-2026-11-21/`.

**Backup regional interno:** `export/regionBackup.ts` prepara o contêiner 8 com
RLE/codec/layout existentes, restauro atômico e medição exata de UTF-8 antes da
string final. Bitmap com campo futuro precisa recusar antes do decoder legado
o descartar. O arquivo 8 tem orçamento separado de 32 MiB de buffers decodificados,
além dos 32 MiB de texto: somar cabeçalhos antes do primeiro decoder, contando
cópias repetidas. Não aplicar essa política retroativamente a 0–7 nem alegar
heap de 32 MiB. O escritor/importador públicos continuam em 7; medição antes do
histórico, IO 3 e adaptadores seguem pendentes. Provas em
`qa/backup-regional-interno-2026-11-21/`.

**JSON antes do histórico:** `RegionBackupSizeCache` mede a representação real
por objetos autorais imutáveis, com números em chaves fracas; não reencodar o
mapa completo a cada gesto. Core confere descritores/buffer antes de `cellTile`.
Store admite o snapshot inteiro ligado, incluindo timestamp, antes do host e
do histórico/autosave. Lotes só legados conservam sua política. Não confundir
esse limite com a quota de itens da galeria fora do lote, responsabilidade de
inventário/host/persistência. Físico 3, transporte público e adaptadores seguem
pendentes. Provas em `qa/admissao-json-2026-11-21/`.

**Referências nos conjuntos (21/11):** `core/mapClone.ts` é a operação comum de
clonagem/remapeamento usada por importação e conjuntos. IDs de camadas e objetos
possuem escopos separados. Um fragmento só troca o ID de uma versão incorporada
quando precisa religar propriedades de objeto nela; arte inalterada é reutilizada.
`createMapSet` admite o recorte antes de alocar; `detachMapSet` conserva locks
herdados. O remapeador preserva vínculos explícitos de folhas no modelo interno 8,
conservando a canonicalização densa. Conjuntos esparsos ainda não estão ativos.
Provas: `qa/referencias-de-conjuntos-2026-11-21/`, no diretório da missão.

Correções da revisão dos cenários 2D. Plano e decisões: `docs/pinta-cenarios/README.md`.

**Autoridade local offline (issue 026):** `pinta:local:document:<id>` é o documento
autoritativo; `pinta:asset:<id>` é espelho de compatibilidade. Revisão, espelho, cópias
e lápide são transacionais no mesmo banco/store. A primeira leitura moderna protege o
legado antes de entregar RAM. Divergência antiga vira cópia; origem de RAM acompanha a
linhagem, nunca a última listagem. Falha/quota aborta tudo. Não comparar por maior schema
ou horário, nem remover checkpoint para caber. Captura e exportação usam a mesma autoridade.
Saves protegidos têm custo O(galeria); só sprites mantêm o inventário incremental.

O caminho incremental de sprites também classifica as chaves na própria
transação `readwrite` do put. Documento protegido ou ID desconhecido do
inventário força a autoridade completa, mesmo que tenha surgido depois da
consulta anterior. O IO enumera cabeçalhos; chunks só são lidos por referências
admitidas pelo codec. O cache da quota separa projeções e confirmações, para
warmup/abort não autenticar bytes não gravados com timestamp igual. Provas e
contadores em `qa/gravacao-atomica-de-sprites-2026-11-22/`.

Leitores atualizados recuperam também RAM compatível quando a autoridade passa
a um formato ilegível: lote inteiro vira cópias religadas, com originais intactos.
Um consumidor futuro sob outro ID também impede alterar/apagar suas possíveis
artes vivas. O selo `pinta:local:compatibility:<readerSchema>` compara inventário
exato de IDs/revisões para permitir continuar a cópia; mudanças revogam a exceção.
Sem revisão confiável ou selo válido não há exceção. Envelope físico 2 e lápide
conservam o selo na mesma transação. Não inferir proteção de código histórico já
carregado ou inventário parcial de nuvem. Provas: `qa/recuperacao-de-formatos-futuros-2026-11-21/`.

**Chunks locais (etapa 8a):** mapas/conjuntos com pelo menos 32.768 células
usam envelope físico 2 (`storage: 'pinta-cells-32-v1'`) e chunks de 32 × 32
sob `pinta:local:chunk:`. O IO `assetAuthorityDb.ts` reconstrói o envelope
lógico 1 antes do planejador. `localChunkStorage.ts` valida limites e chaves
do próprio documento antes de alocar; chunk ausente/inválido aborta, sem
fallback para o espelho. Escrita, revisão, espelho, cópias e coleta de chunks
obsoletos são uma transação. Igualdade usa células exatas, sem hash de dados.
Leitores anteriores já recusam envelope `version > 1`; legado que ignora a
autoridade continua sendo recuperado pela issue 026. IDs antigos longos ou
Unicode não emparelhado conservam armazenamento denso, sem alterar o ID.
Nativo 3–7, backup, nuvem e contratos dos motores continuam independentes
desse protocolo físico. O espelho ainda grava o buffer completo e o
cabeçalho ainda leva os recursos imutáveis; não declarar escrita total de
apenas 2 KiB nem carregamento autoral somente da região visível.
Contrato, retenção, provas e limites: `docs/pinta-cenarios/revisao-2026-11-18/qa/autoridade-local-026.md`.

**Render sob pressão:** `TileChunkCache` mantém o teto de 32 MiB. Quando o
working set o excede, o compositor pode desenhar diretamente células alinhadas
a pixels, sem suavização/efeitos/composição especial. Escala fracionária com
peças transformadas conserva os chunks: a amostragem é diferente. O recorte
adicional usa os limites reais do canvas, nunca supõe clip pelo viewport.
Comparação com renderer publicado, orçamento e limites em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/render-sob-pressao-2026-11-20/README.md`.

**Carimbo `schema` e envelope `.pinta.json` dependem do conteúdo.**
- `PINTA_MAP_SCHEMA = 3`: o que é de CAMADAS (grupos, opacidade, deslocamento, trava, colisão,
  peça virada, mapa grande, conjunto de peças com mais de 64 peças).
- `PINTA_SCENE_SCHEMA = 4`: a CENA COMPLETA. No mapa, qualquer objeto com forma, giro, espelho,
  papel, arte, instância de conjunto ou propriedade tipada (`objectNeedsV4`), e propriedades
  tipadas de camadas/grupos. Nas peças, animação, terreno ou propriedade (`tilesetNeedsV4`).
- `PINTA_PRECISE_SCHEMA = 5`: offsets fracionários de camada. O leitor completo 4 também
  os arredondava, conservando o carimbo 4; ele precisa recusar o novo documento. Conjuntos
  exigem pelo menos 4 e acompanham o formato do mapa interno.
- `PINTA_RESOURCE_SCHEMA = 6`: catálogo de versões autocontidas de artes e seleção de animação
  por objeto. IDs da cópia são imutáveis; `sourceId` é proveniência,
  não dependência externa. Teto de 32 versões / 8 MiB físicos; limpeza explícita e histórico
  compartilhando as mesmas cópias. Contrato e provas em
  `docs/pinta-cenarios/missao-completa-2026-11-18/recursos-e-animacoes.md`.
- `PINTA_COLLISION_SCHEMA = 7`: `collision: true` nos objetos e opção explícita
  `physics: 'precise'` no mapa. `PINTA_MAX_SCHEMA = 7`. Campo ausente conserva o legado;
  não gravar `false` nem promover jogos existentes silenciosamente. Conjuntos acompanham
  o mapa interno. Cena 3 e PNG de dados 4 exigem o leitor `pinta-scene-physics-v1`;
  receitas permanecem em 1 (mapa) / 2 (mundo). O leitor de rollback lê nuvem 6 e
  declara 4; o gravador preparado declara 6. Conferir o rollout efetivamente publicado:
  somente a integração Git não comprova a subida dos documentos 6/7 para a conta.
- Motivo: o 3 foi publicado duas vezes com o mesmo número (bf6e895f só com camadas, depois a cena
  completa). O código de bf6e895f lia o 3 da cena completa e cortava o que não conhecia. Com 4 ele
  recusa o mapa (`null`) e recusa o arquivo (recado de versão). Reprodução manual e resultado
  medido no cabeçalho de `core/mapFormat4.test.ts`.
- Quem só usa camadas continua em 3; documento antigo continua sem carimbo e byte a byte igual
  (conferido contra o código de bf6e895f). A leitura aceita 3, 4, 5, 6 e 7, inclusive o mapa completo que
  já foi gravado com 3: ele é lido inteiro e passa a 4.
- `tilemapNeedsV3` continua respondendo "precisa de formato novo (3 ou superior)?", que é a pergunta do
  desenho e da entrega ao Estúdio. Para o número, use `tilemapSchemaFor`, `tilesetSchemaFor` ou
  `pintaAssetSchema`. ⚠️ Não compare `asset.schema === 3`: use as funções.
- ⚠️ O que o carimbo NÃO resolve: o leitor de PEÇAS de bf6e895f não confere `schema` (lê e descarta
  as animações) e o código de produção de antes das camadas não confere `schema` em nada. Para
  esses casos a proteção é a versão declarada à nuvem e a memória de carimbo da sincronia
  (`PintaFormatMemory`, CLAUDE.md do member-shell).

**O carimbo é recalculado em toda GRAVAÇÃO** (`withPintaSchemaStamp`): `state/persistence.ts`
(IndexedDB), `assets/wire.ts` (nuvem e aula) e `export/projectJson.ts` (arquivo). O editor muda o
mapa em memória sem mexer no carimbo, então só o sanitizador não bastava: o registro ia para o
disco sem carimbo e outra aba com código antigo o abria e cortava. Quem cria desenho em código
não precisa escrever `schema`; se escrever errado, a gravação corrige.

**Tetos da autoria, do formato e da aula (medidos em 18/11/2026).**
- `PINTA_LIMITS` permite CRIAR 256 × 256 células, 32 camadas e 256 peças. O total permanece
  em 2.097.152 células (4 MiB de índices). A expansão foi medida com gravação e reabertura
  reais, cache limitado e CPU 4× mais lenta; ver `docs/pinta-cenarios/missao-completa-2026-11-18/`.
- `PINTA_MAP_FORMAT_LIMITS` é o que o documento aceita ao ser LIDO: 256 × 256, 32 camadas, 256
  peças, 2.097.152 células. Importação, sanitizador e modelos passam por aqui.
- Mapa grande importado abre e pode ser pintado. Crescer, criar camada, criar peça e soltar
  conjunto além do teto de criação devolvem o MESMO desenho (a tela mostra o recado de limite).
- `PINTA_LIMITS.maxObjectCoord` fica no valor do formato (256 × 48) de propósito: puxar objeto de
  mapa grande para dentro do teto de criação seria corte.
- A entrega HTTP da aula mantém 128 × 128, 8 camadas e 64 peças em `PINTA_LESSON_MAP_LIMITS`.
  O editor da aula recusa a operação inteira antes do histórico/autosave e avisa pela Toast
  existente. Os valores do editor e de `members/src/domain/course/lesson-block.ts` são
  travados por teste de conformidade, independentemente da galeria pessoal.
- `TileChunkCache` empresta o canvas só até a próxima consulta. O render o desenha imediatamente;
  o próximo bloco pode reciclar esse canvas. O cache não amplia o teto para caber a tela inteira
  e o unmount o libera. O caso de um orçamento menor que um bloco usa um único canvas de
  trabalho: teto RGBA = max(orçamento, bytes de um bloco). Na configuração padrão são 32 MiB.

**Conjuntos (`tiles/sets.ts`).** `createMapSet` e `detachMapSet` não escrevem chave no valor
padrão (opacidade 1, deslocamento 0, sem giro, sem espelho). `detachMapSet` recusa, sem mudar
nada, o conjunto que (já girado) é maior que o mapa, e conta o teto de CRIAÇÃO de camadas.

**Peças (`tiles/tilesetOps.ts`).** Ao remover peça, `animations` e `tileProperties` que ficam
vazios somem do desenho (mapa vazio fazia o conjunto pedir formato novo sem usar nada).

**Teste de arquitetura das células (`tiles/cellAccess.test.ts`).** Além de `cells[`, a varredura
pega `.cells.forEach/map/some/...`, `for (... of x.cells)` e a máscara escrita na mão (`& 4095`,
`>> 12`). Arquivo novo que leia células reprova até entrar na lista com o que faz.

Testes: `core/mapFormat4.test.ts`, `core/mapFormat5.test.ts`, `tiles/sets.test.ts`, `tiles/tilesetMetadata.test.ts`, e os
blocos novos em `state/{persistence,galleryStore,clipboardStore,editorStore}.test.ts`.

## Trava de formato na nuvem: o leitor (17/11/2026)

Primeiro passo do conserto do risco M3 (cliente antigo regravando um mapa novo pela nuvem; ver a
nota mais abaixo). Diagnóstico e plano: `docs/pinta-cenarios/README.md`.

- A regra mora no core (`@sistemazero/core/creations`, `pinta-format.ts`):
  `PINTA_MAX_READ_FORMAT_VERSION` (o que este código lê), `PINTA_MAP_WRITE_FORMAT_VERSION` (o que
  mapas e peças declaram ao subir) e `pintaWriteFormatVersion(kind)`. A versão declarada é função
  do TIPO do desenho, nunca do conteúdo.
- A trava de leitura deve ser publicada antes do gravador. O leitor e o gravador completos
  usam versão de escrita de nuvem 4 para mapa, tilesets e conjuntos; demais tipos continuam em 1.
  O rollout A do documento 6 lê nuvem 5, conserva o gravador 4 e recusa enviar nativo 6 com
  declaração 4 sem apagar o checkpoint. Depois de verificar esse leitor publicado em staging,
  o rollout B habilita o gravador 5. Nunca publique o gravador novo antes do leitor.
  A implementação parcial de camadas declarava 2, a cena completa anterior declarava 3;
  ambas precisam ser barradas ao gravar o documento preciso 5. Nuvem e nativo são eixos distintos.
  Esta branch não executa rollout: ver o procedimento em `docs/pinta-cenarios/diagnostico-e-arquitetura.md`.
  O servidor não rebaixa versão; em rollback, a trava preserva o desenho e pede atualização.
- `PintaPersistence.getReadIssues?()` (`PintaReadIssue`): desenhos que o armazenamento conhece e
  este código não lê. A galeria (`galleryStore.readIssues`) mostra o aviso
  `COPY.gallery.newerFormat` com "Atualizar a página" e NÃO os põe na lista. O host preenche (ver o
  CLAUDE.md do member-shell).
- Testes: `state/gallerySync.test.ts`, `components/gallery/galleryNewerFormatUi.test.tsx`.

## Tela com MOLDE pedida pelo host (28/10/2026, o Arquipélago)

`PintaHostAdapter.initialCanvas?: PintaInitialCanvas` (`{name, width, height, guide}`, retângulos
em pixels com `marked` na frente): 1x no mount, depois que a galeria carrega e a nuvem assenta, o
`InitialCanvasOpener` (`components/PintaApp.tsx`) reabre o desenho de mesmo nome e tamanho
(`findInitialCanvasAsset`) ou cria um pela `galleryStore.createPrepared` (mesmo nome único e mesma
cota do `create`) e abre o editor. `core/guidedCanvas.ts` (puro): um cenário de pixel com DUAS
camadas, "Molde" embaixo e trancada (o contorno de cada face no índice 11 da Arcade; a marcada em
rosa, índice 3, desenhada por último para vencer na divisa) e "Pintura" em cima, vazia, que é a
ativa ao abrir. Tela fora dos limites (`isValidInitialCanvas`) fica na galeria com o recado de
erro. O Pinta não conhece o jogo: quem traduz o molde é o host (`member-shell/src/lib/
arquipelago-objeto.ts`). Playground: `?tela=<JSON>`. Testes: `core/guidedCanvas.test.ts` e o bloco
"tela com molde" do `PintaApp.test.tsx`. A tela com molde abre com o desenho inteiro à vista
(`fitZoomFor`: o maior degrau de `ZOOM_LEVELS` em que o lado maior cabe em `GUIDED_FIT_SIDE`, 480
pontos; a geladeira de 165 × 192 abre em 2×): o `PintaApp` abre esse desenho com `fit`, e o
`EditorScreen` passa a régua só para o cenário de pixel. Os outros desenhos seguem abrindo em 8×.
O nome com sufixo (`molde-geladeira-2`, quando o nome puro já era de outro desenho) também é
achado ao reabrir; o `createPrepared` dá o sufixo como o import.

## ⚠️⚠️ `content-visibility: auto` num cartão que recebe o ponteiro faz o cursor PISCAR (13/09/2026)

Relato dela: "quando passo o mouse em cima de um card de um projeto em andamento, o mouse fica
todo locão piscando". A causa é o `content-visibility: auto` que o cartão da galeria tinha desde
19/08.

A mecânica é um laço: passar o ponteiro torna o elemento **relevante**, o navegador renderiza o
conteúdo, a altura REAL substitui a reservada por `contain-intrinsic-size`, a linha da grade
reflui, o ponteiro deixa de estar em cima, o cartão volta a ser irrelevante e encolhe — e
recomeça. O cursor alterna entre mão e seta várias vezes por segundo.

⚠️ **A altura reservada não tinha como casar.** A miniatura é `aspect-square w-full` (no Molda,
`aspect-[4/3]`), então a altura do cartão vem da LARGURA dele, que vem do número de colunas. O
número reservado foi medido a 1440px com o menu aberto; em qualquer outra janela os dois
discordam por construção. **No Estúdio a mesma técnica é segura** porque lá o cartão tem altura
FIXA (`h-72` = 288px) e o reservado casa com ela — por isso a regra do `studio.css` FICA.

⭐ **Não se perdeu otimização:** o custo real é pintar o canvas da miniatura, e isso já é
preguiçoso por `IntersectionObserver` (`useNearViewport` no `AssetCard`, `paint={near}`). O que o
`content-visibility` poupava a mais era o layout de meia dúzia de nós.

> Sempre consulte o Context7 (docs atualizadas) antes de mexer em lib/framework, e use
> Octocode para pesquisa/exploração de código no GitHub.

**Pinta** — editor de assets de jogos para crianças com DOIS estilos de igual peso: **pixel art**
e **vetor** (formas SVG). Nos dois dá para criar personagem ANIMADO (com preview rodando), cenário,
peças (tileset) e mapa (tilemap), com export compatível com o Estúdio. Jornada do produto: Pensa
planeja → **Pinta desenha** → Estúdio constrói. Biblioteca INTERNA do monorepo, consumida como
**TS source** (modelo do pensa/studio): sem build; os apps usam `transpilePackages` +
`@source "../../../pinta/src"` + `@import "../../../pinta/src/styles/pinta.css"` no globals.css
(MESMO gotcha do Studio — sem o @import as utilitárias `pin-*` são no-op).

## API pública (`src/index.ts` — TUDO fora dela é interno)

> Exceção deliberada: o subpath **`@sistemazero/pinta/studio-library`**
> (`src/export/studioLibrary.ts`) — a face de DADOS para o host ligar o "Trazer
> do Pinta" do Estúdio (08/2026): `listGalleryForStudio()` (resumos + miniatura
> leve: pixel/tilemap-pixel = PNG pequeno, vetor = SVG dataUrl sem canvas, cache
> por namespace + id + `updatedAt`) e `exportAssetForStudio(id)` (payload da ponte já validado
> pelos tetos — `ExportForStudioResult` com `reason` tipada). Zero React lá
> dentro (o import dinâmico do host não puxa o app); o host seta o namespace
> pelo `setPintaStorageNamespace` RE-EXPORTADO no próprio subpath.
>
> ⭐ **`exportLoadedAssetForStudio(asset)`** (14/10/2026, "Trazer da equipe" do Pensa em
> equipe): o MESMO payload do `exportAssetForStudio(id)`, a partir de um desenho JÁ carregado e
> **sem tocar o IndexedDB** (o desenho é da COLEGA: desceu da conta dela como `.pinta.json` e o
> host o lê com `assetFromJson`). Os dois passam pelo mesmo `exportResolvedForStudio`. O MAPA
> sozinho não tem as peças que aponta: volta `{ok:false, reason:'needs-tileset', message}` com
> `NEEDS_TILESET_MESSAGE` (frase de criança, exportada), e NUNCA vai buscar as peças na galeria
> deste perfil (seria um desenho de outra pessoa com o mesmo id). Testes em
> `export/studioLibrary.test.ts` (zero leitura/gravação no IDB pelo `idbMockStats`, payload
> idêntico ao do caminho da galeria, mapa sem peças, pixel sem canvas).

- **`setPintaStorageNamespace(viewerId)`** — o host chama ANTES de montar (isola a galeria por
  PERFIL no IndexedDB; vazio = store default `sistema-zero-pinta`; mesmo contrato do studio).
> Segunda e terceira exceções: **`@sistemazero/pinta/lesson`** (`src/lesson/index.ts`), a face
> React do BLOCO DE AULA (`PintaLesson`, `PintaHandle`), e **`@sistemazero/pinta/assets`**
> (`src/assets/index.ts`), o desenho como DADO — `createAsset`, `sanitizePintaAsset`,
> `assetToJson`/`assetFromJson`, `PINTA_LIMITS`, presets — sem uma linha de React, que é o que o
> servidor importa. Ver a seção dedicada mais abaixo.
>
> Quarta e quinta exceções (23/11/2026), as duas sem React:
> - **`@sistemazero/pinta/workshop-reader`** (`src/assets/workshopReader.ts`) é a oficina para o
>   host. Exporta `createWorkshopPintaPersistence`, `captureWorkshopPintaAssetForImage`,
>   `workshopNativeSchema` e `pintaWorkshopAssetFromJson`/`ToJson`. O `pinta-client.tsx` e o
>   `arquipelago-pinta.ts` do member-shell a carregam por import dinâmico.
> - **`@sistemazero/pinta/assets/causal`** (`src/assets/causal.ts`) é o verificador do BFF
>   autenticado. Exporta `inspectPintaCausalDocument`, `verifyWorkshopRuleSheets`, as provas
>   `provePintaCausalMutation`/`Pin`/`ConsumerRemaps`, `pintaCausalChangedSurvivingSlots`,
>   `pintaCausalPinSourceIds` e `MAX_PINTA_CAUSAL_DOCUMENT_BYTES`. Quem usa:
>   `member-shell/src/server/pinta-causal-{proof,content}.ts` e `lib/pinta-causal-authoring.ts`.
>
> Sexta exceção (11/12/2026), com React mas sem o editor: **`@sistemazero/pinta/quadro`**
> (`src/quadro/`) é o quadro PEQUENO de desenho (pincel com seis cores da paleta Arcade, apagar,
> desfazer e limpar; botões de 44 px; ponteiro na escala do quadro) que vira um PNG pelo handle
> (`png()`). Não abre armazenamento nem store. Quem usa: o "Conte o que você mudou" do fim da aula
> do Explorador (`community-kids/src/components/kids/desenho-da-crianca.tsx`), que guarda o PNG na
> conta da criança. Teste: `src/quadro/quadro.test.tsx`.
>
> O campo `exports` do `package.json` tem os caminhos: `.`, `./assets`, `./assets/causal`,
> `./assets/lesson`, `./lesson`, `./workshop-reader`, `./studio-library`, `./quadro` e
> `./styles.css`. Um subpath novo entra nos dois lugares.

- **`<PintaApp adapter={PintaHostAdapter} persistence?={PintaPersistence} />`** — uncontrolled,
  navegação por ESTADO (galeria ⇄ editor, sem router). `persistence` ausente = IndexedDB do perfil.
- **`PintaHostAdapter`** (`src/core/types.ts`): `theme?` ('light' default kids | 'dark'),
  `studioOwned?` (só muda a COPY do sucesso da ponte), `onOpenStudio?`,
  `sendToStudio?(PintaExportedAsset) → PintaSendResult` — **ausente = o botão "Usar no Estúdio"
  não aparece** (degrade, padrão Pensa); desde 08/2026 o botão também exige
  **`asset.projectRef`** (desenho de um jogo do Pensa; o envio não conclui uma missão) —
  desenho avulso chega ao Estúdio pelo "Trazer do Pinta" de lá —, **`resyncToStudio?`** e **`initialAssetId?`** (ponte de
  MÃO DUPLA, 08/2026 — ver abaixo), **`taskSession?: PintaTaskSession`** e
  **`initialIntent?: PintaInitialIntent`**: `{projectRef, artKind?, style?}` vindo do Cartão de
  Criação aberto por `/pinta?missao=<id>` — abre o
  "Criar novo" pré-configurado UMA vez no mount (`takeInitialIntent` no appContext consome via
  ref; voltar do editor à galeria NÃO reabre). Com `artKind`, escolher o ESTILO pula o passo de
  tipo (`NewAssetDialog.initialRole` mapeia sprite/background/tileset → kind do estilo), o nome
  vem sugerido (`heroi`/`cenario`/`pecas` com sufixo anti-colisão) e o topo mostra o selo
  "Desenho para o jogo: <nome>". Fechar o diálogo descarta o intent.

`PintaTaskSession` é o contrato compartilhado `PensaMissionSession` de `@sistemazero/ui/pensa-mission-session`. `TaskBriefPanel` usa `PensaMissionPanel`: objetivo, regras, como conferir, referências, anotação e ações de missão. Não há passos de implementação, checklist nem progresso mantido pelo Pinta.

Entregas são referências persistidas por `assetSlotId`, com criação e revisão salva na conta. Com um único slot e nenhuma entrega, o editor salva antes de propor o vínculo inicial; várias partes exigem escolha explícita. O painel permite ligar o desenho aberto à parte escolhida. Uma missão concluída precisa ser reaberta antes de substituir sua entrega. Criar a arte e incorporá-la ao jogo são missões distintas: “Usar no Estúdio” não conclui nem bloqueia a missão de arte.

`PintaApp`/`taskSessionSave` fazem flush antes de concluir, vincular, continuar, pedir ajuda ou voltar ao plano. Falha conserva a edição, impede navegação/conclusão e mostra recado. O host confirma a gravação na conta, valida a criação e envia a revisão real; não invente `saveRevision`. O editor não remonta ao atualizar progresso. A troca para outra missão de arte ocorre somente depois do salvamento.

O painel recolhe para título e estado com a preferência recebida do host; falhas continuam visíveis. A receita de cor, geometria e acessibilidade é compartilhada em `@sistemazero/ui/tool-chrome.css`. O host abre `/pinta?missao=<id>` e retorna a `/pensa?plano=<projectId>`. O chrome de galeria permanece independente, com “Voltar para Criar”.

Testes: `TaskBriefPanel.test.tsx` (conferência funcional, vínculo por parte, erro recolhido) e `PintaApp.test.tsx` (flush antes de ação e navegação, falha impede saída). Contrato transversal: [reestruturação do Pensa](../../docs/plans/2026-10-16-pensa-reestruturacao-spec.md).

## Chrome do HOST na barra (07/09/2026)

O kids parou de pôr o selo "Guardado na sua conta" numa linha ACIMA do Pinta e o puxador do menu
numa calha ao lado: os dois entraram na barra do editor e no cabeçalho da galeria, desenhados
AQUI, com os botões e tons do Pinta. O contrato é `PintaHostChrome` (`core/types.ts`, espelho
estrutural do `HostChrome` do community-kids — **só dados, nunca `ReactNode`**: `menu:
{hidden, label, onToggle} | null` e `status: {tone, icon, label, text} | null`) e chega pelo
**`PintaHostChromeProvider`** (exportado no index, junto de `usePintaHostChrome`), que o host
renderiza em volta do `<PintaApp>`. Sem Provider (playground, adulto, `<PintaLesson>`) o contexto é
`null` e nada aparece — o editor ainda guarda `!lesson` nos dois pontos.

- `components/hostChrome.tsx`: `HostMenuButton` = a receita COMPARTILHADA `.sz-tool-btn-menu` de
  **`@sistemazero/ui/tool-chrome.css`** (44px, borda 2px, fundo de painel, sombra dura; "menu
  escondido" = borda e tinta suaves do acento via `[aria-pressed="true"]`, NÃO o
  `pin-tool-active`, que leria como ferramenta selecionada; sem `title`) — a MESMA do Estúdio e
  do Pensa (lote do mesmo dia: ela reclamou que os três tinham saído diferentes). ⚠️ Foi uma
  **ABA colada na linha da sidebar** até 11/09/2026; desde as telas-modelo é o QUADRADO de cantos
  de 12px dentro do padding (40px no mouse, 44px no toque), e o `--sz-tool-inset` saiu da barra
  do editor e do cabeçalho da galeria. `HostCloudStatus`:
  na barra (`variant="bar"`) a pílula pequena do `SaveBadge` (`.pin-bar-seal`, ver §"A barra do
  editor das telas-modelo"): em REPOUSO (tom ok) só a nuvem no círculo menta, com o nome no
  `title`; com algo acontecendo, o rótulo curto e, abaixo de `lg`, só o ícone (offline/erro
  mostram o texto sempre); no cabeçalho (`variant="header"`) a PÍLULA compartilhada
  `.sz-tool-status(--tom)` com a frase inteira; `aria-live="off"` — quem anuncia é o host.
- Editor: menu ANTES do Voltar (agrupados num `flex shrink-0 items-center gap-1`); status logo
  depois do `<SaveBadge />`. Galeria: ver §"A galeria das telas-modelo (11/09/2026)" (menu + seta
  de volta para Criar + a pílula do selo, com a conta em repouso); a linha `COPY.gallery.syncing`
  só aparece SEM status do host (senão "Buscando…" 2×). O editor IGNORA `back` e `account`.
- ⚠️ O host tem que importar o `tool-chrome.css` (o kids e o playground importam); sem ele as
  classes `sz-tool-*` não existem — por isso os diálogos e as barras do editor, que rodam também no
  admin/adulto, seguem nas variantes `pin-*` do `Button`.
- ⚠️ `core/types.ts` é alcançável do barril `/assets` (`purity.test.ts`): o contrato não pode
  importar React — por isso é dado, não elemento.
- Testes: `components/hostChromeUi.test.tsx` (galeria, editor, sem Provider, nulls),
  `lesson/pintaLessonHostChrome.test.tsx` (a aula embrulhada no Provider não mostra nada),
  `components/gallery/galleryHeaderUi.test.tsx` (as duas linhas) e `styles/tokens.test.ts` (a
  ponte `--color-pin-*` → `--sz-tool-*` nos dois temas).

## A galeria das telas-modelo (11/09/2026)

A galeria virou o MESMO desenho da "Meus Jogos" do Estúdio (a imagem-modelo dela; plano
`o-design-da-plataforma-composed-gray.md`, lote 7, passo 6): três FAIXAS de borda a borda que
rolam juntas dentro de `[data-pin-scroll-root]` (`.sz-tool-bands`, receitas de
`@sistemazero/ui/tool-chrome.css`, que o host importa):
- **creme** (`<header>`): [menu][seta] (`HostMenuButton` + `HostBackLink` em
  `components/hostChrome.tsx`: o quadrado `.sz-tool-back` com o nome no `aria-label`, "Voltar para
  Criar"; clique simples chama `back.onNavigate`, com Ctrl/Cmd/Shift/Alt ou o botão do meio fica
  com o navegador) + h1 `.sz-tool-title` + `.sz-tool-subtitle`; à direita SÓ o que a imagem tem
  ali: a pílula do selo (`status ?? account` em repouso, tom ok), "Trazer foto" (pílula quieta) e
  "Criar novo" (pílula primária). Linha 2 (`.sz-tool-toolbar mt-7`): os dois trilhos de chips, com
  ÍCONES DE LINHA no lugar dos emojis (Grid3x3/Shapes; PersonStanding/Image/Puzzle/Map; o "Todos"
  sem ícone; a legend continua visível) e a busca. A 1172px (1440 com o menu) a busca cai para a
  própria linha: os dois trilhos somam ~964px.
- **céu**: a grade `.sz-tool-grid` compartilhada (auto-fill de 13,75rem, 4 colunas de ~242px a
  1172px; a grade própria de 164px saiu) com o cartão **"Criar novo"** na FRENTE
  (`.sz-tool-card--new`; nome acessível "Criar novo Comece um desenho do zero.", e o botão do
  cabeçalho segue "Criar novo" EXATO: os testes usam o nome exato, nunca o regex). Com seções por
  jogo do Pensa ele mora nos "Desenhos avulsos" (que aparecem só com ele, se preciso); some com
  busca ou filtro; no modo seleção FICA, desligado (sumir faria todos os desenhos andarem uma casa
  na grade, a mesma régua das ações do cartão). A galeria vazia mostra o recado e o cartão sozinho
  (o botão "Começar meu primeiro desenho" e a copy `emptyCta` saíram).
- **lilás** (sempre que a galeria carregou, INCLUSIVE vazia: num aparelho novo trazer os desenhos
  de volta é o primeiro passo): `.sz-tool-cta-card` com "N desenhos guardados na sua conta" (só com
  `account`), "neste aparelho" sem ela, "Nenhum desenho … ainda" com zero; e o arquivo dos
  desenhos em pílulas creme: "Selecionar" e "Baixar tudo" (com desenhos, fora do modo seleção) e
  "Trazer de volta". ⚠️ Os três SAÍRAM do cabeçalho (a 1172px os cinco botões iam para uma 2ª e
  uma 3ª linha; o Molda move o "Baixar tudo" do mesmo jeito). Os dois `<input type=file>` seguem
  no cabeçalho, SEMPRE montados (o cartão lilás não existe carregando).
- **Cartão do desenho** (`AssetCard`): `.sz-tool-card` branco (a borda na cor do papel saiu; o
  tipo fica no chip), o nome EM CIMA em `.sz-tool-card-title` com o chip do papel e o selinho do
  estilo, a miniatura na caixa cinza-clara `.sz-tool-cover` (`AssetThumb surface="cover"`; o
  seletor "Trazer um desenho" do vetor segue com o xadrez, `surface="checker"`, porque roda também
  na aula e no admin, sem a folha), e as três ações de 44px embaixo.
- **Barra do modo seleção**: virou a IRMÃ de baixo da área que rola (`data-pin-selection-bar`,
  `shrink-0`), não mais `sticky` + espaçador `mt-auto`: com a última faixa esticando até o pé
  (`min-height: 100%`), um sticky depois dela faria a galeria SEMPRE rolar a altura da barra.
  Continua assentada no rodapé com a galeria curta ou comprida, e não cobre a última fileira.
- `Button` ganhou `pill|pillPrimary|pillSoft` (as receitas `.sz-tool-pill--quiet|primary|creme`
  SEM a base de utilitárias do Button: utilitária vence `@layer components`, e a pílula sairia com
  44px, 16px e peso 700 no mouse). `.pin-gallery-card` com `contain-intrinsic-size: auto 246px
  326px`.
- Medido no playground (1172x900, que é 1440 com o menu de 268): faixa creme de 268px (a imagem
  tem 215: é a linha a mais da busca), cartões de 242x326, busca de 280, "Criar novo" 135x40;
  escuro e 375px conferidos, sem rolagem lateral. No celular a grade tem uma coluna e o cartão fica
  alto (capa quadrada de ~319px): revisar no lote 9 (celular).
- Testes: `galleryHeaderUi.test.tsx` (as três faixas, os botões de cada lugar, o cartão novo, a
  capa, o lilás com e sem desenhos), `gallerySelectionUi.test.tsx` (barra irmã, cartão desligado)
  e `hostChromeUi.test.tsx` (seta com Ctrl-clique, seta sem menu, conta em repouso x aparelho, o
  selo vence a conta, o editor ignora a seta).

### A galeria por faixa (11/12/2026)

`GalleryScreen` pergunta `useCreatorGalleryBand()` (`@sistemazero/ui/creator-gallery-band`, que lê
`creatorBandVisual` do core). Sem faixa e do Inventor em diante: tudo acima, sem mudança. Faísca: a
abertura com o Zappy e o "Desenhar" ENORME (o do cabeçalho sai; o "Criar novo" fica), os filtros e
a busca dentro do "Procurar" (`<details>`), o `AssetCard layout="block"` na `.sz-tool-grid--blocks`
com as três ações à vista embaixo do bloco (sem menu: o "⋮" no cartão foi rejeitado por ela).
Explorador: a frase e o "Novo desenho" (= o "Criar novo", que sai do cabeçalho), cartões de sempre.
Construtor: "Na sua faixa: Completo", o "Novo projeto" (= "Criar novo"), a tabela
(`layout="row"`, `<li>` dentro de `CreatorGalleryTable`) com "Mudou …" e o "Ordenar" na linha 2. O
cartão "Criar novo" da grade só existe sem faixa. Testes: `galleryHeaderUi.test.tsx` (um por faixa).

## A barra do editor das telas-modelo (11/09/2026)

A barra de cima do editor virou o desenho da tela-modelo dela (plano
`o-design-da-plataforma-composed-gray.md`, lote 7, passo 11). Da esquerda para a direita:
[menu][voltar] · o ícone do papel e o nome · a pílula do tamanho · desfazer e refazer · o "Salvo"
· a nuvem do host; à direita os atalhos, "Baixar", "Jogar meu mapa" e "Usar no Estúdio".

- ⭐ **As receitas moram no `pinta.css` (`.pin-bar-*`), NÃO no `tool-chrome.css`**: o editor roda
  também no bloco de aula e no admin, que não importam a folha compartilhada. Elas pintam com os
  `--color-pin-*` (que já herdam a cor do host) e usam os `--sz-tool-*` só como primeira escolha
  da cadeia (`--sz-tool-ok-tint`, `--sz-tool-on-cta`). Mesmo formato do arquivo: sem `@layer`,
  prefixadas por `[data-pinta-theme]`. Altura: 60px (`min-height: 3.75rem`), borda de 1px.
- **Os botões da barra** são variantes do `Button` sem as utilitárias da base (a utilitária
  venceria a receita): `barPrimary` (a pílula azul), `barOutline` (branca com o fio) e `barQuiet`
  (a pílula pequena do tamanho, 36px no mouse e 44px no toque). As pílulas grandes têm 40px no
  mouse e 44px no toque (`--pin-bar-hit`). `IconButton` ganhou `tone="quiet"`: o quadrado claro
  (`bg-pin-bg`) do voltar e dos atalhos; desfazer e refazer seguem transparentes.
- ⭐ **UMA pílula azul só**: o "Usar no Estúdio" quando ele aparece (desenho de um jogo do Pensa,
  com `sendToStudio`); senão, o "Baixar". Com o "Usar no Estúdio" na tela, o "Baixar" fica branco.
  "Jogar meu mapa" é sempre branco.
- **O papel em ícone de linha** (os mesmos dos filtros da galeria: PersonStanding, Image, Puzzle,
  Map) na cor do papel (`text-pin-kind-*`), decorativo; o emoji saiu. O `title` com o nome EXATO
  continua no texto (`pintaLessonUi` usa `getByTitle('nave')`). O nome é Baloo 800 e é quem
  encolhe com reticências, nunca um botão.
- **O "Salvo" é pílula menta com o visto**, salvando é a quieta e o erro é a vermelha com o
  triângulo. O texto mora DIRETO na região viva (`role="status"`), como antes: é como o leitor
  anuncia e como os testes a encontram.
- **Contraste** (texto de 13 a 15px em negrito, régua de 4,5:1): o verde e o vermelho da barra
  levam um quinto da tinta do texto (`color-mix(in oklab, <tom> 80%, var(--color-pin-text))`), o
  que os escurece no claro e os clareia no escuro. Medido no playground em quatro cenários (kids
  claro e escuro; sem os primitivos do kids, claro e escuro): mínimo de 5,02:1.
- Testes: `components/editor/editorBarUi.test.tsx` (a estrutura, os tons, a pílula azul única, o
  mapa e a nuvem em repouso x com aviso). Seguem valendo `hostChromeUi` (menu antes do voltar),
  `PintaApp.test` (o "Salvo" com `role="status"`), `pintaLessonUi` (os `title`), `resizeUi`
  (o nome do botão do tamanho) e `shortcutsUi`.

## A área da ferramenta das telas-modelo (11/09/2026)

Ela liberou a área da ferramenta para seguir a imagem-modelo (lote 7, passo 12): de borda a
borda, sem o respiro `p-2` e sem os cartões flutuando no fundo.

- **O arranjo** (`EditorScreen`, `TilemapEditor`, ≥768px): `.pin-work` envolve a linha
  [coluna branca das ferramentas `.pin-col--start`][palco `.pin-stage`][coluna branca dos painéis
  `.pin-col--end`] e, embaixo, atravessando a largura inteira, a faixa azul-céu `.pin-band`
  (quadros, peças, medidas do mapa, zoom). Fios de 1px separam tudo. Tokens novos no bloco
  `[data-pinta-theme]`: `--pin-stage` (= `--color-pin-bg`, a imagem mede #f5f7fb),
  `--pin-col-head` (a faixa de título das seções) e `--pin-band` (`--sz-tool-band-ceu`, com um azul
  diluído da própria marca quando a folha compartilhada não existe: aula e admin).
- ⭐ **Painéis das colunas viram SEÇÕES pelo `PanelLook`** (`components/ui/Panel.tsx`): contexto e
  não prop, porque o mesmo painel (Prévia, Camadas, Cores) aparece na coluna do desktop E na
  fileira da tela estreita, e as sub-seções da Aparência herdam o visual de quem as contém.
  `card` (padrão) é o `.pin-panel` de sempre; `flat` é a `.pin-section` (sem moldura, faixa de
  título clara com o nome em caixa alta `.pin-section-title`, fio embaixo); `band` é a seção da
  faixa azul (o nome direto no azul). ⚠️ Por que não seletor de contexto no CSS (`.pin-col
  .pin-panel`): os diálogos e o menu de paletas renderizam INLINE dentro dos painéis (sem portal)
  e o `PaletteMenu` é `.pin-panel`; um seletor de descendente tiraria a moldura deles também.
- **A caixa de ferramentas** (pixel e vetor): sem moldura, grupos em grades de duas colunas
  separadas (`TOOL_GRID` em `toolGrid.ts`: o botão que sobra sozinho numa linha fica no meio,
  regra que só vale por grupo) com o fio `.pin-tool-divider` entre elas; a caixa mede 104px, como
  na imagem. O miolo rola com a barra ESCONDIDA e o degradê de "tem mais" (`ScrollMoreHint`, que
  saiu do `VectorRightColumn` para o próprio arquivo), porque a barra clássica comia a coluna; o
  `p-1` do miolo é o lugar do contorno de foco. O mapa segue com uma coluna só.
- **Os botões**: `IconButton` ganhou o gancho `.pin-icon-btn`, e dentro de `.pin-work`/`.pin-bar`
  o alvo é `--pin-hit` (40px no mouse, 44 no toque; era `--pin-bar-hit`). `tone="quiet"`
  (`.pin-icon-btn--quiet`) é o quadrado claro das ferramentas, das ações dos quadros e da prévia;
  o ativo (`.pin-tool-active`) é o azul CHAPADO (a sombra dura saiu). Os três da prévia são
  redondos (`.pin-round`). O "+" das seções é o `AddDotButton` (a bolinha azul de 26px dentro do
  alvo inteiro).
- **As cores**: os quadradinhos são `.pin-swatch` (sem borda grossa, um fio por dentro para o
  branco não sumir no branco, o ANEL azul no escolhido) e o "sem cor" é `.pin-swatch--none`, o tom
  claro com o `Ban` no lugar do xadrez (nos dois editores). As duas cores da caixa do pixel
  mudaram de arranjo: [trocar][principal] numa linha e a secundária, menor
  (`.pin-swatch--small`, a borda transparente é alvo), no meio da de baixo; ⚠️ antes a secundária
  ficava ATRÁS da principal, com metade escondida. Os slots do VETOR (placa e moldura) ficaram
  como estavam (o `vectorUi` trava a estrutura deles).
- **O resto da faixa e das colunas**: a animação é um cartão branco (a escolhida com a borda
  azul), os quadros e as peças são `.pin-thumb` (cantos redondos, o anel no escolhido),
  "N animações" é a pílula branca `.pin-chip`, o zoom é a pílula `.pin-zoom` e "Nova animação" é a
  pílula azul da barra (`barPrimary`). As camadas ganharam a miniatura em bolinha. O papel no
  palco é `.pin-paper` (fio + sombra por `box-shadow`: nenhuma borda que mude o tamanho do papel,
  que é o desenho vezes o zoom). As barrinhas que flutuam no palco viraram `.pin-float`. O cartão
  de dicas do primeiro uso virou a faixa `.pin-coach` com o ladrilho amarelo e a pílula azul, e a
  faixa da seleção do vetor passou a ter o fio de 1px (53px, o teste da moldura acompanha).
- **Tela estreita**: fora do escopo desta passada (lote 9). Lá os painéis seguem em cartão (sem
  `PanelLook`), a caixa segue a fileira de sempre e a faixa de baixo é um cartão azul.
- **Medido** no playground (1172x900, que é 1440 com o menu do kids): a caixa em 104px, sem rolagem
  de página em 1366x768 (a caixa rola por dentro com o degradê) nem em 768 e 390. Contraste nos
  quatro cenários (kids claro e escuro, sem os primitivos claro e escuro): menor texto 4,73:1 (o
  título das seções e as dicas, no claro do kids); o azul ativo e o "+" contra a coluna, 5,3:1 ou
  mais. ⚠️ Para medir ou fotografar o escuro, desligue as transições antes de trocar o tema (o
  navegador do Playwright fica fora de foco e as transições de cor não terminam: a medição pegava
  o fundo do tema anterior).
- Testes: `components/editor/editorAreaUi.test.tsx` (colunas, seções, palco, faixa, a caixa, as
  cores, a prévia, peças, vetor, mapa, e a tela estreita ainda em cartão).

## Galeria em DUAS linhas (07/09/2026, "o cabeçalho ocupa espaço demais")

> ⚠️ HISTÓRICO: substituída em 11/09/2026 pela seção acima (os cinco botões, a grade de 164px, o
> espaçador `mt-auto` e a barra sticky não existem mais; as variantes `tool`/`tool3d` do `Button`
> saíram na limpeza do lote, junto com as receitas `.sz-tool-btn`/`-3d` da folha).

Pedido dela, com a imagem-modelo do Estúdio: **linha 1** = menu do host + h1 "Meus desenhos" +
subtítulo à esquerda; à direita o selo do host e os **cinco botões** ("Trazer de volta", "Trazer
foto", "Selecionar", "Baixar tudo" como `Button variant="tool"` = `.sz-tool-btn`, e "Criar novo"
como `variant="tool3d"` = `.sz-tool-btn-3d`), com rótulo SEMPRE visível (decisão dela: a 1366px
com a sidebar aberta o cluster cai para a 2ª linha, e ela aceitou). **Linha 2**
(`.sz-tool-toolbar mb-12`; o header tem `mb-7`: 28px do cabeçalho aos filtros e 48px dos filtros
aos cards, o ritmo da galeria do MOLDA que ela aprovou) = os dois trilhos de chips (`FilterChips` = `fieldset.sz-tool-chips` com
a legend VISÍVEL e inline, "Estilo"/"Tipo": dois "Todos" precisam de nome) à esquerda; o contador
(só ao buscar; o ÚNICO `role="status"`) e a busca (`label.sz-tool-search-wrap` + lupa +
`input.sz-tool-search pr-11` + X) à direita. Copy encurtada: `importImage: 'Trazer foto'`,
`restoring: 'Trazendo…'` (os testes leem as constantes). O topo da raiz encolheu (`sm:pt-4`; o
`p-4 sm:p-6` e o `pb-0` do modo seleção ficam) e os vazios foram de `py-12` para `py-8`. Nada muda
na grade (164px), nas seções por jogo, no espaçador `mt-auto` (filho DIRETO do scroll root) nem na
barra sticky. Ganho: 232-288px → ~204px (1920) / ~256px (1366 com sidebar) até a 1ª fileira.

## Modelo de dados (`src/core/project.ts` + `projectConfig.ts` — NÃO em types.ts)

- **Não há "projeto"**: a galeria é a lista de ASSETS do perfil; cada asset é um registro
  independente no IndexedDB (`pinta:asset:<id>`, store `sistema-zero-pinta-<ns>`). **MAS (Fase 5)
  todo asset pode carregar um `projectRef?: PintaProjectRef`** (`{id, name, palette?}` — o vínculo
  com o PROJETO do Pensa): a galeria agrupa por `projectRef.name` (seções "🎮 <jogo>" + "Desenhos
  avulsos"; sem nenhum ref = grade plana, zero regressão) e o **VectorEditor** põe a paleta do
  jogo na FRENTE dos swatches fixos (dedupe; SÓ no vetor — o bitmap é indexado em 16 cores e não
  muda). `sanitizeProjectRef` é o portão ÚNICO (exportado: o `galleryStore.create` também o usa) —
  hex minúsculo, ≤8 cores, nome no teto; malformado descarta o REF, nunca o asset.
- **`sourceRef?: string` (25/10/2026)**: a origem de uma CÓPIA de desenho de exemplo
  (`example-pygame:<jogo>/<id do documento>`), gravada por `importDrawingsForStudio(json, ids,
  {origin})` no "Editar no Pinta" dos jogos da galeria do Estúdio. Com ela cada documento de
  exemplo tem UMA cópia na galeria da criança: outro mapa sobre o mesmo tileset, ou o próprio
  tileset depois do mapa, reaproveitam a cópia (mesmo tipo e mesmo tamanho de peça), e pintar uma
  peça re-deriva no Estúdio o tileset e todo mapa ligado. Mora no documento (e não num índice
  local) para viajar com o desenho pela nuvem. `sanitizeSourceRef` omite ausente/malformado
  (desenho comum byte-idêntico); `cloneWithNewIds` (Duplicar, restauro) TIRA a marca: a cópia de
  uma cópia é um desenho novo. Testes: `core/sourceRef.test.ts`, `export/studioImportDrawings.test.ts`.
  **Review do mesmo dia (25/10/2026):**
  - ⚠️ **Uma importação por vez por banco** (`serializeImport` em `export/studioLibrary.ts`): a
    importação lê a galeria, decide o reaproveitamento e só depois grava, e "Editar" no mapa e
    logo nas peças dele criava DUAS cópias do mesmo tileset (pintar uma não mudava o mapa). Fila
    FIFO por namespace nesta aba + a trava nomeada do navegador (`navigator.locks`,
    `pinta:studio-import:<ns>`) entre abas. Sem Web Locks, a escolha converge na próxima vez.
  - **`pickCopy`**: entre as cópias de um documento vale a mais recente COMPATÍVEL (uma
    incompatível mais nova não esconde uma compatível antiga); nas peças, vence antes a cópia que
    um mapa copiado já usa — com cópias repetidas, todo "Editar" seguinte cai na mesma.
  - A regra da marca é UMA, no core (`@sistemazero/core/studio/pinta-source-ref`):
    `PINTA_SOURCE_REF_PATTERN` (o Pinta saneia) e `PINTA_EXAMPLE_NAME_PATTERN` (o Estúdio
    reconhece os nomes de jogo/desenho). O padrão do Pinta já aceitava `_` (o review disse que
    não); o teste do core prova que todo nome aceito compõe uma marca válida.
  - O Estúdio não guarda mais cache das cópias (`exampleDrawingLink.ts`): cada tentativa pede
    de novo com a origem e o Pinta devolve a cópia que existe — ou faz outra, se ela foi apagada.
- **`PintaAssetKind` = ESTILO × PAPEL** (união discriminada plana de 7 kinds):
  `pixel-sprite` · `pixel-background` · `tileset` · `tilemap` (papel dos dois estilos — o
  `tilesetId` aponta para tileset pixel OU vetorial) · `vector-sprite` · `vector-background` ·
  `vector-tileset`. Helpers derivados: `assetStyle(kind)` ('pixel'|'vector'|null p/ tilemap),
  `assetRole(kind)`, `isTilesetKind` (`AnyTilesetAsset`), `isAnimatedSpriteKind`
  (`AnimatedSpriteAsset`), `paletteIdOf` (default p/ kinds sem paleta própria).
- **`PintaAnimation<TFrame>`** é genérica: pixel usa `PintaBitmap`, vetor usa
  `VectorFrame = VectorShape[]` (`PintaVectorAnimation`). `vector-sprite` tem
  `frameWidth/Height` (o quadro rasteriza 1:1 na folha — o documento É o tamanho do sprite;
  tamanhos em `VECTOR_SPRITE_SIZES` [32,64,128]); `vector-tileset` tem `tiles: VectorFrame[]` +
  `solid[]` (mesmo invariante do pixel: índice no array = índice no Studio).
- **MIGRAÇÃO lazy**: o kind antigo `vector` ("Desenho livre") vira `vector-background` DENTRO de
  `sanitizePintaAsset` (o único ponto de normalização — roda em load E import; o registro só é
  reescrito no próximo save). ⚠️ NUNCA renomear kind sem mapear o antigo no sanitize: o
  `default → null` descarta da galeria em silêncio (guarda: teste de round-trip por kind).
- **`PintaBitmap { width, height, data: Uint8Array }`** — ÍNDICES de paleta (1 byte/pixel),
  índice 0 = TRANSPARENTE. Paletas SEMPRE 16 cores (`core/palette.ts`): `arcade` (MakeCode,
  default) + `pastel` + `cinzas`. O vetor usa COR LIVRE (hex), sem paleta.
- Quotas, normalização e fábricas vivem em `projectConfig.ts`; `project.ts` mantém os tipos,
  helpers e o sanitizer e reexporta o contrato histórico. `PINTA_LIMITS` é compartilhado
  criação↔sanitize — subir um teto sobe em todos os pontos.
  `sanitizePintaAsset(raw)` NUNCA lança (descarta com null, padrão studio). Tile corrompido vira
  tile VAZIO (não some — preservaria os índices dos mapas); quadro vetorial vazio `[]` é VÁLIDO.
- Nome de asset: kebab via `normalizeAssetName` — ⚠️ manter em sincronia com o
  `normalizeAssetName` do studio (o nome atravessa a ponte e vira o nome nos blocos).

## Arquitetura

- **Fluxo de criação (`NewAssetDialog`)**: 4 passos — ESTILO (Pixel art | Vetor, lembra o último
  via `galleryStore.lastStyle`) → TIPO (mesmos papéis nos 2 estilos) → tamanho → nome. Mapa
  habilita com QUALQUER tileset (badge de estilo no seletor). **Tamanho PERSONALIZADO
  (08/2026)**: card "Personalizado" no passo de tamanho — cenários (16..512 pixel / 16..2048
  vetor, largura × altura), personagens (largura × altura 8..128) e mapa (1..128 colunas × linhas); PEÇAS
  ficam FORA (whitelist dura 16/32/48 do motor). Também no "Trazer uma foto" (só o alvo cenário).
  Helpers PUROS em `gallery/customSize.ts`: a `sizeKey` fica na sentinela `'custom'` e a chave
  REAL ("300x200"/"96"/"50x40") é derivada dos campos a cada render — `buildInput`, o
  `galleryStore` e as fábricas ficam INTOCADOS (elas já clampam). Formulário compartilhado
  `CustomSizeFields` (`inputMode="numeric"`, faixa/erro num `role=status`, padrão do nameError).
  ⚠️ O card Personalizado NÃO auto-avança (selecionar só revela o formulário; os presets
  continuam avançando ao toque) — não copiar o `setStep` dos presets para ele.
## Tamanho do desenho: deitado na criação e mutável no editor (13/08/2026)

Dois pedidos dela, no mesmo assunto: **"lá no Pinta só dá para criar quadrado"** e **"percebi no
meio do desenho que precisava de outro tamanho, e hoje tenho que apagar e criar outro"**.

- ⭐ **Personagem deixou de ser QUADRADO.** O MODELO sempre teve `frameWidth`/`frameHeight`
  separados (o sanitize já os validava um a um) — quem impunha o quadrado eram o assistente
  (`customSizeSpecFor` devolvia `fields: ['frame']`) e as duas fábricas. Agora são **largura ×
  altura**, e uma nave é 128x32 de verdade. Motivação: no Estúdio a caixa de colisão do sprite é o
  RETÂNGULO do quadro, então 96px de vazio transparente viravam área que encosta sem encostar.
  ⚠️ O preset quadrado ("32") semeia os DOIS campos — sem isso, escolher preset e depois
  "Personalizado" abria a altura vazia com o Avançar desligado.
- ⭐⭐ **O defeito que isso revelou, e que vale para qualquer mexida em tamanho:** a fábrica passou a
  declarar `frameWidth: 128, frameHeight: 32` e continuou criando `createBitmap(size, size)`. O
  `sanitizePintaAsset` **DESCARTA** um asset cujo bitmap não casa com o quadro — e o desenho some da
  galeria **sem uma linha de erro**. Dimensão declarada e bitmaps têm que andar juntos, sempre.
- ⭐ **Mudar o tamanho DENTRO do editor** (`core/assetResize.ts` + `components/editor/
  ResizeAssetDialog.tsx`): botão na barra de cima mostrando o tamanho de agora ("Tamanho: 128 x 32")
  → o MESMO `CustomSizeFields` do assistente → **um commit** (desfazível com Ctrl+Z).
  - `resizeAsset` é uma op PURA e ÚNICA justamente por causa do defeito acima: no personagem ela
    alcança TODAS as animações × TODOS os quadros × TODAS as camadas. Precedente do
    `removeExtraColor`, que já remapeia o asset inteiro num commit.
  - `resizeTargetOf` devolve tamanho + limites, ou **`null` para PEÇAS** — o tamanho do tile é
    whitelist dura do motor (16/32/48) e mexer nele quebraria os mapas que apontam para elas. O
    botão nem aparece.
  - Mapa muda em **células** (a copy troca sozinha); no VETOR basta o quadro (as formas guardam
    coordenadas próprias e o `<svg>` aninhado já clipa).
  - Âncora **centro**, uma regra só: "o desenho fica no meio do novo tamanho". Encolher CORTA, e
    a modal avisa antes (o desfazer cobre).
  - ⚠️ **No teste, esperar o selo "Salvo" NÃO prova nada** — ele já está na tela desde a criação. O
    autosave é debounced: quem diz a verdade é o disco, relido num `waitFor` até refletir a edição.
  - ⚠️ **Round-trip pelo sanitize com `structuredClone`, NUNCA JSON**: o JSON transforma
    `Uint8Array` em objeto e o sanitize recusaria por outro motivo — o teste passaria pela razão
    errada (aconteceu ao escrever a rede). O IndexedDB usa structured clone.
  - Testes: `core/assetResize.test.ts` (puros + o **anti-vácuo** que prova que esquecer um quadro
    realmente apaga o desenho) e `components/editor/resizeUi.test.tsx` (fluxo, aviso de corte,
    botão desligado, peças sem botão, mapa em células).

- **Motor pixel (`src/pixel/`)**: `ops.ts` operações PURAS; `tools.ts` máquina PURA de gesto;
  `selection.ts`; `render.ts` única camada canvas.
- **Editor vetorial (pasta `components/editor/vector/`, 08/2026)**: shapes = elementos SVG REAIS;
  edita o "documento de shapes ativo" via `activeShapesOf`/`withActiveShapes`
  (`core/assetEdit.ts` — espelho do par bitmap): cenário inteiro, quadro da animação
  (vector-sprite) ou tile (vector-tileset, `frameIndex` da sessão = índice do tile). O antigo
  componente único `VectorEditor.tsx` foi DECOMPOSTO: **`VectorEditorScope`** (provider por
  documento com estado + ações, consumido via `useVectorEditor()`), **`VectorToolbox`** (caixa),
  **`VectorStage`** (palco + gestos + diálogo de texto), **`VectorColorsPanel`** (Cores),
  **`VectorLayerPanel`** (Camadas), **`VectorRightColumn`** (coluna direita + disclosure
  estreito), `vectorTools.ts` (catálogo/helpers) — o `VectorPropertiesPanel` (Aparência) lê do
  contexto. ⚠️ O palco `<svg>` tem **width/height DEFINIDOS** (doc × zoom, como o
  canvas) — sem isso o wrapper shrink-to-fit colapsa a zero e "a área não aparece" (bug histórico;
  regressão testada). Zoom próprio (`VECTOR_ZOOM_LEVELS`, sessão com `zoomLevels` injetável) +
  botão Ajustar + ferramenta Mão 🖐️ (pan — touch tem touch-action:none; SEGURAR ESPAÇO vira a Mão
  em qualquer ferramenta). Onion skin vetorial via
  `previousShapesOf`. Alças de seleção dimensionadas em px de TELA (÷zoom). Teclado: Delete/setas
  na seleção (listener no window, ignora inputs). Todo gesto guarda `pointerId`; os listeners no
  document filtram movimento e término por esse id, então outro dedo não move nem encerra o gesto
  principal. Pincel usa `smoothStrokeToPathCapped` — o `d` criado SEMPRE cabe no `MAX_PATH_CHARS`
  do sanitize (senão o traço sumiria no reload); acima de 1500 pontos crus decima O(n)
  ANTES do RDP (O(n²) no pior caso — rabisco zigue-zague longo travava o soltar do
  pincel por segundos e estourava o timeout de 5s do teste no CI). Ver a seção
  "Editor de VETOR: paridade + recursos (08/2026)".
- **Animação compartilhada**: `animation/frames.ts` e `tiles/tilesetOps.ts` são GENÉRICOS sobre o
  estilo (`AnimatedSpriteAsset`/`AnyTilesetAsset`; clone vetorial regenera ids de shape);
  `SpriteSheetPanel` concentra animações+quadros e `PreviewPlayer`/`TileStrip` servem os 2 estilos
  (thumbs pixel = canvas, vetor = `VectorFrameSvg` SVG inline, memoizado).
  `useAnimationPlayer` é puro.
- **Compatibilidade com o Studio POR CONSTRUÇÃO** + testes-guarda que reimplementam as fórmulas do
  runtime: a GEOMETRIA da spritesheet é ÚNICA (`packAnimationsGeometry`/`SheetGeometry` — uma
  linha por animação, `columns = max(frames)`) e serve pixel (`packSpritesheet`) E vetor
  (`packVectorSpritesheet` em `export/vectorSheet.ts`); tileset empacota `cols = min(count, 8)`
  nos dois (`packTileset`/`packVectorTileset`); tilemap exporta a grade de texto
  (`"0 1 1 0;. . 2 ."`, `export/studioGrid.ts`, aceita `AnyTilesetAsset`).
- **Folhas vetoriais**: um documento SVG com `<svg>` ANINHADO por célula (clipa por padrão =
  paridade com bitmap), rasterizado UMA vez via Blob URL (`svgToPngDataUrl` em
  `vector/rasterize.ts`); tilemap vetorial usa `<symbol>/<use>` (`tiles/renderVectorTilemap.ts`).
  Upscale vetorial = re-render (sem perda). No `TilemapEditor`, a URL temporária é revogada em
  `load`, `error` E cleanup com guarda idempotente; troca rápida de tileset/unmount não pode deixar
  a Blob URL viva.
- **Ponte "Usar no Estúdio" é ASYNC** (`export/studioBridge.ts buildStudioPayload`): PNG achatado
  {id,name,dataUrl,width,height} **+ METADADOS (07/2026)**: sprites levam `sprite: {frameW,frameH,
  animations:{name,from,to,fps,loop}[]}` (de `packSpritesheet`/`packVectorSpritesheet` — helper puro
  `spriteMetaFromPack`) e tilesets levam `tileset: {tileSize,solid:number[]}` (`tilesetMetaFrom`:
  boolean[]→índices). Assim o Estúdio oferece o SELETOR de animação POR NOME (a criança não digita
  mais os índices) e o de tiles sólidos. O `PintaExportedAsset` ganhou `sprite?`/`tileset?` opcionais;
  o `EditorScreen` os repassa no `sendToStudio`; o host (community-kids) já encaminha o asset inteiro
  ao `savePersonalAsset` (sem mudança). O Estúdio é o DONO do formato (sanitiza no `#core`); asset sem
  metadado → fallback manual no bloco. Guarda de 800k chars (só do `dataUrl`) ANTES de enviar
  (sincronizada com `MAX_ASSET_DATA_URL_CHARS` do studio — comentário recíproco nos 2 lados). A trava
  `sending` arma ANTES da rasterização (anti duplo clique). ⚠️ Em happy-dom o raster devolve `null`
  (sem canvas) → o payload inteiro é `null`; os metadados são testados pelos helpers PUROS
  (`studioBridge.test.ts`), o resto é QA de browser.
- **Stores zustand POR INSTÂNCIA** (factories, nunca singleton): `galleryStore` (CRUD + `lastStyle`;
  import religa tilemap→tileset via idMap, tilesets entram PRIMEIRO no orçamento de bytes), `editorStore`
  (history por snapshots com orçamento em bytes — `assetBytes` conta o payload real dos shapes —
  + autosave debounced ~1s; `dirty`/`pending` explícitos; `flush` devolve sucesso/erro e drena
  edições feitas durante um save; `savedAsset` é a revisão confirmada; `persist` injetável), `sessionStore`
  (ferramenta/cor/zoom/`zoomLevels`/onion — a Mão 'pan' é da sessão, não do motor pixel).
- **Persistência (`src/state/persistence.ts`)**: `createPintaPersistence()` captura o store do
  namespace ao criar a `galleryStore`; a instância inteira (inclusive mutações ainda na fila)
  continua presa àquele perfil mesmo se o host trocar o namespace global. A fila FIFO é por
  handle de IndexedDB, nunca por id/namespace global. `persistAssets` usa um único `setMany`,
  portanto commits que alteram tileset+mapas dependentes ficam atômicos e não atravessam perfil.
  Desde o full review de 12/08/2026, toda mutação mede a galeria PROJETADA e recusa passar dos
  mesmos 32 MiB do restore. `GalleryBackupSizeCache` mantém a contribuição UTF-8 exata por
  `{id, updatedAt}` e força os ids tocados: a galeria inteira não é reserializada em cada autosave.
  **Orçamento incremental (19/08/2026):** o cache tem INVENTÁRIO (`seed(assets)` em
  `listAllAssets`; `syncIds(keys, loadMissing)` cobre outra aba/descida; `totalBytes`,
  `projectedBytes(changed)`, `commit`, `remove`, `warmUp` ocioso via `requestIdleCallback`) —
  `persistAssets` faz `keys()` + `syncIds` em vez de `getMany` da galeria inteira (500 desenhos ×
  50 autosaves: 25.000 chaves lidas → 0); `byteLength` continua (compat). Outra ABA do mesmo
  perfil (o Estúdio abre o Pinta em aba nova) que regrava um desenho: um `BroadcastChannel` por
  banco (`pinta:assets:<db>`) avisa os ids gravados/apagados e o inventário desta aba os
  ESQUECE (relidos na próxima gravação) — sem isso o orçamento usava os bytes velhos de um id
  atualizado lá. A medição recusada é invalidada (como antes). Sem `requestIdleCallback`
  (Safari/iPad) o `warmUp` cai em fatias por `setTimeout`. `PintaPersistence` ganhou o gancho
  OPCIONAL `subscribe?(listener)` (`PintaPersistenceEvent`: `sync-start` / `changed` /
  `sync-end`) — o `galleryStore` relê a cada `changed` (coalescido, sem piscar) e expõe
  `syncing` (a galeria mostra "Buscando na sua conta…", `COPY.gallery.syncing`; o
  `InitialAssetOpener` espera o `sync-end` antes de dizer que o desenho sumiu); a escuta é ligada
  por `attachPersistence()` (o `PintaApp` liga num efeito e desliga ao desmontar — StrictMode não
  deixa store zumbi inscrita) e um `sync-start` que chega durante a releitura do `sync-end` não é
  apagado (geração). **Desenho ABERTO:** `markPintaAssetOpen/Closed` (o `EditorScreen` marca) e
  `isPintaAssetOpen` (exportado): o host NÃO grava por baixo de um desenho aberto (a descida da
  nuvem sobrescreveria o disco enquanto o editor segura a versão antiga; o autosave seguinte
  subiria por cima da versão do outro aparelho); `subscribePintaAssetOpenState` avisa
  abrir/fechar (o host traz a versão da nuvem ao fechar um desenho pulado).
  O teste de "Trazer uma foto" substitui `import/decodeImage` na fronteira do módulo
  (`gallery/importPhotoLazy.test.tsx`); o decoder de produção não expõe hooks de teste e é
  coberto diretamente por `import/decodeImage.test.ts`. `memoryPersistence` e
  o bloco de aula não mudam.
  Galeria legada já acima do teto só aceita mutação que reduza o backup (excluir continua sempre
  disponível). O erro é
  `PintaStorageBudgetError`, traduzido pela galeria e pelo badge do editor; não trocar por uma
  checagem aproximada, pois o JSON real é a fonte única da invariante “se gera, restaura”.
- **Copy 100% PT** centralizada em `src/core/copy.ts` (sem travessão, sem jargão; nomes de cor
  amigáveis em `colorNames` p/ os swatches).
- **Seleção do PIXEL com ações + atalhos + zoom pela rolagem (08/2026)** — ver a seção
  dedicada mais abaixo.
- **Layout dos kinds de PIXEL no desktop (revisto 08/2026, pedido da usuária)**: coluna ESQUERDA
  só com o rail de FERRAMENTAS · palco no meio · coluna DIREITA (`w-68`) com **Prévia → Camadas →
  Cores** · faixa (Spritesheet/peças + zoom) em **LARGURA TOTAL** no rodapé.
  ⚠️ O arranjo anterior (cores na esquerda, faixa só sob palco+prévia) existia porque
  ferramentas+cores juntas não cabiam em 1366×768 quando a faixa era um rodapé de tudo. Com as
  cores na direita esse conflito sumiu: medido em 1366×768, o rail sozinho ocupa 391px e a página
  não rola. **A faixa segue com teto interno próprio** (`max-h-56` compacta / `max-h-96`
  expandida na lista do `SpriteSheetPanel`) e rola por dentro — o topo do palco nunca se move. O
  controle de expansão só aparece quando a lista compacta tem overflow real; enquanto expandida,
  permanece visível para permitir recolher a faixa.
  Efeito colateral aceito: no PERSONAGEM
  animado a coluna direita (prévia 254 + camadas + cores ≈ 700px) rola por dentro; no cenário
  cabe inteira (626px). ⚠️ Esse "rola por dentro" ficou FALSO entre o `overflow-hidden` do
  `Panel` e 04/09/2026: os painéis ENCOLHIAM em vez de a coluna rolar (a Prévia perdia a fileira
  de botões, medido 204 de 254 px: a fileira de botões de 44 px sumia) — ver "A coluna direita nunca corta um painel".
- **Responsivo (07/2026)**: `EditorScreen` usa `useMediaQuery('(min-width: 768px)')`
  (`editor/useMediaQuery.ts`, espelho do pensa) — em tela ESTREITA a coluna lateral do sprite
  (prévia + animações, `SpriteSidePanel`) vira FAIXA horizontal rolável abaixo do palco (a
  coluna fixa w-48 espremia o canvas no tablet). **Atalhos**: Ctrl/Cmd+Z desfaz,
  Ctrl/Cmd+Shift+Z e Ctrl/Cmd+Y refazem (listener de window no `EditorScreen`, ignora
  INPUT/TEXTAREA/contentEditable — mesmo guard do VectorEditor). **Onboarding**: galeria vazia
  mostra convite grande + CTA `gallery.emptyCta` (rótulo distinto do "Criar novo" do header, p/
  não colidir com o getByRole dos testes).
- **⭐ O Pinta é uma SEÇÃO da comunidade kids, não um app à parte (08/2026)**: fundo, superfície,
  borda e texto dos tokens `--color-pin-*` apontam para os primitivos `--sz-kids-*`
  (`@sistemazero/ui/theme-kids.css`) com FALLBACK literal — dentro do kids o fundo é o MESMO
  `--background` da página (azul-céu `#f0f8ff`; escuro = navy), então o app "assenta" nela sem
  emenda; fora do kids vale a reserva (o creme MakeCode de antes). O host TIROU o card que
  envolvia o app (`pinta-client.tsx`), e o cabeçalho da GALERIA é o cabeçalho de seção da
  comunidade (`text-3xl md:text-4xl` + subtítulo) — some sozinho ao abrir o editor.
  ⚠️ `color-mix` vai **`in oklab`, nunca `in oklch`**: oklch é polar e interpola o MATIZ —
  misturar o azul (252°) com o branco (`oklch(1 0 0)`, matiz 0) dá ROSA (pego no QA).
  ⚠️ O Tailwind v4 **PODA do `@theme`** os tokens que nenhuma utilitária usa: valor consumido só
  por CSS (ex.: `--pin-panel-head`) mora no bloco `[data-pinta-theme]`, não no `@theme`.
- **Galeria compacta (08/2026, ⚠️ a grade de 164px SAIU em 11/09/2026: hoje é a `.sz-tool-grid`; o resto da regra das ações vale)**: grade `auto-fill minmax(164px,1fr)` — ≈6 colunas num notebook de
  1366 e 9 em 1920, card sempre ~165px (número FIXO de colunas esticaria o card no monitor
  grande). ⚠️ **O piso de 164px é a REGRA DE TOQUE**: as três ações (renomear/duplicar/apagar)
  ficam NO card, e três alvos de 44px somam 132px + respiros. Um menu "⋮" com card de ~94px (10
  colunas) chegou a ser feito e foi REJEITADO pela dona — não reintroduzir sem ela pedir.
- **Painéis com cabeçalho (`components/ui/Panel.tsx`)**: faixa de título tonal (`.pin-panel-head`)
  + divisória, no lugar do `<span>` em negrito solto (nas colunas do desktop, desde 11/09/2026,
  o `PanelLook` troca o cartão pela seção sem moldura: ver §"A área da ferramenta das
  telas-modelo"). ⚠️ O `aria-label` fica na MESMA `<section>`
  (4 testes casam o seletor `section[aria-label=…]`) e o título é MOVIDO, nunca duplicado (Prévia
  e Spritesheet têm `getByText` que quebra com dois nós do mesmo texto). `disclosure` é controlado
  e põe o chevron em um botão separado (o título da paleta continua livre para abrir seu menu).
  Na coluna direita do vetor, Prévia/Camadas/Cores/Aparência são accordions independentes com uma
  régua de ENCAIXE por cima (ver "A coluna direita nunca corta um painel"); a Prévia recolhida
  vira uma MINIATURA VIVA no cabeçalho (`collapsedActions`) e o loop não pausa. Com `disclosure`,
  o TÍTULO inteiro é o botão de abrir/recolher (nome acessível = o título; o chevron ao lado
  mantém o "Mostrar/Recolher X", então nunca há dois botões com o mesmo nome), e RECOLHIDO o
  painel esconde as `actions` (a lixeira e o "+" da paleta agiam num corpo desmontado) e mostra o
  `ariaLabel` como título ("Cores", não "Arcade"). ⚠️ A `<section>` do `Panel` é `shrink-0` desde
  04/09/2026: o `min-h-0` explícito e o `overflow-hidden` zeram o mínimo automático do item flex,
  e sem isso o painel encolhia até quase sumir (8 px medidos) numa coluna apertada em vez de a
  coluna rolar.
- **CSS**: tokens `--color-pin-*` em `@theme` sob `[data-pinta-theme]` (claro default kids).
  Cor de chip por PAPEL (`pin-kind-*`, só emoji) + selinho de ESTILO (`pin-style-*`, carrega
  TEXTO branco — ⚠️ manter L ≤ ~0.55 nos DOIS temas). SEM `@import "tailwindcss"`, SEM `@source`,
  SEM regras globais. Prefixo `pin-` (NÃO `pt-`/`px-`).
- **a11y**: alvos ≥44px, Dialog com foco/Esc/trap, Toast aria-live, wizard com bolinhas de
  progresso + `role=status` no erro de nome. ⚠️ Live region tem que MONTAR VAZIA e receber o
  texto depois (região inserida no DOM já preenchida não é anunciada — receita do
  `tooManyTiles` do import e do help do tamanho personalizado). Desde o full review de 12/08/2026,
  `Dialog` prende `keydown` e `focusin` no `document` enquanto aberto: recupera foco que escapou,
  cicla Tab/Shift+Tab, trata Esc e remove os listeners ANTES de restaurar o acionador. Uma pilha
  global por card deixa só o modal do topo capturar foco/Escape; em modal aninhada o foco volta em
  duas etapas. `aria-modal` sozinho não implementa o trap. A regressão DOM cobre esse contrato;
  manter QA cross-browser para comportamento real de foco. ⚠️ **Tecla JÁ CONSUMIDA
  (`defaultPrevented`) é ignorada pelo trap (02/09/2026)**: o Esc do modo de captura de cor
  (listener em captura) reabre o Degradê no MESMO keydown; o React monta o Dialog no microtask
  entre um listener e o outro e o Escape chegava ao listener de documento do modal recém-nascido,
  que fechava a janela que acabou de abrir. Visto no navegador; sob `act` o happy-dom não
  reproduz, por isso o guard tem teste unitário próprio em `Dialog.test.tsx`.

## Seleção do pixel, atalhos e zoom pela rolagem (08/2026)

**Ações do pedaço selecionado (`PixelCanvas`)** — copiar/recortar/colar/duplicar/espelhar/
apagar. Motivação: fazer a asa do outro lado da nave sem redesenhar.
- Área de transferência = **`sessionStore.clipboard: PintaBitmap | null`** (ao lado do
  `stamp`). Vive na SESSÃO de propósito: sobrevive à troca de quadro → copiar no quadro 1 e
  colar no 2 é o caso de uso da animação.
- `pixel/selection.ts` ganhou dois puros: **`cropBitmap`** (recorte SEM furar a origem — o
  `extractSelection` reusa) e **`hasPaintedPixel`**.
- Colar cria um recorte FLUTUANTE em `origem + 2px` com `remaining` = o desenho atual
  (colar ACRESCENTA, não fura), liga a ferramenta `select` e só vira bitmap no carimbo.
  Duplicar = copiar + colar. Espelhar levanta o assentado (`extractSelection`) antes de
  girar. Apagar: flutuante → commita `remaining`; assentado → commita o buraco.
- **Regra da usuária: só o que foi PINTADO é selecionável.** Marquee cujo retângulo não
  tem nenhum pixel opaco NÃO vira seleção (`hasPaintedPixel` no `selectPointerUp`) — antes
  a barra abria em cima de fundo quadriculado vazio.
- **Clicar FORA do desenho desseleciona** (listener de `pointerdown` no document; o canvas
  e a própria barra não contam como "fora") — senão a barra ficava presa aberta.
- Barra flutuante (`role=toolbar`, absoluta sobre o palco, some sem seleção): Duplicar ·
  Espelhar ↔ · Espelhar ↕ · Apagar. É a via do TOUCH, onde não há teclado.
- Teclado (listener de window, ignora INPUT/TEXTAREA/contentEditable): Ctrl/Cmd+C · +X ·
  +V · +D · Delete/Backspace. Ctrl+C só consome a tecla quando há seleção.
- O `PixelCanvas` **carimba a seleção pendente no DESMONTE** (a limpeza do filho roda antes
  do `flush()` do EditorScreen) — antes um recorte levantado se perdia ao sair do editor.
- O espelho React da seleção é só `'none' | 'rect' | 'floating'` (`selKind`): o arrasto do
  recorte continua em refs, sem re-render por movimento.
- **Guia do espelho**: `PixelCanvas` pinta `paintMirrorGuides` DEPOIS da grade e ANTES da seleção.
  `mirrorX` mostra a linha vertical central, `mirrorY` a horizontal e os dois juntos mostram a
  cruz. São duas passadas tracejadas (branco + azul), só de tela: não entram no bitmap, undo,
  miniatura nem export. A posição é `largura/altura × zoom / 2`, inclusive em grades ímpares.

**Zoom pela rolagem (`useWheelZoom`, os 3 palcos)** — rolar aproxima/afasta nos degraus da
sessão; Ctrl+rolagem também (pinça do trackpad, sem zoom do navegador); **Shift+rolagem
continua rolando**. Gotchas travados:
1. O listener é `addEventListener('wheel', …, { passive: false })` À MÃO — o `onWheel` do
   React é PASSIVO na raiz e o `preventDefault()` seria ignorado (o palco rolaria).
2. O ponto sob o cursor fica ancorado por correção RELATIVA da rolagem, aplicada no layout
   E depois da pintura (o canvas do pixel/mapa só redimensiona no efeito que pinta).
3. O wrapper do canvas do pixel tem **tamanho explícito (doc × zoom)**, como o `<svg>` do
   vetor: sem isso a área rolável fica com a medida velha por um quadro e a âncora erra.
4. **Palcos com `min-w-0` + `[align-items:safe_center]`/`[justify-content:safe_center]`**
   (nos 3): sem `min-w-0` o mínimo automático do item flex é o do CONTEÚDO e o canvas
   aproximado esticava o editor em vez de rolar; com `items-center`/`m-auto` puros o que
   passa do topo/da esquerda fica INALCANÇÁVEL (rolagem não vai a negativo) — metade do
   desenho aproximado sumia. Ambos eram bugs PRÉ-EXISTENTES.
5. happy-dom DESCARTA `deltaMode`/`shiftKey` do init do `WheelEvent` — os testes montam o
   evento à mão com `Object.defineProperties`.

**Atalhos de ferramenta (`useToolShortcuts` + `toolShortcutMap`)** — letras dos programas de
desenho de gente grande (a criança leva o hábito). Combinação com Ctrl/Cmd/Alt é ignorada
(não atropela copiar/colar/desfazer) e campo de texto também. A letra entra SÓ no `title`
do `ToolButton` (`shortcut`); o `aria-label` segue sendo o rótulo puro (leitor de tela +
testes por `getByRole({name})`).

| | Pixel | Vetor | Mapa |
|---|---|---|---|
| P/E/G/R | Lápis · Borracha · Balde · Trocar cor | Caneta | Lápis · Borracha · Balde |
| M/V/A/H | Selecionar | Selecionar · Editar pontos · Mão | Selecionar · Mão |
| B/L/U/O | Linha · Retângulo · Círculo | Pincel · Linha · Retângulo · Círculo | Linha · Retângulo |
| I/T/Y/S | Conta-gotas | Conta-gotas · Texto · Polígono · Estrela | Conta-gotas |

⚠️ No vetor, `A` sozinho é "editar os pontos" e `Ctrl+A` continua "selecionar tudo". `P` é a
Caneta SÓ no vetor (o Lápis do pixel usa o mesmo `P` — os mapas de atalho são POR editor).
No MAPA, **Delete** aciona o "Apagar pedaço" que já existia (a ação vem por ref, montada
depois das saídas antecipadas do componente).

### Correções do full review (01/08) — o que a usuária viu no playground

- **⭐ "os botões piscam e a grade sobe e desce"**: a barra Copiar/Apagar pedaço do MAPA era
  filha EM FLUXO do palco — aparecer empurrava a grade para baixo, sumir puxava de volta, e
  clicar em células seguidas fazia o mapa balançar. Agora ela **flutua** (absolute num wrapper
  `relative`, fora do container rolável), igual à do pixel: `canvasTop` fica CONSTANTE ao
  selecionar/desselecionar. Regra: **nada que apareça/suma com a seleção pode estar no fluxo do
  palco.**
- **"consigo selecionar a grade de fundo"** no mapa: `hasFilledCell` (espelho do
  `hasPaintedPixel`) — marquee só de células vazias não vira seleção. Clicar fora do mapa
  também desseleciona (mesmo listener de `pointerdown` no document do pixel).
- **"clico com o lápis e não acontece nada"**: NÃO era o lápis — a peça selecionada estava EM
  BRANCO (tileset novo nasce com 1 peça vazia), então pintar não mostra nada. `isTileBlank`
  (`tiles/tilesetOps.ts`) + toast `COPY.tiles.blankTile` avisam no 1º traço; **não bloqueia**
  (a célula guarda o ÍNDICE, então desenhar a peça depois preenche o mapa sozinho).

⚠️ **Gotchas de QA em browser deste editor** (custaram tempo): (1) o mapa converte
ponteiro→célula pela LARGURA REAL do canvas — em happy-dom (rect 0) todo clique vira
`Infinity`, então o teste de UI FIXA o `getBoundingClientRect`; (2) disparar vários gestos no
MESMO turno de JS faz cada um partir do bitmap velho (o React ainda não re-renderizou) — só o
último sobrevive; use UM gesto com vários `pointermove`; (3) o toast/o repaint aparecem um
microtask/efeito DEPOIS do evento — ler no mesmo turno dá falso negativo.

## Galeria sem teto de quantidade + busca e filtros (18/08/2026)

Pedido dela: "sem teto, igual o Estúdio", com busca e filtros. **`PINTA_LIMITS.maxAssets`
morreu**: `create/duplicate/createFromTemplate/importAssets` e o `importPintaJson` não contam
mais desenhos (o `uniqueName` da galeria vai até `-999`; o `suggestName` idem). O que limita é o
orçamento portátil de 32 MiB do backup (`PintaStorageBudgetError`, recado próprio) e, na nuvem, os
tetos do members. `core/gallerySearch.ts` (puro): `matchesGalleryFilters(asset, {query, style,
role})` — busca por NOME/TIPO/JOGO com a normalização do nome (sem acento, minúsculas, espaços →
hífen; vários termos casam TODOS), filtro de ESTILO (pixel × vetor; o mapa aparece nos dois) e
de TIPO (personagem/cenário/peças/mapa por `assetRole`), combinados (E). `GalleryScreen`: campo
`type="search"` (Esc/X limpam), chips exclusivos (`FilterChips`, `aria-pressed`), contador
"N desenhos de M" (`role="status"`), vazio com "Limpar busca e filtros"; a filtragem acontece
ANTES do agrupamento por jogo do Pensa (seção some quando nada nela casa). Testes:
`core/gallerySearch.test.ts`, `components/gallery/gallerySearchUi.test.tsx` (inclui 80 desenhos
sem teto), `galleryStore.test.ts` (150 criações + sufixo além de 99).

**Galeria grande sem travar (19/08/2026):** `AssetCard` é `memo` com callbacks por id
(`onOpen(id)`/`onRename(id)`/…); miniaturas REDUZIDAS (`paintBitmapCapped`/`thumbTargetSize`,
`GALLERY_THUMB_MAX_PX = 192` — vale para os cards da galeria E para o seletor "Trazer um
desenho" do vetor, que usa o mesmo `AssetThumb`; o EDITOR e o que é inserido seguem 1:1 — o
WYSIWYG do seletor é de CONTEÚDO, não de resolução) pintadas só perto da área visível
(`useNearViewport`: um `IntersectionObserver` por RAIZ rolável — a galeria rola em
`data-pin-scroll-root`, não na janela; sem IO pinta já) e
`.pin-gallery-card { content-visibility: auto }` (todos os cards FICAM no DOM — nada de lib de
janela); filtragem memoizada (`core/gallerySearch.ts` `filterGalleryAssets` com `searchableText`
em `WeakMap`, `useDeferredValue` nos filtros); histórico com total corrente (`history.ts`);
`flattenCellAt` por célula no `TilemapEditor.paintCells`; `ImportImageDialog` é `lazy` (com
aviso "Abrindo a foto..." enquanto o pedaço carrega). Medição:
`core/perf.ts` (flag `localStorage['sz:perf']='1'`/`?szperf=1`; spans `pinta:gallery:load|rendered`,
`pinta:persist` (`budget`/`write`), `pinta:thumb:paint`, `pinta:backup:warmup`);
`components/gallery/galleryLoad.perf.test.tsx` e `state/persistence.test.ts` (contadores do mock
de IDB, `idbMockStats()`) registram tempo sem assertar.

## Importar como Personagem, área de transferência do APP e atalhos de AÇÃO (18/08/2026)

Três pedidos dela no mesmo dia. **Personagem só pixel art; colar entre estilos = pixel dentro do
vetor como figura; vetor no pixel só avisa** (decisões dela). Revisado no mesmo dia (teclado ABNT2,
Mac, extras do pedaço colado, Caneta, curadoria).

- **"Trazer uma foto" → Personagem** (`ImportImageDialog`, 1º cartão): `resizeContain`
  (`import/quantize.ts`) escala PROPORCIONAL e centraliza com sobra TRANSPARENTE — personagem
  nunca corta (o cover do cenário cortaria braço/orelha); imagem menor que o quadro é AMPLIADA
  (o `downscaleRGBA` amplia por nearest). Presets `SPRITE_FRAME_SIZES` + Personalizado
  (`customSizeSpecFor('pixel-sprite')`, largura × altura). Vira `createPixelSpriteAsset` com
  `animations[0].frames = [[bitmap]]` — ⚠️ bitmap e `frameWidth/Height` saem do MESMO
  `effectiveSizeKey`, senão o sanitize descarta e o desenho some da galeria. Estado do personagem é
  PRÓPRIO (`spriteSizeKey`/`spriteCustomValues`): a chave do cenário ("240x180") não é quadro. A
  prévia é AMPLIADA por inteiro (um 16×16 num canvas de 16 px não deixa avaliar a quantização).
- **`state/clipboardStore.ts`** (zustand por instância; `PintaAppContextValue.clipboard`): a área de
  transferência SAIU da sessão do editor (que morre ao voltar à galeria) e do `clipboardRef` do
  escopo vetorial. Item tipado: `{kind:'pixel', bitmap, colors}` (as CORES EFETIVAS da origem —
  `resolveAssetPalette`) ou `{kind:'shapes', shapes, width, height}` (tamanho do doc de origem).
  Espelho best-effort em `localStorage['pinta:clipboard:<perfil>']` (padrão do
  `sz:block-clipboard` do Estúdio: atravessa abas e sobrevive a fechar, mas irmãos no mesmo
  navegador ficam ISOLADOS) só até `CLIPBOARD_MIRROR_MAX_CHARS` (1 milhão de CARACTERES do JSON; bitmap via
  `encodeBitmap`, shapes via `sanitizeVectorShape` na leitura, com tetos de cores/formas); entre
  memória e espelho vence o MAIS RECENTE (`at`); quota cheia ao gravar → o espelho ANTIGO sai (uma
  aba nova não pode ler algo mais velho que o copiado). ⚠️ O `<PintaLesson>` usa `mirror: null`
  (só memória): o desenho da aula é isolado da galeria pessoal.
  - Pixel (`PixelCanvas`): colar de outro desenho REMAPEIA as cores — `remapBitmapColors`
    (`pixel/ops.ts`): mesmo hex → índice do destino; falta → cor EXTRA nova; sem espaço (64) → a
    mais parecida (mesma distância do quantize). ⚠️ **O remapeamento é NO CARIMBO, não ao colar
    (revisão 18/08/2026):** o pedaço flutua com as cores de ORIGEM (`Selection.floating.colors` =
    a paleta inteira do desenho de onde veio) e `resolveFloating(sel, paletaViva)` traduz para a
    paleta viva na hora de pintar o palco E na hora de commitar (`stampPending` →
    `commitBitmap(next, extraColorsToAdd)`), com cache por identidade. Remapear ao colar duplicava
    extras quando a paleta mudava no meio (colar 2× sem carimbar, Ctrl+D do pedaço colado, Ctrl+Z
    de uma cor enquanto flutua): `[A,B,A,B]` no disco → o `sanitizeExtraColors` deduplica ao
    recarregar e os índices deslocam (pixels transparentes). Um Ctrl+Z desfaz pedaço e cores
    juntos, e Ctrl+Z ANTES de carimbar não deixa nada. Ctrl+C de um pedaço colado ainda flutuando
    grava as cores de origem dele (não a paleta daqui). Delete num pedaço recém-colado (nunca
    carimbado) não commita (o "resto" É o desenho de agora: sem entrada vazia de desfazer). Bitmap
    maior que o quadro cola e avisa. **Ctrl+A** seleciona o retângulo envolvente do pintado da CAMADA ATIVA
    (`paintedBounds`, `pixel/selection.ts`); **Ctrl+Shift+A** solta (carimba). **Ctrl+D** duplica
    pelo `floatBitmap` local, SEM tocar na área de transferência (o herói copiado noutro desenho não
    some porque a criança duplicou um detalhe). Formas no clipboard → toast `clipboard.vectorIntoPixel`.
    Sem a ferramenta `select` na curadoria da aula, colar/duplicar/Ctrl+A não fazem nada.
  - Vetor (`VectorEditorScope`): shapes do MESMO tamanho de doc colam com **`offsetInsideDoc`**
    (`vectorTools.ts`, 03/09/2026), a MESMA régua do Duplicar. Por eixo, os candidatos em ordem:
    +12; −12; a FOLGA que sobra até a borda da frente; a folga até a borda de trás (12 é medida
    de cenário: num personagem de 32 px um corpo de 16 no meio não tem ±12 para lado nenhum, e
    numa peça de 16 px nem cabe); sem folga nenhuma, +12 (parcialmente fora, mas visível). E o
    primeiro par cujo destino NÃO coincide com a caixa de uma forma ou a união de um grupo que já
    existe (`occupiedBoundsOf`) vence: sem isso, num papel pequeno a régua oscilava entre dois
    lugares e a SEGUNDA cópia nascia exatamente em cima da original ("duplicar não fez nada"). A
    régua existe porque o +12 cego jogava uma forma perto da borda para FORA do papel (o
    `<svg>` aninhado clipa: "Ctrl+V nasce fora do papel", relato dela). ⚠️ A caixa é a do
    `shapeBounds` (sem rotação e sem o contorno): forma girada ainda pode nascer com uma pontinha
    fora. Testes: `vector/vectorTools.test.ts` (8 casos) + o do personagem pequeno em
    `vectorUi.test.tsx`; de outro
    tamanho, `fitPastedShapes` (`vectorTools.ts`) encolhe se não couber e centraliza, preservando
    grupos (≠ `shapesForInsert`, que achata num grupo só). Pixel no clipboard → FIGURA pelos
    helpers do `insertFromAsset` (`resolveInsertSource` + `imageShapeForInsert`); sem canvas/acima
    do teto → toast `clipboard.figureUnavailable`. Ctrl+Shift+A solta a seleção (como no pixel).
- **Atalhos de AÇÃO** — `core/shortcuts.ts` é o catálogo ÚNICO (`SHORTCUT_CATALOG`, `shortcut(id)`,
  `shortcutsFor(editor, allowTools)`) que alimenta os listeners NOVOS e a janela "Atalhos"
  (`ShortcutsDialog`, botão de teclado no topo + tecla `?`); os históricos (Ctrl+Z/Y/C/X/V/D/A,
  Delete, setas, Espaço) entram como `bound: false` só para a janela e seguem em listeners
  próprios. `useActionShortcuts(bindings)` (`components/editor/`) é o irmão do `useToolShortcuts`:
  cada componente liga os SEUS onde as ações já moram (escopo vetorial: Ctrl+G/Ctrl+Shift+G,
  Ctrl+]/[ e Ctrl+Shift+]/[, Ctrl+D, Shift+X, **Ctrl+Shift+L trancar a seleção (SEM seleção:
  destrancar tudo), Ctrl+Shift+H esconder a seleção (SEM seleção: mostrar tudo)** (idioma do
  Figma; o "tudo" é a mesma tecla — nada de Alt+Shift+letra: no Windows com dois teclados
  instalados, ABNT2 + americano, Alt+Shift TROCA O IDIOMA junto e a criança perde o ç), Ctrl+0
  ajustar, Ctrl+=/Ctrl+-, Ctrl+' grade, F3 fantasma (só `vector-sprite`), Shift+H/V, Esc;
  `ToolBar` do pixel: X, Shift+H/V/R, Ctrl+', **Alt+M / Alt+W espelhos** (W = o M de cabeça para
  baixo), F3, zoom; `SpriteSheetPanel`: `.`/`,`/Alt+N/Alt+C; `LayerPanel`: Shift+N;
  `PreviewPlayer`: Enter; `TilemapEditor`: zoom). Regras: ignora campo de texto, evento
  `defaultPrevented` e modal DO PINTA aberto (`[data-pinta-dialog]` do `Dialog` — não `role`, que
  um painel do host sempre montado também usa; os listeners históricos de Ctrl+A/C/V/X/D, o
  Ctrl+Z/Y do `EditorScreen`, o Delete/setas da seleção vetorial e a Caneta em captura respeitam
  o mesmo portão); Cmd = Ctrl. ⚠️ **Tecla segurada (`event.repeat`): o combo casado é SEMPRE
  prevenido** (senão segurar Ctrl+= vira zoom da PÁGINA a partir do 2º keydown, e o Ctrl+0 de
  volta também é tomado), mas a ação só roda de novo com `repeat: true` no binding (zoom e
  `.`/`,` varrendo quadros; Alt+N não cria quadros em rajada). ⚠️ **Mac:** Cmd+Shift+[ e
  Cmd+Shift+] trocam de aba no Chrome/Safari (não dá para prevenir): as entradas `toFront`/`toBack`
  têm `macCombo` (a ajuda mostra "Control+Shift+]", o Control FÍSICO — o listener já aceita
  `ctrlKey || metaKey`); `entryKeys(entry, mac)` é o que a janela usa.
  ⚠️ **Como a tecla casa (ABNT2 e Mac):** primeiro pelo `event.key` NORMALIZADO (`{`→`[`,
  `+`→`=`, `?`→`/`…) — no ABNT2 a tecla `[` fica na posição do `BracketRight` americano, então
  casar pelo `code` fazia Ctrl+`[` virar "para a frente" e Ctrl+Shift+`]` não fazer nada; o `code`
  físico só entra sem caractere útil (`Dead`/`Unidentified`/`Process`) ou com Alt segurando uma
  letra (no Mac, Option+N é `Dead`, Option+M `µ`, Option+C `ç`, Option+W `∑` → casam por
  `KeyN/KeyM/KeyC/KeyW`) — e SÓ nesses casos: `Delete`/`Insert` do teclado numérico com NumLock
  desligado têm `key` próprio e não viram `.`/`0` (o `CODE_BY_KEY` só tem posições da fileira
  principal); o `?` casa só pelo caractere (pela posição `Slash`, o `:` do ABNT2 abriria a
  ajuda). Ctrl+= também aceita Ctrl+Shift+= (o "Ctrl++"), e o `+`/`-` do numérico chegam como
  caractere e casam sozinhos.
  ⚠️ **`useToolShortcuts` passou a ignorar Shift** (antes Shift+H virava a Mão junto do espelhar).
  ⚠️ **Combos que NÃO existem aqui de propósito:** Ctrl+2/3 do Illustrator (troca de aba do Chrome,
  não dá para prevenir), Ctrl+N/T/W/Ctrl+Shift+N, e Ctrl+H/Ctrl+L (no Mac "Cmd no lugar de Ctrl"
  faria Cmd+H ESCONDER O NAVEGADOR e Cmd+L pular para a barra de endereço). O teste do catálogo
  trava isso (Shift+N sozinho É atalho vivo: nova camada). As letras de ferramenta (P/E/G…) NÃO
  mudaram (as aulas gravadas ensinam essas).
  ⚠️ **Caneta em CAPTURA:** o Enter/Esc da Caneta (`VectorStage`) é registrado com `capture: true`,
  porque é re-registrado a cada ponto e cairia DEPOIS dos atalhos de ação — o Enter que fechava a
  forma também dava play na prévia. Em captura ele roda antes de todos e o `preventDefault` avisa o
  resto.
  ⚠️ **Curadoria das aulas:** os atalhos respeitam `allowTools` (`when: isToolAllowed(...)` na
  `ToolBar`; `curationId` no catálogo tira da janela "?" o que a professora escondeu — grade,
  espelhos, giros e a seleção). `PIXEL_TOOL_SHORTCUTS` leva `id` por isso.
- ⚠️ **Gotcha de teste que custou uma hora**: em `waitFor`, esperar um elemento SUMIR (o "Voltar"
  ao sair do editor) leva ~8 s neste ambiente (happy-dom + polling); esperar o card seguinte
  APARECER resolve em ms. `clipboardUi.test.tsx` e `PintaApp.test.tsx` fazem assim.
- Testes: `quantize.test.ts` (`resizeContain`), `ImportImageDialog.test.tsx` (Personagem, Médio e
  deitado 16×8), `clipboardStore.test.ts`, `ops.test.ts` (`remapBitmapColors`), `selection.test.ts`
  (`paintedBounds`), `clipboardUi.test.tsx` (pixel→pixel com remap; extras junto do carimbo e um
  Ctrl+Z só; Ctrl+D sem tocar no clipboard; Ctrl+A vazio; vetor no pixel avisa; vetor 480×360→48×48
  cabe; pixel no vetor recusa sem canvas), `useActionShortcuts.test.ts` (parse/match, ABNT2, Mac,
  Ctrl++, catálogo sem combos reservados, curadoria), `shortcutsUi.test.tsx` (inclui a Caneta ×
  prévia). QA no navegador (18/08): importar Personagem 32×32 e 128×32; Ctrl+A/C/V entre desenhos
  com remap; pixel→vetor vira Figura; Ctrl+G/Ctrl+Shift+G; janela `?` por editor.

## Painel de cores do PIXEL (redesign 08/2026)

O `PaletteBar` virou painel COMPACTO: header = **nome da paleta ativa** (abre o DROPDOWN de troca)
+ **lixeira** (exclui a cor selecionada, com confirmação) + **"+" azul** (seletor livre); embaixo,
grade de swatches QUADRADOS, **5 por linha**, com **scroll interno** (`max-h-52` desde 11/09/2026,
com os 40px do mouse e os 44 do toque — as 16 células base cabem em 4 linhas sem scroll; a coluna
esquerda NÃO cresce; o desenho dos quadradinhos está em §"A área da ferramenta das telas-modelo"). Os 3 cartões de paleta em fluxo
MORRERAM. ⚠️ O painel tem **largura FIXA (`w-68`)** — pedido da usuária: sem ela a largura era
ditada pelo NOME da paleta ativa ("Arcade" × "Lápis e carvão") e a grade `1fr` esticava os vãos
junto, alternando o espaçamento a cada troca.

- **Dropdown de paletas em `position: fixed`** (rect do acionador): a coluna esquerda é um scroll
  container (`overflow-y-auto`) que deceparia um `absolute`, e o pacote evita portais — o fixed
  escapa do clip SEM sair da árvore DOM (tokens `pin-*` valem). Fecha em clique-fora/Esc (devolve
  o foco)/scroll fora do menu/resize/seleção; `role="menu"` + itens `menuitemradio`/`aria-checked`
  com preview de swatches + nome + Check; setas ↑↓ navegam. O layout `row` (tela estreita) usa o
  MESMO dropdown ancorado no ToolButton de paleta (o Dialog de troca morreu) + lixeira na linha.
- **Lixeira SÓ apaga cores EXTRAS** (adicionadas pelo "+", índice ≥16 — decisão da usuária): as 16
  base são fixas por contrato do bitmap indexado; cor base/borracha → toast gentil (botão fica
  `aria-disabled` + opacity, nunca `disabled` — o toast é o aviso). Excluir = **um commit só**
  (desfazível): `removeExtraColor` (`core/assetEdit.ts`, puro) remapeia TODOS os bitmaps do asset
  (sprite: animações × quadros; background; tileset: peças) via `removeColorIndex`
  (`pixel/ops.ts`, passe único: pixels da cor → transparente, índices maiores descem 1 — NUNCA
  compor dois `replaceColor`), tira a entrada de `extraColors` (**vazia → a CHAVE some**, convenção
  do sanitize) e clampa a seleção (`setColor`, nunca no 0). Mapas dependentes de tileset NÃO
  precisam de remap (guardam índice de PEÇA). A confirmação avisa que os pixels pintados viram
  transparente e mostra o quadradinho da cor.
- Testes: `paletteUi.test.tsx` (dropdown/lixeira/+/teto 48 — happy-dom monta o layout PANEL,
  innerWidth 1024 ≥ 768) + puros em `ops.test.ts`/`assetEdit.test.ts`. ⚠️ O round-trip
  `sanitizePintaAsset(result) ≡ result` trava a chave omitida.

**Prévia da animação (mesmo lote):** os botões Reproduzir/Editar viraram TOOLBUTTONS de ícone
(Play/SquarePen, tooltip = title) + um 3º de **Configurações** (Settings, `aria-haspopup="dialog"`)
que abre a **MODAL "Animação selecionada"** — o `AnimationDetails` virou o CONTEÚDO de um `Dialog`
dentro do `PreviewPlayer` (estado LOCAL `useState`, nada na sessão) e devolve só a pilha de
controles (sem `<section>`/título/`aria-label` próprios: quem rotula é o `aria-labelledby` do
Dialog — `aria-label` num `<div>` sem role reprova no biome). O `EditorScreen` NÃO monta mais o
`AnimationDetails` (nem na coluna direita nem no disclosure estreito) → a coluna do sprite ficou
só com a prévia. Testes: `animationPanelUi.test.tsx`.

## Caixa de ferramentas com DUAS cores (08/2026)

Layout de programa de desenho (pedido da usuária, com imagem-modelo): a caixa vertical é uma
COLUNA com três blocos — tamanhos do traço FIXOS no topo, ferramentas em **duas colunas** rolando
no meio (`flex-1 min-h-0 overflow-y-auto`) e as duas CORES FIXAS no pé. ⚠️ Os extremos fixos não
são enfeite: em 768px (com a faixa do Spritesheet comendo altura) a caixa mede ~670px e as cores
saíam da vista — que é justamente o que ela precisa mostrar sempre. (Desde 11/09/2026 o miolo
rola com a barra escondida e o degradê no pé, e as duas cores ficam lado a lado, sem uma atrás
da outra: ver §"A área da ferramenta das telas-modelo".)

- **Duas cores na sessão** (`sessionStore`): `color` (PRINCIPAL, botão esquerdo) +
  `colorSecondary` (botão direito, nasce TRANSPARENTE = apagar) + `activeSlot` ('primary' |
  'secondary'). Ações: `setColor`/`setColorSecondary`, `setActiveSlot`, **`applyColor(cor, slot?)`**
  (aplica no slot ATIVO — é o que a paleta chama) e `swapColors`.
- **A paleta pinta o quadrado SELECIONADO**: o `PaletteBar` usa `applyColor` e destaca o swatch
  pelo `slotColor` (a cor do slot ativo), não mais pelo `color`. A lixeira e o "+" também seguem o
  slot ativo; ao excluir uma extra, **as DUAS cores são clampadas** (a exclusão desloca índices).
- **Botão direito pinta com a secundária**: `PixelCanvas` lê `event.button === 2` no `pointerdown`
  (só ali o botão é confiável — o resto do traço herda pelo `settings` congelado no `ToolGesture`)
  e passa `settings(secondary)`. O conta-gotas com o direito guarda na secundária. O canvas tem
  `onContextMenu` com `preventDefault` (senão o menu do navegador abre por cima do desenho).
- Testes: `toolboxUi.test.tsx`.

## CAMADAS do pixel (08/2026)

Cenário e personagem animado têm **camadas** (peças NÃO — a pecinha é pequena demais para valer).

- **Modelo** (`core/project.ts`): `PintaPixelLayer {id,name,visible}` (só metadados) + os "cels" —
  `PintaPixelFrame = PintaBitmap[]`, UM cel por camada, alinhado por índice com `asset.layers`. No
  cenário são `asset.cels`; no sprite cada QUADRO é a pilha (`PintaAnimation<PintaPixelFrame>`).
  Índice 0 = FUNDO; a UI lista invertida (topo da lista = camada de cima). Teto
  `PINTA_LIMITS.maxPixelLayers = 4` (cada camada multiplica os bytes do snapshot de undo).
- ⭐ **O que tornou isso barato:** `PintaAnimation<TFrame>` já era genérica (o vetor usa
  `VectorFrame`) e só `emptyFrameFor`/`cloneFrameOf` (`animation/frames.ts`) conhecem o tipo
  concreto — todo o resto do motor de animação ficou intocado. Quadro novo nasce com um cel por
  camada, então o painel é o mesmo em qualquer quadro.
- **MIGRAÇÃO lazy** (`sanitizePintaAsset`, o único ponto): cenário antigo (`bitmap` solto) →
  `cels: [bitmap]`; sprite antigo (quadro = 1 bitmap) → `[bitmap]`; `layers` ausente → derivada do
  nº de cels com nomes automáticos. `alignCels` impõe o invariante (falta cel → camada vazia,
  sobra → corta). Travado por teste — sem isso um desenho antigo sumiria da galeria em silêncio.
- **Ops puras** (`pixel/layers.ts`, molde do `tiles/tilemapOps.ts`): `flattenCels` (a de cima
  vence; invisível fora; **1 visível devolve o próprio cel, sem cópia**), `flattenCelsRange`,
  `stackBitmaps`, `addPixelLayer` (topo + cel vazio em TODOS os quadros), `removePixelLayer`
  (nunca zero), `togglePixelLayerVisible`, `renamePixelLayer`, `movePixelLayer` (leva os cels
  junto). Todas devolvem o MESMO asset quando nada muda (é como a UI detecta o teto).
- **Camada ativa** vive na SESSÃO (`sessionStore.layerId`, null = a de cima) — interage com
  quadro/onion/seleção. `assetEdit` é o funil: `activeBitmapOf`/`withActiveBitmap` leem/gravam o
  cel da ativa (por isso `pixel/tools.ts`, `ops.ts` e `selection.ts` não mudaram de assinatura),
  mais `activeCelsOf`, `flattenActiveOf` e `withActiveCels` (espelhar/girar valem para o quadro
  INTEIRO — girar camadas separadamente as deixaria com dimensões diferentes e o sanitize as
  descartaria).
- **Regra das ferramentas**: "pego o que vejo, pinto onde estou" — conta-gotas e balde leem o
  COMPOSTO (`floodFill` ganhou o param `reference`: região no composto, tinta na camada ativa,
  senão vaza); lápis/borracha/recolor/limpar agem na camada ativa. Camada escondida avisa por
  toast no 1º traço (régua do `isTileBlank`).
- **Render** (`pixel/render.ts`): `paint(bitmap, colors, scale, {ghost, under, over, hideActive})`
  — under/over são os compostos pré-achatados das camadas abaixo/acima (o gesto blita 3 imagens
  por movimento em vez de recompor a pilha). ⚠️ `hideActive` existe porque esconder a camada EM
  EDIÇÃO não tirava nada da tela (bug pego só no QA de browser — happy-dom não pinta).
- **Achatamento obrigatório** em prévia, miniaturas (galeria/quadros), `packSpritesheet`, ZIP e
  ponte com o Estúdio. O `.pinta.json` PRESERVA as camadas (backup ≠ export). Guarda de teste:
  a célula da folha leva as camadas visíveis e deixa a escondida fora.
- Testes: `pixel/layers.test.ts` (puros), `layersUi.test.tsx` (painel), migração em
  `core/project.test.ts`, achatamento em `export/spritesheet.test.ts`.
- ⚠️ O painel do TILEMAP também se chama "Camadas" (`COPY.tiles.layers`) — ao consultar por
  `section[aria-label="Camadas"]` num teste/QA, confira qual editor está aberto.

## Cadeado de camada (pixel + vetor, 08/2026)

Pedido da dona: um cadeado no painel de Camadas dos DOIS editores que tranca a camada para ela
não sofrer alteração. Decisão de produto (dela): o cadeado bloqueia **CONTEÚDO + EXCLUSÃO**;
olho, renomear e reordenar continuam livres; para excluir, destranca antes. Tilemap fica FORA.

- **Convenção de serialização = a do `hidden`**: trancar EMITE `locked: true`; destrancar
  REMOVE a chave por destructuring; lixo/`false` no sanitize OMITE (round-trip estrito do
  `wire.test.ts` — payload antigo byte-idêntico). Vale para `PintaPixelLayer.locked?` e
  `VectorShapeBase.locked?`. ⚠️ **lock ≠ hidden**: a trancada CONTINUA na folha/export/prévia
  (`visibleShapes` e `flattenCels` só filtram `hidden`/`visible`) — travado por teste nos dois
  funis (`spritesheet.test.ts` + `model.test.ts`).
- **Pixel** (`pixel/layers.ts`: `togglePixelLayerLocked` + `isLayerLocked` [null = a de cima,
  régua da ativa] + `hasLockedLayer`): gate no `pointerdown` do `PixelCanvas` (ferramentas de
  ESCRITA bloqueiam com toast `lockedWarning`; conta-gotas e marcar/copiar da seleção seguem —
  leitura) + gates nos caminhos de escrita da seleção (mover o pedaço/colar/virar — bloquear na
  ENTRADA evita o palco mostrar um estado que o carimbo recusaria) + **backstop no
  `commitBitmap`** (estado VIVO; ⚠️ ANTES do `selfCommitRef` — commit bloqueado não pode marcar
  "fui eu que mudei"). `ToolBar`: espelhar/girar bloqueiam com QUALQUER camada trancada
  (`lockedTransform` — a transformação escreve TODOS os cels; meia transformação desalinharia) e
  "Limpar tudo" bloqueia na ativa trancada. `LayerPanel`: botão cadeado entre o olho e o corpo
  (entra no undo via `commit`, como o olho); lixeira na ativa trancada → toast `lockedDelete`
  sem dialog. **Permitidos de propósito**: visibilidade, renomear, reordenar, selecionar como
  ativa (para destrancar), quadros/animações, `resizeAsset` e `removeExtraColor` (operações de
  DOCUMENTO — excluir cels trancados do remapeamento corromperia o desenho).
- **Vetor** — guard central PURO **`vector/lock.ts`** (`lockedShapesViolation(current, next)`:
  trancada ausente em `next` → violação; MESMA referência → ok, o fast-path que libera
  reordenar e editar as livres; referência nova → deep-compare ignorando SÓ `locked`/`hidden`
  [destrancar/esconder permitidos] → diferente = violação; mudar `groupId` = violação). Imposto
  como **backstop no `commitShapes`** (toast `lockedShapeWarning` SÓ com `recordUndo=true` — o
  replace por-frame dos gestos rodaria 60×/s; o `commitGesture` final vira no-op). Gates de UX:
  `freeSelectedIds()` filtra as trancadas nas mutações (nudge/flip/align/estilo/remover/
  agrupar/desagrupar/pathfinder — seleção SÓ de trancadas → toast e sai; no remover as
  trancadas FICAM selecionadas para a criança ver que sobraram); `expandToGroups` NÃO adiciona
  membros trancados na EXPANSÃO (id explícito permanece — o painel seleciona trancada de
  propósito, para destrancar); clique/duplo-clique no palco ATRAVESSA a trancada (return SEM
  stopPropagation); marquee e Ctrl+A filtram; alças de resize/rotate com trancada na seleção →
  toast; gesto de mover translada só as LIVRES; `reshape` não expõe os nós da trancada;
  `cloneShapesWithNewIds` STRIPPA o `locked` (duplicar/colar nasce DESTRANCADO — cópia é
  material novo, e é o jeito de variar sem tocar no original). `VectorLayerPanel`: botão
  cadeado espelho do olho (o guard deixa passar porque só `locked` muda); trancar tira da
  seleção de AÇÃO; reordenar trancada segue funcionando (identidade preservada).
- Testes: `pixel/layers.test.ts`, `vector/lock.test.ts` (NOVO), sanitize em `model.test.ts` +
  `core/project.test.ts`, round-trip em `assets/wire.test.ts` (fixtures com camada e forma
  trancadas), lock≠hidden em `export/spritesheet.test.ts`, UI em `layersUi.test.tsx` +
  `vectorLayersUi.test.tsx`.

## Editor de VETOR: paridade + recursos (08/2026, inspiração Vectorpea)

Pedido original: o vetor com o MESMO layout do pixel (a criança não estranha ao trocar).
Em 10/10/2026, a usuária pediu retirar os botões de espessura do vetor e concentrar o ajuste em
Aparência. Palco SEM canto arredondado nos DOIS editores (o raio da
moldura "comia" o canto do desenho; os painéis `pin-panel` continuam arredondados).

- **Layout espelho do pixel**: caixa à ESQUERDA (ferramentas em DUAS colunas rolando e os slots
  PREENCHIMENTO/CONTORNO fixos no pé — espelho do
  principal/secundária, com botão de trocar; o slot clicado = `activeChannel`, quem recebe a
  próxima cor). Os dois slots têm símbolos diferentes: preenchimento é uma PLACA cheia; contorno é
  uma MOLDURA vazada. Os símbolos se sobrepõem visualmente, mas os BOTÕES não: cada canal preserva
  seu próprio alvo de toque e foco de 44 px, sem um botão cobrir metade do outro. Transparência usa
  o quadriculado no símbolo correspondente; gradiente ocupa a placa de preenchimento · palco no
  meio · coluna DIREITA `w-68` (Prévia → **Camadas** → **Cores** →
  Aparência) · faixa (Spritesheet/peças + zoom) em LARGURA TOTAL. A coluna dupla do
  vector-sprite MORREU (`PixelRightColumn` saiu do ramo vetor). Tela estreita: caixa horizontal +
  disclosure "Cores e camadas" (`VectorPanelsDisclosure`).
- **Espessura do contorno (10/10/2026)**: ajuste único na aba Aparência, de 0,5 a 10,
  com passo 0,5 e valor atual visível. A caixa vertical e a barra horizontal não têm botões de
  espessura. Novas formas usam `DEFAULT_STROKE_WIDTH = 1` (`vector/shapes.ts`); a escolha
  acompanha as próximas formas ao trocar de ferramenta. O controle edita também a seleção,
  com desfazer/refazer, e fica desabilitado sem contorno. Desenhos antigos preservam o traço
  original (o modelo continua aceitando até 64): somente a posição do range é limitada; o
  número visível e `aria-valuetext` informam a espessura real. `formatStrokeWidth` mantém a
  vírgula decimal. Testes de criação, edição, histórico e arquivos antigos em `vectorUi.test.tsx`.
- **Papel BRANCO fixo** no palco (sem xadrez — decisão de produto: cor absoluta nos 2 temas;
  forma branca sem contorno some — mitigado pelo contorno preto default e pela grade).
- **Grade de apoio + snap** (`vector/grid.ts`): botão Grade na caixa (mesmo `session.showGrid` do
  pixel; no VETOR nasce DESLIGADA via `sessionDefaultsFor`). Overlay = `<pattern>` + 1 `<rect>` SÓ
  no editor (o export NUNCA a leva), traço `1/zoom`; espaçamento 4/8/16 por tamanho do doc
  (≤64/≤256/acima). Ligada, encaixam: desenho de formas, Caneta, mover e redimensionar — o pincel
  e os nós do editar pontos ficam LIVRES. Ordem: snap PRIMEIRO, Shift depois. ⚠️ O gesto de mover
  virou delta TOTAL sobre a base (`baseShapes` no gesto) — sem deriva e com os offsets internos da
  seleção preservados.
- **Laço de seleção**: arrasto no fundo com a Selecionar (Shift acrescenta); pega toda forma
  VISÍVEL cuja bbox encosta (`boundsIntersect`); toque parado continua limpando. **Multi-resize**:
  a caixa da UNIÃO (`boundsUnion`) ganha as 8 alças; todas escalam em torno da mesma âncora
  (girar segue só individual — futuro). **Barra flutuante da seleção** sobre o palco (espelho da
  do pixel, via do touch; rótulos `sel*` DISTINTOS dos do painel p/ a11y/testes). **Alinhar**
  (`alignShapes`): 6 botões no painel; 2+ = entre si, 1 = na tela; grupos transladam INTEIROS.
- **CAMADAS do vetor** (`VectorLayerPanel`): uma linha por FORMA (topo primeiro) com olho,
  miniatura, nome (`COPY.vector.shapeNames`; texto = "Texto: <conteúdo>") e alça (arrasto = UMA
  entrada de undo via replace+`commitGesture`; ↑/↓ pelo teclado). A alça é FINA sobre um irmão
  (move só a forma) e move o GRUPO inteiro ao cruzar uma linha externa; ponteiro e teclado usam
  `dropShapesOrder`. A faixinha à esquerda avisa que a linha pertence a um grupo. Linha seleciona
  o GRUPO inteiro
  (aria-label "Selecionar: <nome>" — distinto do botão de ferramenta). **`hidden?: boolean`** no
  `VectorShapeBase` (sanitize OMITE quando falso; helper `visibleShapes`): escondida some do
  palco e de TODO export/prévia num funil único (`shapesToMarkup`+`gradientDefsMarkup` no string,
  `VectorFrameSvg` no React) — paridade com a camada escondida do pixel. Laço/Ctrl+A/conta-gotas
  pulam escondidas; esconder desseleciona.
- **Máscara geométrica NÃO destrutiva + âncora de giro livre (21/09/2026)**:
  `VectorShape.maskId?` liga o conteúdo a uma forma fechada do mesmo quadro, e
  `rotationPivot?: {x,y}` guarda o pivô absoluto. Ausentes, os dois preservam a semântica dos
  desenhos antigos. Retângulo, elipse, polígono e path inteiramente fechado podem ser fonte;
  texto, figura, linha, path aberto e máscara aninhada não podem. O sanitizer pós-IDs elimina
  referência órfã, inválida, própria ou cíclica sem descartar o quadro.
  - Fonte + conteúdos formam uma **unidade de seleção** (`expandToSelectionUnits` alterna o fecho
    de grupo e de máscara até estabilizar). Clicar, laçar, camada, olho, cadeado, ordem, copiar,
    colar e duplicar respeitam a unidade; clones remapeiam `maskId` para o novo id. Se qualquer
    membro estiver trancado, nenhuma transformação parcial acontece.
  - **Criar máscara** usa a forma selecionada mais à frente como fonte; **Editar máscara** troca
    temporariamente as alças para a fonte, desenha o guia ciano tracejado e deixa os conteúdos
    parados; Concluir/Esc sai do modo. **Soltar máscara** remove só a relação. Misturar e editar
    pontos substituem geometria, portanto exigem soltar a máscara primeiro.
  - O render resolve a cena uma vez: fonte sai da pintura normal e vira `clipPath`; conteúdo
    recebe `clip-path`. `SceneDefs`/`sceneDefsMarkup` alimentam palco, onion skin, miniaturas, SVG,
    PNG, GIF, spritesheet, ZIP e Studio com prefixos por cena/célula. Hit-test e conta-gotas também
    recusam a área fora do recorte. Uma fonte escondida continua disponível ao conteúdo visível.
  - A âncora ciana pode ser arrastada até a ponta ou para fora do objeto e movida por setas
    (`Shift` = 10). Trocar o pivô preserva a pose visível; mover, redimensionar e espelhar levam o
    pivô junto; **Centralizar âncora** remove o campo sem salto. Um gesto = um undo; cancelamento
    restaura a base; alvo bloqueado não aparece.
- **Caneta** (`pen`, atalho P, ícone PenLine — o PenTool é do editar pontos): clique a clique,
  fecha com clique perto do 1º ponto (raio 10/zoom), Enter ou duplo clique; Esc descarta; vira
  POLÍGONO comum (≤64 pontos; teto de formas checado no 1º clique). Prévia elástica tracejada.
- **Texto reeditável**: duplo clique (com a Selecionar) reabre o diálogo em "Mudar o texto";
  slider "Tamanho da letra" no painel com 1 texto selecionado. **Raio do retângulo**: slider
  "Cantos arredondados" (o modelo/export já tinham `rx`; `makeRect` ganhou o param `radius`).
- **Cores por CANAL** (`VectorColorsPanel`): UMA grade de swatches 5/linha aplicando no canal
  ativo. O conta-gotas usa `adoptStyle` (muda SÓ o estilo vigente, sem re-estilizar a seleção);
  o hit-test dele vive em **`vector/pickColor.ts`** (`hitShapeAt`: bbox do topo para baixo, com o
  ponto levado ao espaço LOCAL da forma girada; escondida não conta, trancada conta) e a
  ferramenta mostra o cursor de MIRA (`stageCursor({ pickerTool })`). O mesmo módulo responde
  "QUAL cor sai da forma" para o conta-gotas da janelinha do degradê (ver "Ajustes do VETOR").
  Tocar no VAZIO avisa (`pickColorMiss`) — era um clique mudo.
- ⭐⭐ **O conta-gotas pega o PIXEL da figura (15/09/2026)**: relato dela, "o conta-gotas do vetor
  não está funcionando", junto do pedido de capturar a cor de uma imagem. Eram a mesma coisa. A
  figura ENTRA no hit-test (`paintsSomething` devolve `true` para `image`) e nasce com
  `fill: 'none'`/`stroke: null` (`insertAsset.ts`), então `adoptStyle` copiava esse "nada" e
  **apagava a cor da criança em silêncio**. Agora ela é um caso próprio nos DOIS caminhos:
  - **`vector/imageSampler.ts`** (novo, browser) abre o `src` (PNG assado no desenho) por
    `dataUrlToBlob` + `createImageBitmap` — ⚠️ nunca `fetch('data:')`, a CSP do kids bloqueia — e
    lê 1 pixel num canvas 1×1 (`drawImage` de 1×1 para 1×1 com `imageSmoothingEnabled = false`).
    O mapeamento é a parte PURA, `imageUvAt` no `pickColor.ts`: regra de três direta porque o
    `<image>` sai com `preserveAspectRatio="none"` (a imagem preenche a caixa), com `shapeBounds`
    normalizando caixa invertida e `localPoint` desfazendo a rotação.
  - ⭐ **A leitura é SÍNCRONA, e isso é o que decide o desenho**: na captura da janelinha o
    `pointerdown` é `preventDefault`-ado para segurar o foco, e um `await` no meio quebraria a
    coreografia. Por isso o `VectorStage` PRÉ-CARREGA as figuras do quadro num efeito quando
    `tool === 'picker'` (a captura também liga o picker) e o toque só lê do cache.
  - ⭐⭐ **O `slack` do toque atravessa o mapeamento.** `imageUvAt` recebe a MESMA folga com que o
    `hitShapeAt` escolheu a figura e CLAMPA o resultado em [0,1]. Sem isso, o anel de `10/zoom` em
    que o hit-test acerta a figura caía "fora da imagem" e a criança que mirava a beirada do
    adesivo levava um recado de erro com a figura carregadíssima (achado do full review).
  - ⭐⭐ **O cache é orçado em PIXELS, com o quadro atual PROTEGIDO da evicção**
    (`MAX_CACHED_PIXELS`, `inUse`). Contar ENTRADAS (o teto de 8 da primeira versão) era um
    defeito medido: num cenário com 9 adesivos a própria pré-carga despejava o que tinha acabado
    de abrir, e a primeira figura ficava ilegível PARA SEMPRE (o efeito não roda de novo só porque
    ela tocou). Oito PNGs de 2048² também seriam 128 MB num tablet.
  - ⭐ **O resultado é DISCRIMINADO** (`ImageSample`: `color`/`transparent`/`outside`/`loading`/
    `failed`), porque os desfechos pedem recados diferentes — e no miss do cache o próprio toque
    DISPARA a abertura, senão o "toque de novo daqui a pouquinho" era mentira (nada estava
    abrindo). Figura que não abre é `failed` e leva um recado que NÃO promete retry.
  - **Pixel transparente vira "sem cor"** no canal ativo (decisão dela; o vazio da figura não
    atravessa para a forma de baixo) **e AVISA** (`pickColorFigureHole`): calado, o quadradinho
    virando "Sem cor" era indistinguível do defeito que o lote veio consertar. Na janelinha, onde
    "sem cor" não vale para uma ponta de degradê, o recado é o `pickColorFigureHoleTake`. Alfa
    parcial (≥128, o `ALPHA_THRESHOLD` compartilhado com o export) sai CHAPADO — e "exato" só vale
    com alfa 255: o canvas guarda a cor pré-multiplicada.
  - A cor da figura vai para o **canal ativo** (`adoptChannelColor`, irmão do `applyChannelColor`
    que não escreve na seleção): uma figura não tem estilo para copiar, tem UM pixel. A `opacity`
    dela NÃO é adotada de propósito (é do decalque, não da cor).
  - ⭐⭐ **O efeito de sincronização de estilo PULA a figura** (`VectorEditorScope`, o
    `useEffect([styleSource])`): ela não tem estilo nenhum para oferecer, e com o conta-gotas isso
    virou perda real — pegar a cor com a figura selecionada e depois arrastá-la um tiquinho
    (commit → objeto novo → efeito) zerava o contorno recém-pego, sem aviso.
  - **Leitor de tela**: o sucesso era MUDO (só mudava o rótulo de um botão que ninguém focava).
    Agora o `role="status"` do palco recebe `pickedColorAnnounce`, e o nome da cor vem do
    **`core/colorName.ts`** (`colorNameFor`: nome exato da paleta, senão "parecido com <a mais
    próxima>") — um hex cru é lido letra a letra, e a razão de ser desta feature é justamente
    pegar cores de FORA da paleta. ⚠️ Os `aria-label` dos quadradinhos seguem com o hex cru: é
    pré-existente e vale para todo swatch de cor livre, não só para a figura.
  - **Tocar no VAZIO do palco avisa** (`pickColorMiss`) nos DOIS modos — era um clique mudo.
  - ⚠️ **happy-dom TEM `createImageBitmap`, e ele LANÇA `TypeError` com um Blob** (medido); o
    `getContext('2d')` segue `null`, como a regra nº2 sempre disse. Logo a guarda de `typeof` não
    basta: quem segura é o try/catch do `decodeSource` mais a LÁPIDE. O cache é de MÓDULO (o
    `VectorStage` o limpa no desmonte, porque `ImageBitmap` não é reclamável), então os testes de
    UI o limpam no `beforeEach` — sem isso um caso herda a LÁPIDE do anterior, o `prime` nem
    decodifica e o teste fica vermelho sem motivo aparente (aconteceu em 3).
  - ⚠️ `decodeSource` grava em `pending` ANTES de rodar o corpo: uma IIFE async roda síncrona até
    o primeiro `await`, e o caminho sem `await` nenhum (data URL malformada) apagava de `pending`
    uma chave que só seria escrita depois — deixando a promessa resolvida presa ali.
  - Testes: `vector/imageSampler.test.ts` (17 casos, dublando as duas primitivas do navegador),
    `vector/pickColor.test.ts` (`imageUvAt`), `core/colorName.test.ts`, e 8 casos de UI no
    describe "pegar uma cor do desenho" do `vectorUi.test.tsx`. ⚠️ **A asserção que segura a
    feature inteira é a FORA DA DIAGONAL** (`u ≠ v`): a primeira rodada de testes caiu toda em
    `u === v` e uma implementação que trocasse os eixos passava em 13 de 13 (achado por análise
    de mutantes no full review). QA em navegador (playground :5199) com um PNG 2×2 de cores
    conhecidas e um quadrante transparente: os quadrantes saem exatos nos dois canais, a beirada
    (4 px fora, dentro da folga) pega a borda, o vazio vira "sem cor" com recado, a ponta do
    degradê recebe o pixel e a janela reabre com o foco no card, arrastar a figura depois de pegar
    NÃO zera o quadradinho, e girar 90° move a resposta para o canto certo.
  - Ficou por decidir com ela (não é defeito): varrer a figura com o conta-gotas enche as 6 vagas
    de cores recentes (`MAX_CUSTOM_COLORS`), porque cada toque chama `rememberColor`.
- **Fora de escopo (futuro)**: degradê multi-stop/ângulo livre,
  importar SVG, filtros/blend/máscara de alfa suave, campos numéricos X/Y/W/H, snap dos nós do editar pontos,
  negrito/itálico do texto. ⚠️ **Operações booleanas (pathfinder) SAIU desta lista** (14/08/2026):
  ver "Misturar formas" abaixo. ⚠️ **Fonte SAIU desta lista** (12/08/2026): há cinco famílias
  portáteis; ver abaixo. ⚠️ **Alças de bézier SAIU desta lista** (08/2026): a Fase 2 da
  edição de pontos as implementa. ⚠️ **Girar multi-seleção SAIU desta lista** (08/2026): ver
  "Girar a seleção inteira" abaixo.
- **Backlog irmão do girar em grupo (ninguém pediu ainda)**: `flipSelected` espelha cada forma no
  PRÓPRIO centro, não no da seleção (espelhar um rosto de dois olhos deveria TROCAR os olhos). Muda
  o resultado visual de desenhos que já existem, por isso ficou de fora. ⚠️ **A ordem-Z SAIU desta
  lista** (17/08/2026): ver "Ordem-Z do grupo" abaixo.
- Testes: `vectorUi.test.tsx` (caixa/canais/grade/snap/laço/multi-resize/alinhar/caneta/texto/
  raio/espaço), `vectorLayersUi.test.tsx` (painel Camadas), `vector/grid.test.ts`,
  `geometry.test.ts` (union/intersect/align), `model.test.ts`+`svg.test.ts` (hidden). ⚠️ Gotchas
  de teste: escopar consultas de shapes NO PALCO (`stage.querySelector(...)` — miniaturas do
  painel e ícones lucide também têm rect/text) e fixar o `getBoundingClientRect` do svg.

## Ordem-Z do grupo (`vector/order.ts`, 17/08/2026)

Pedido dela: mandar um GRUPO para a frente e para trás. ⚠️⚠️ **O que estava em jogo era pior que
"não anda junto": agrupar TIRAVA o acesso à ordem.** Clicar numa forma agrupada expande a seleção
(`expandToGroups`), então `single` ficava `null` e os quatro botões viviam `disabled` — a única
saída era arrastar as linhas do painel uma a uma, justo o trabalho que agrupar deveria poupar.

A régua agora é uma só, compartilhada pelos quatro botões e pelo painel Camadas:

| gesto | o que acontece |
|---|---|
| uma camada para a frente/trás | o bloco pula o **cluster** vizinho inteiro (cluster = o grupo, ou a forma solta) |
| bem para a frente/fundo | o bloco vai ao topo/fundo, na ordem relativa |
| vizinho **escondido** | não consome o passo (senão o botão parece morto) |
| arranjo inalterado | `null`, e quem chama NÃO commita |
| **alça sobre um IRMÃO de grupo** (arrasto ou seta) | reordena DENTRO do grupo (só a linha acionada) |
| alça cruzando para FORA | volta a mover o grupo inteiro |

⭐ **O grosso é dos botões, o fino é da alça** (18/08). A 1ª versão fazia o arrasto sobre um irmão
ser no-op, e o full review mostrou o preço: restacar as partes de um personagem agrupado só era
possível desagrupando, arrumando e reagrupando. Agora `dropShapesOrder` olha se a linha-alvo é irmã
de grupo — se é, o bloco encolhe para a forma acionada. Arrasto e setas usam essa mesma operação;
os quatro botões seguem grossos de propósito (movem a seleção, que já é o grupo inteiro).
⚠️ O destaque do arrasto continua acendendo o GRUPO todo, mesmo quando o movimento vai ser fino:
sinalizar a mais é o erro mais seguro, porque o caso surpreendente é o outro (cruzar para fora e
ver três linhas andarem).

- ⭐ **`moveShapesOrder` sempre expande os ids para o grupo; `dropShapesOrder`, só ao cruzar para
  fora** — sobre um irmão, ele preserva apenas os ids pedidos. Por isso o painel manda só o id da
  linha e mantém toda a regra dentro de `vector/`.
- ⚠️ A chave de cluster é `g:<groupId>` **ou** `s:<id>`, em espaços SEPARADOS: com o `groupId ?? id`
  cru do `alignShapes`, um `groupId` igual ao `id` de outra forma grudaria as duas. `newId` não
  colide na prática, mas um `.pinta.json` importado escreve o que quiser nesses campos (medido: sem
  o prefixo, mover `y` levava junto a forma de id `abc`). ⚠️ O `alignShapes` segue com a chave crua.
- ⚠️ **`null` no no-op é obrigação**: `commitShapes` só desiste quando o asset sai IDÊNTICO, então
  um array novo de conteúdo igual criaria uma entrada de desfazer que não desfaz nada.
- ⚠️ **Mover TORNA o bloco contíguo**: agrupar nunca reordenou (é só etiqueta), então uma forma de
  fora pode estar empilhada no meio do grupo — e ela sai do meio no primeiro movimento. É a
  tradução de "o grupo é uma peça só", e vale dizer isso antes de alguém achar que é bug.
- ⚠️⚠️ **Agrupar continua SEM reordenar.** Compactar no `groupSelected` mudaria o desenho no
  instante em que ela agrupa, sem ninguém ter pedido ordem — é o risco que segurou este item no
  backlog por meses.
- **Toque não ganhou os quatro botões**: a barra flutuante já chega a 7 alvos em 375px (mesmo
  motivo do "misturar formas" ter levado só um). No celular a ordem se faz pelo painel Camadas,
  dentro do disclosure "Cores e camadas" — verificado em 375px, alças de 44px e sem rolagem lateral.
- Testes: `vector/order.test.ts` (puro, com os anti-vácuos do grupo que se parte e do vizinho-grupo
  pela metade), `vectorLayersUi.test.tsx` (seta e arrasto levando o grupo com UM undo) e
  `vectorUi.test.tsx` (os quatro botões VIVOS com grupo selecionado). ⚠️ Antes deste lote os quatro
  não tinham teste nenhum.
- ⚠️ Gotcha de QA em navegador: dirigir o arrasto do painel por `PointerEvent` sintético estoura
  `setPointerCapture` ("No active pointer with the given id") e o arrasto nem começa. Não é bug do
  produto — é o ponteiro sintético; neutralize `Element.prototype.setPointerCapture` durante a
  medição, ou dirija pelo CDP de verdade.

## Girar a seleção inteira, cursor da Mão e texto de várias linhas (08/2026)

Lote de CINCO pedidos da dona: girar um objeto AGRUPADO, o cursor mudar ao arrastar a tela, abrir
o caminho NO ponto escolhido, alinhar o texto e trazer um desenho da galeria para dentro do
desenho aberto.

### Girar em grupo (`rotateShapesAround`, `geometry.ts`)

⭐ **É EXATO, inclusive com membros já girados.** O render desenha cada forma como
`rotate(r, centro-da-caixa-SEM-rotação)` (`shapeCommonAttrs`), e transladar a geometria translada
essa mesma caixa junto. Logo `R(r+δ, c^δ) ∘ T` e `R(δ, pivô) ∘ R(r, c)` são o mesmo movimento
rígido: as duas têm parte rotacional `r+δ` e concordam no ponto `c`. Nada de aproximação.

- ⚠️ **O early-out `dx === 0 && dy === 0` é LOAD-BEARING**, não otimização: `translateShape(s,0,0)`
  devolveria um objeto NOVO (re-serializando o `d` de um traço a cada quadro), quebrando a
  memoização por identidade do `VectorFrameSvg` — e é ele que faz o giro de UMA forma continuar
  byte a byte o de antes (com uma forma só, o pivô É o centro dela).
- O gesto guarda `baseShapes` (não mais `baseRotation`) e aplica o delta TOTAL sobre a base, o
  mesmo idioma de mover e redimensionar.
- ⚠️ **A caixa da união fica ALINHADA AOS EIXOS durante o giro**, sem o `<g rotate>` que a seleção
  única usa: os membros podem ter rotações diferentes, e mesmo com uma só, a união de caixas não
  giradas girada como bloco rígido NÃO é a caixa da união girada — a moldura sairia de cima do
  desenho. Ela é recalculada a cada quadro, então "respira". Não "consertar" com o wrapper.
- A alça de girar leva `data-rotate` nos DOIS blocos (os testes contam `data-node`/`data-handle`,
  e `vectorUi.test.tsx` exige exatamente 8 `rect[width="14"]` no palco).

### Cursor da Mão (`components/editor/stageCursor.ts`)

Módulo puro compartilhado pelo vetor e pelo MAPA (o pixel não tem ferramenta Mão). `grabbing`
vence; senão `grab` se a Mão está ativa ou o espaço está segurado. O gesto vive num `useRef` de
propósito, então há um `useState` `panning` ligado só nas BORDAS do arrasto: dois renders por
gesto, zero durante o movimento. ⚠️ O efeito de troca de quadro/tile zera o `gestureRef` SEM
passar pelo `endGesture` — tem que soltar o `panning` lá também, senão o cursor trava fechado.
O vetor também passa `pickerTool` (o Conta-gotas e o modo de captura da janelinha de cor):
`crosshair`, ABAIXO da mão na prioridade (segurar espaço no meio da captura ainda arrasta a tela).

### Texto de VÁRIAS linhas + alinhamento

- `\n` dentro do próprio `text` (nada de campo novo: o `shapeBytes` já conta `text.length * 2` e
  string é imutável, então o clone RASO de `animation/frames.ts` não morde como mordia no
  `points`). `normalizeTextContent` é a regra ÚNICA (CRLF→LF, `MAX_TEXT_CHARS` 400,
  `MAX_TEXT_LINES` 12) e é idempotente.
- ⭐ **`align?: 'center' | 'right'` — `'left'` é INEXPRIMÍVEL**, não só "chave omitida": o tipo
  impede escrever o padrão, então todo texto que já existe atravessa o sanitize byte a byte. Leia
  sempre por `textAlignOf`.
- ⭐ **`textLines()` (svg.ts) é a fonte ÚNICA dos números**: o funil string emite `<tspan>` e o
  React emite `<tspan>` de verdade, com o mesmo `x`/`dy`. Verificado em navegador: o markup do
  palco e o da miniatura das Camadas saem idênticos.
- **Uma linha continua saindo como conteúdo CRU** (sem `tspan`, sem `text-anchor`): o markup de
  todo desenho antigo fica igual ao de antes, e nenhum `getByText` de teste passa a casar duas vezes.
- `x`/`y` são a ÂNCORA e o que ela significa depende do `align` — por isso o `shapeBounds` desloca
  a caixa e o `flipShape` repõe o deslocamento da âncora (sem isso um texto centralizado saltava).
  ⚠️ **A caixa é ESTIMADA** (0.6em por caractere, sem medir no DOM: happy-dom não faz layout e o
  export não tem DOM). O `setTextAlign` preserva a caixa ESTIMADA, então trocar o alinhamento move
  o texto real por alguns pixels (medido: ~9px num texto de 97px). É reversível e não acumula
  (esquerda→meio→direita→esquerda devolve o `x` exato).
- O diálogo virou `<textarea>`: Enter QUEBRA A LINHA (um textarea dentro de form não dispara o
  submit implícito, então basta não amarrar nada ao Enter cru) e **Ctrl/Cmd+Enter salva**, junto
  com o botão. `isTextEntryTarget` já casa `textarea`, então os atalhos de window continuam mudos.
- Os 3 botões vivem num `Panel` da Aparência, visíveis com a ferramenta Texto OU com um texto
  selecionado. Rótulos `textAlign*` DISTINTOS dos `align*` da faixa da seleção (que alinham
  FORMAS), e ícones `AlignLeft/Center/Right` (os `Align*Horizontal/Vertical` são das formas).

### Cinco fontes vetoriais PORTÁTEIS (12/08/2026)

`Baloo 2`, `Nunito`, `Press Start 2P`, `Bungee` e `Fredoka One` são opções da ferramenta Texto e do
texto selecionado.

> ⭐⭐ **DUAS delas nunca funcionaram, e a causa era um par de aspas (13/08/2026).** O
> `shapeGeometryAttrs` emitia `font-family="Press Start 2P"` CRU. Sem aspas o nome vira uma
> sequência de identificadores CSS, e identificador **não pode começar com dígito**: o token `2P`
> (e o `2` de `Baloo 2`) invalida a declaração INTEIRA, e o navegador a descarta em silêncio.
> Nunito, Bungee e Fredoka escondiam o defeito por serem uma palavra só.
> Medido em Chrome com `getComputedTextLength()` num `<text>` real, "Herói 123" a 30px:
> Press Start 2P sem aspas **134,7** (idêntico a NENHUMA fonte) contra **270,0** com aspas; Baloo 2
> **134,7** contra **117,6**. Fonte única do valor: **`fontFamilyCss`** (`vector/model.ts`), que
> sempre cita — o `@font-face` de `vector/fonts.ts` já citava; quem faltava era o USO.
> ⚠️ Os testes de `svg.test.ts` chegaram a assertar a saída QUEBRADA palavra por palavra
> (`font-family="Press Start 2P"`); hoje há um caso que percorre as CINCO famílias e exige as
> aspas, com anti-vácuo.

> ⭐ **`fredoka` = Fredoka ONE, não a variável (13/08/2026).** A CHAVE continua `fredoka` (ela
> viaja nos desenhos salvos), mas a face é a display redonda e gordinha. A variável nova é mais
> fina e o peso 600 dela NÃO reproduz o traço — medido em Chrome: largura média por caractere
> 0,524 (One) contra 0,502 (variável), e a variável até ESTREITA ao engordar. O `widthFactor` foi
> de 0,57 para **0,60** (razão medida 1,044).
> ⚠️ **Consequência aceita:** desenho que já usava Fredoka re-renderiza na One — mais gordo e ~4%
> mais largo —, e como o `widthFactor` mudou, a caixa ESTIMADA de texto centralizado/à direita
> desloca alguns pixels.
> ⚠️ **Licença:** o Google DELISTOU `ofl/fredokaone/` (o OFL.txt de lá responde 404) ao absorver a
> família, então o gerador mantém `slug: 'fredoka'` — e isso é correto, não um contorno: a primeira
> linha do OFL vendorizado diz `Copyright 2016 The Fredoka Project Authors
> (https://github.com/hafontia/Fredoka-One)`. É o mesmo projeto e a mesma licença. O modelo guarda a chave estável `fontFamily`; chave ausente ou inválida lê como
`Nunito`, mas o sanitizer omite o default em documentos antigos para preservar o round-trip.

- O catálogo leve fica em `vector/model.ts`; os WOFF2 Latin ficam em módulos separados em
  `vector/fontData/` e entram por import dinâmico só quando usados. `bun run gen:vector-fonts`
  regenera dados e licenças OFL em `licenses/fonts/`.
- `vector/fonts.ts` é a fonte única do `@font-face`; o editor registra a família usada no
  `document`, enquanto `vector/portableSvg.ts` incorpora como `data:font/woff2;base64` apenas as
  famílias dos textos visíveis.
- Todo funil final usa o SVG portátil: SVG avulso, PNG, spritesheet, tira, tileset, tilemap, ZIP,
  miniatura da biblioteca do Studio e os botões do `ExportDialog`. Funções puras `*Svg` continuam
  úteis para markup/testes internos, mas não podem alimentar download ou rasterização diretamente.
- Bounds/hit testing seguem determinísticos e sem DOM: `shapeBounds` usa o `widthFactor` da
  família. É aproximação deliberada; alterar as métricas exige regressões de geometria.

### Trazer um desenho da galeria para dentro do vetor (08/2026)

Decisão da dona: desenho de VETOR entra como as formas de verdade (agrupadas, ainda editáveis
ponto a ponto) e desenho de PIXEL ART entra como uma FIGURA. `vector/insertAsset.ts` faz a
triagem; `core/assetThumb.ts` (extraído do `AssetCard`) diz qual é a "cara" de cada asset.

- ⭐ **Entra exatamente o que a MINIATURA da galeria mostra**, e o seletor reusa o próprio
  `AssetThumb` do card. O seletor é WYSIWYG por construção, não por coincidência. Shapes ocultos
  são filtrados ANTES de contagem, bounds, escala e clone; documento todo oculto é vazio.
- ⭐ **Os dois caminhos ASSAM o conteúdo na hora.** Nada guarda referência viva ao asset de
  origem: não existe ciclo A→B→A, apagar o original não fura o desenho, e o rasterizador do export
  consegue ler (uma URL externa não passaria pelo modo estático do SVG-em-`<img>`).
- **Variante `image`** no modelo: `{x, y, w, h, src, pixelated?}`. `src` é SEMPRE
  `data:image/png;base64,` (o `startsWith` É a história de segurança: barra http(s), `svg+xml` e
  `javascript:`), com teto `MAX_IMAGE_SRC_CHARS` (300k) no molde do `MAX_PATH_CHARS`. Quem insere
  recusa ANTES do teto, senão a figura sumiria sozinha no próximo load.
- ⚠️ **`sanitizeVectorShape` é o ÚNICO switch de shape que o TypeScript NÃO obriga a cobrir**
  (tem `default: return null`). Variante nova esquecida lá some do desenho em silêncio no próximo
  load. Os outros cinco (`shapeBounds`, `translateShape`, `scaleShape`, o `flip()` interno e
  `shapeGeometryAttrs`) o compilador enumera sozinho — rode o typecheck e siga a lista.
- ⚠️ **`shapeBytes` conta o `src`**: sem isso a figura pesaria 128 bytes no orçamento de 16 MB do
  undo e a sessão comeria RAM em silêncio. Travado por teste no `editorStore.test.ts`.
- `preserveAspectRatio="none"` para a figura PREENCHER a caixa — assim as 8 alças dizem a verdade
  (o padrão `xMidYMid meet` deixaria tarja e a alça mentiria). `image-rendering: pixelated` sempre,
  porque toda figura vem de pixel art. Só `href` (SVG2), nunca `xlink:href` duplicado: repetir um
  data URL dobraria o arquivo.
- **O MAPA fica fora do seletor**: a miniatura dele é um MINIMAPA (um pixel por célula), então
  "entra o que a miniatura mostra" daria uma grade de cores sem sentido; desenhar o mapa de verdade
  passaria do teto do `src`; e um mapa é uma cena, não um adesivo. O desenho ABERTO também sai da
  lista (num cenário, inserir a si mesmo dobraria as formas a cada toque).
- A busca usa `isInsertableAsset` (metadados), não `thumbnailBitmap`/`flattenCels`; a lista é
  derivada uma vez por `useMemo`, e o `AssetThumb` compartilha cache por identidade do asset. O
  comando retorna booleano e o modal fecha SOMENTE depois de um commit bem-sucedido.
- A inserção de vetor recebe **um `groupId` único** (anda como uma peça). ⚠️ Os grupos internos do
  original são ACHATADOS nele; desagrupar solta tudo.
- ⭐ **O risco que precisava de navegador foi MEDIDO e passou**: o `<image href="data:…">`
  sobrevive ao `svgToPngDataUrl` (SVG por Blob URL num `<img>`, modo estático), **não contamina o
  canvas** (`toDataURL` não lança) e os pixels chegam ao PNG (1879 pixels opacos dentro da caixa,
  Chrome). Se um dia falhar em outro navegador, o `catch` do `rasterize.ts` degrada para `null` —
  o export sai sem a figura, em SILÊNCIO. Vale re-medir em Safari/iPadOS antes de confiar lá.
- ⚠️ Efeito de segunda ordem a vigiar: `studioLibrary` manda a miniatura vetorial como SVG cru
  abaixo de `SVG_THUMB_MAX_CHARS` (100k) e só acima disso rasteriza. Uma figura inserida empurra
  quase qualquer documento para além dos 100k, então essas miniaturas passam a depender do canvas.
- Testes: `vector/insertAsset.test.ts` (puros: triagem dos 7 kinds, grupo único, centralização,
  proporção, busca sem acento), `model.test.ts` (aceita/recusa `src`, round-trip do `pixelated`),
  `svg.test.ts` (markup), `editorStore.test.ts` (orçamento) e 4 casos de UI no `vectorUi.test.tsx`.
  ⚠️ **No teste, semear a galeria com `importAssets`, nunca `absorb`**: só o primeiro PERSISTE, e o
  `PintaApp` monta uma galeria própria que relê do disco. E o caminho do PIXEL não fecha em
  happy-dom (sem canvas) — o que se afere lá é a RECUSA educada.

## Editar os PONTOS e as CURVAS (08/2026)

A ferramenta "Editar os pontos" (`reshape`, atalho `A`) só arrastava UM nó de UMA forma. Agora ela
escolhe vários, acrescenta, apaga, fecha/abre o caminho (Fase 1) e mexe na curvatura: alças de
bézier, curva↔reta, ponto suave/canto e "suavizar o traço" (Fase 2).

**20/09/2026 — formas prontas:** retângulos e círculos agora mostram pontos na mesma ferramenta.
O retângulo simples oferece quatro cantos, o arredondado oferece oito pontos com curvas, e a
elipse oferece quatro pontos com alças. Entrar no modo não altera a forma guardada; a primeira
edição dos pontos a transforma em traço livre com o mesmo id, estilo e rotação. Desfazer recupera
a forma original. Estrelas já eram polígonos e continuam editáveis. Texto, figura e traços com
vários subcaminhos continuam sem edição por pontos.

### ⭐⭐ A decisão que evitou uma migração: nada é guardado por ponto

O modelo não tem onde pôr metadado por ponto — `path` é uma **string `d`** e `polygon` é um
`Vec2[]` cru. **`vector/pathNodes.ts`** é a visão canônica (`PathNode {p, in?, out?}` +
`EditablePath {nodes, closed}`) e vive só em MEMÓRIA, entre `toEditablePath` e `fromEditablePath`.
Guardar um campo por ponto custaria três coisas, todas silenciosas:
`shapeBytes` (`state/editorStore.ts`) conta `points.length * 16` e passaria a subestimar o
orçamento de 16 MB do undo; `sanitizeVectorShape` deixa passar chave extra **sem validar**; e
`animation/frames.ts` clona o quadro de forma RASA (o array `points` é compartilhado por
referência entre quadros duplicados — mutar um ponto no lugar corromperia o vizinho).

Por isso **"suave" e "canto" são LIDOS da geometria**, não guardados: um nó é suave quando as duas
alças estão na MESMA RETA, uma de cada lado da âncora. O pincel entrega isso de graça — a
Catmull-Rom escreve saída `p + (p₊₁−p₋₁)/6` e entrada `p − (p₊₁−p₋₁)/6` (teste em
`pathNodes.test.ts`, com folga de 0.02 = o arredondamento de 2 casas do `d`).

⚠️ **Colinear, NÃO simétrico.** Exigir os dois lados do mesmo TAMANHO é mais forte que a
continuidade da curva e barrava dois casos legítimos: o "ponto suave" que preserva os tamanhos que
já existiam, e arrastar uma alça de um nó suave (que alonga um lado só). A primeira versão usava
simetria e dois testes caíram na hora.

### O que já estava pronto e não precisou de nada

⭐ **O `Z` já atravessava a cadeia inteira**: `parsePathD` aceita, `shapeGeometryAttrs` passa o `d`
verbatim. **Fechar o caminho não exigiu uma linha de modelo.**

### Regras do lote

- **Polígono e linha viram TRAÇO ao ganhar curva ou ao mudar de fechado/aberto** (decisão da dona,
  sem perguntar). Enquanto continuam do jeito nativo a forma é preservada — senão arrastar um nó já
  mataria o slider de lados. Só o nome no painel Camadas muda.
- ⚠️ **A colisão do Delete.** `VectorEditorScope` já ligava Delete a "apagar a FORMA" num listener
  de `window`. O ramo de apagar PONTO mora no MESMO handler, antes: o `VectorStage` é filho e
  registra os listeners dele ANTES, então `preventDefault` daqui não seguraria o irmão (só
  `stopImmediatePropagation`, que é a versão frágil). As setas seguem a mesma regra.
- ⭐ **Nenhuma escolha de nó atravessa uma edição estrutural**: acrescentar deixa SÓ o ponto novo
  escolhido e apagar limpa. Foi mudança do QA — somar o novo aos anteriores deixava três marcados e
  o Delete seguinte levaria os três. De quebra, não existe índice velho para reindexar.
- **Pisos duros**: traço nunca abaixo de 2 nós, polígono nunca abaixo de 3 (abaixo disso o sanitize
  DESCARTA a forma no próximo load). Recusa com toast que diz o NÚMERO.
- **Acrescentar ponto é um toque no traço**, não um botão: `nearestOnPath` com folga
  `10/zoom + espessura/2`, e a divisão do cúbico é de **Casteljau** (a curva desenhada não muda —
  teste amostra 21 pontos antes e depois). Como não há botão, a faixa carrega a dica escrita.
- `shapeNodes`/`setShapeNode` **saíram do `geometry.ts`** (viraram `toEditablePath` + `moveNodes`,
  com a mesma semântica de arrastar as alças do nó junto).
- Os nós vivem em coordenadas LOCAIS (sem rotação) e o laço é medido em coordenadas do DOCUMENTO:
  `vectorNodeGestures.ts` faz a ponte. ⚠️ Girar a CAIXA do laço estaria errado (caixa girada não é
  retângulo); quem gira é o nó.
- Testes: `vector/pathNodes.test.ts` (puros) e o bloco "editar os pontos do vetor" em
  `vectorUi.test.tsx` — o `reshape` não tinha **nenhum** teste de UI antes deste lote. ⚠️ As UI
  consultam `circle[data-node]`: as ALÇAS também são `<circle>` no palco.

### A tesoura: abrir NO ponto e cortar em dois (08/2026)

O mesmo botão faz três coisas conforme o estado, e os rótulos são load-bearing:

| caminho | nós escolhidos | rótulo | o que faz |
|---|---|---|---|
| fechado | 0 | "Abrir o caminho" | `setClosed(false)` — TIRA o trecho que fechava (como sempre) |
| fechado | 1 | "Abrir o caminho neste ponto" | `openClosedPathAt` — PRESERVA todos os trechos |
| aberto | 0 | "Fechar o caminho" | como sempre |
| aberto | 1 no miolo | "Cortar em dois neste ponto" | `splitOpenPathAt` → DUAS formas |
| aberto | 1 na ponta | idem, mas toasta | não há o que cortar numa ponta |
| qualquer | 2+ | desligado | a tesoura promete "aqui" e não existe um "aqui" |

- ⭐ **A emenda duplica o nó** e cada cópia guarda UMA alça: o começo fica com o `out`, o fim com o
  `in` (`asStart`/`asEnd`). É o que faz a curva não mudar — `editablePathToD` nunca lê o `in` do
  primeiro nem o `out` do último quando o caminho é aberto.
- ⭐ **A ida e volta fecha o círculo**: `parseEditablePath` funde um nó final repetido SÓ quando o
  caminho está FECHADO, então a emenda sobrevive aberta, e fechar de novo devolve o laço original.
  Isso está travado por teste — é a rede de segurança do desenho inteiro.
- ⚠️ **A metade A guarda o id ORIGINAL.** Com dois ids novos, `selectedIds` ficaria órfão por um
  render, `single` viraria null, `nodePath` também, e o `VectorNodeActions` inteiro sumiria da tela
  (ele devolve `null` sem `nodePath`) — leria como "quebrou".
- ⚠️ `applyNodeEdit` agora devolve `boolean`: `fromEditablePath` retorna a forma ORIGINAL quando o
  `d` estoura `MAX_PATH_CHARS`, e sem esse retorno o "corte" duplicaria o traço inteiro em silêncio.
  O corte também não passa por ele (troca UMA forma por DUAS) e chama `commitShapes` direto.
- Recusa por `PINTA_LIMITS.maxShapes` reusa `COPY.vector.shapeLimit`.

### Fase 2: as curvas

- **Alvo dos botões de curva/reta**: os segmentos ENTRE os nós escolhidos; com UM nó só, os dois
  que encostam nele (senão escolher um ponto e pedir "curva" não faria nada).
- **Virar curva não move o desenho**: os controles nascem em 1/3 e 2/3 da corda, então a cúbica É
  a própria reta e o que a criança vê é a alça aparecer. Travado por teste que amostra 21 pontos.
- **"Ponto suave"** tem três casos, do que menos mexe ao que mais: com as DUAS alças alinha na
  direção média preservando os tamanhos; com UMA espelha ela; sem nenhuma inventa as duas pela
  corda dos vizinhos (é o "arredonde este canto"). **"Ponto de canto"** REMOVE as duas — marcar
  canto sem mudar nada seria um botão que não faz nada.
- **"Suavizar o traço" é repetível** e não pode ficar mudo: um toque vale se tirar ponto OU
  arredondar um canto que ainda era quina. Quando nenhuma das duas se aplica (traço de pincel, que
  já é todo curvo e cujos pontos o RDP guarda na mesma régua), a régua DOBRA até sair ponto.
  Medido no playground: 21 → 18 → 13 nós em três toques. Sem isso, do segundo toque em diante o
  botão não fazia nada. ⚠️ Desde 24/08/2026 ele alcança **só os pontos escolhidos** quando há
  escolha — ver a seção dedicada logo abaixo.
- ⚠️ **A ida e volta pelo `d` INVENTAVA alça** (defeito real, pego pelo teste de UI): um trecho com
  alça de um lado só vira um cúbico com o outro controle EM CIMA da âncora, e a releitura lia isso
  como alça degenerada no vizinho. Efeito: "ponto de canto" não fazia nada nele e a forma nunca
  mais perdia a curvatura. **Controle colado na âncora não é alça** — o parser o descarta.
- ⚠️ **Alça perto demais do nó não é desenhada** (`MIN_HANDLE_GAP`, 12 px de TELA). Num traço de
  pincel a Catmull-Rom deixa a alça a ~4 px do nó: desenhada por cima ela roubava o arrasto do
  PONTO, e desenhada por baixo era impossível de pegar. Aproximar o zoom afasta as duas e a alça
  reaparece (medido). As alças que a criança CRIA de propósito (ponto suave, virar curva) nascem
  longas e nunca caem nessa faixa.
- **A conversão polígono → traço é de MÃO ÚNICA**: tirar a curvatura depois NÃO devolve o polígono
  (o caminho de volta é o Ctrl+Z). O teste puro que exercita "volta a ser polígono" passa a forma
  ORIGINAL, um cenário que a UI não produz — está lá para travar o `fromEditablePath`, não o fluxo.

⚠️ **Armadilha de QA em navegador**: disparar `pointerdown/move/up` no mesmo turno de JS faz o
`endGesture` ler o `marquee` ANTES da repintura e tratar o arrasto como toque (a seleção some).
Dê uma folga entre os eventos. E o rect do palco tem que ser lido A CADA evento: a faixa contextual
aparecendo/sumindo move o palco, e um rect cacheado joga o clique fora do alvo.

### ⭐⭐ Suavizar alcança SÓ os pontos escolhidos (24/08/2026)

Relato dela: *"a ferramenta suavizar o traço suaviza todos os pontos, mesmo quando estou
selecionando apenas alguns pontos"*. Ela estava certa, e o diagnóstico é curto: `smoothPath` era a
**única** ação de nó que não lia a seleção — todas as irmãs (`moveNodes`, `removeNodes`,
`makeSmooth`, `makeCorner`, `segmentsForNodes`) já falam o contrato `(ep, indices, …)`.

| escolha | alcance |
|---|---|
| nenhum ponto | o traço inteiro (o de sempre, byte a byte) |
| **todos** os pontos | o traço inteiro — cai no MESMO ramo, sem comportamento paralelo |
| trecho de 3+ seguidos | RDP nas âncoras do trecho + re-tangente dos escolhidos |
| 2 seguidos / 1 solto | nada some (não há miolo): os escolhidos ficam redondos |
| pontos separados | cada um é um trecho de tamanho 1 |
| último + primeiro, num FECHADO | é UM trecho só (os índices dão a volta na emenda) |

- ⭐⭐ **As duas pontas de cada trecho ficam PRESAS**, porque o RDP nunca tira a primeira nem a
  última âncora que recebe. Disso decorre o invariante que a feature inteira compra: **um nó não
  escolhido nunca perde um vizinho**, e a emenda com o resto do desenho não se mexe. Nó de fora sai
  pela MESMA referência — as alças dele ficam byte a byte como estavam.
- ⭐ **A única mudança que atravessa a fronteira da escolha é a alça do nó de borda**, e ela é
  inevitável: a redondeza de um nó mora nos dois segmentos que o encostam. Medido no navegador (61
  nós, 17 escolhidos): **51 dos 52 comandos de fora saíram byte-idênticos**, e o único que mudou
  foi o segmento logo depois do último nó escolhido.
- ⭐ **Continua diferente do "Ponto suave"**: `makeSmooth` PRESERVA o tamanho das alças que já
  existiam; suavizar as REESCREVE pela corda dos vizinhos (Catmull-Rom). Um respeita o que ela fez,
  o outro normaliza.
- ⚠️ **A régua do "não pode ficar mudo" foi EXTRAÍDA (`escalate`) e agora serve aos dois ramos.**
  Ela compara a geometria que realmente sobrevive à ida e volta pelo `d`, com tolerância de UM
  passo da grade persistida (0,01). Comparar a string crua é forte demais: recalcular a tangente de
  um nó JÁ suave pode mexer só o último dígito; olhar apenas `!in && !out` é fraco demais: um nó com
  UMA alça ou duas desalinhadas continua sendo quina. Se a primeira passada não muda nada visível,
  a régua dobra até sair ponto; se nem assim mudar, devolve `null`.
- ⚠️ **Não dá para reusar o `catmullRomToPath` + `parseEditablePath` do ramo aberto** no parcial:
  aquela ida-e-volta regenera o caminho INTEIRO e apagaria as alças de quem ficou de fora. O
  parcial monta os nós à mão, como o ramo fechado sempre fez.
- ⭐ **A escolha só é limpa quando a edição foi ESTRUTURAL** (índice velho não sobrevive a um ponto
  que some). Arredondar sem tirar ponto preserva os índices — e o efeito do
  `expectedNodeStructureRef` também não dispara, porque a contagem continua a mesma. Antes o botão
  limpava sempre, o que obrigava a escolher tudo de novo para apertar duas vezes.
- **O rótulo diz o alcance antes do toque** (idioma da tesoura): "Suavizar o traço" sem escolha,
  "Suavizar os pontos escolhidos" com ela; e o recado de recusa tem as duas versões
  (`nodeSimplifyDone` / `nodeSimplifyPartDone`). O botão segue SEM `disabled` — ele funciona nos
  dois estados.
- De quebra, `simplifyNodePath` passou a **olhar o `boolean` do `applyNodeEdit`** (ele o ignorava):
  `fromEditablePath` devolve a forma ORIGINAL quando o `d` estoura `MAX_PATH_CHARS`, e sem isso o
  botão ficaria mudo justamente no desenho mais carregado.

**Testes:** 15 casos puros em `pathNodes.test.ts` (`describe('suavizar SÓ os pontos escolhidos')`)
e 1 de UI em `vectorUi.test.tsx`. Nos 10 casos da feature original, ⚠️ o anti-vácuo é a segunda
metade de cada asserção — *"e os outros continuam quina"*: **6 ficam vermelhos** contra a
implementação antiga (conferido apagando o desvio para o ramo parcial). "Escolher todos ≡ não
escolher nada" e "lista vazia ≡ sem lista" passam nos dois, de propósito: são as guardas de
retrocompatibilidade.

**QA em navegador, feito** (playground `:5199`, Chrome): rabisco de 61 nós → laço em 17 → o rótulo
troca sozinho → um ponto some, e ele estava DENTRO do trecho; um Ctrl+Z devolve o `d` original
idêntico; sem escolha o traço inteiro encolhe 61 → 59 como antes; trecho de 2 já lisos recusa com o
recado novo num `aria-live="polite"`. E o caso da emenda, num pentágono: escolher o ÚLTIMO e o
PRIMEIRO deixa `M 100 40 C 120 28.33 220 40 220 40 L 260 110 L 180 150 C … C 86.67 91.67 80 51.67
100 40 Z` — só os dois escolhidos ganharam alça, os outros três seguem `L`, o fechado continua
fechado e nenhuma âncora se mexeu. Zero erro no console.

#### Full review do lote (24/08/2026) — 3 achados + 1 lacuna de teste

Rodada logo depois de escrever a feature, porque código novo escrito de uma sentada é código que
ninguém revisou. O instrumento foi uma **sonda determinística**: 17 formas (polígonos de 3 a 12
quinas, traços de pincel de três amplitudes, retas puras, colineares, e quatro DEGENERADOS de
propósito) × 926 combinações de escolha, procurando duas coisas — passada que devolve o desenho
igualzinho, e crescimento do `d`. Os dois primeiros achados saíram dela.

1. ⭐⭐ **Passada que não mudava nada devolvia `ok`, gravava um desfazer VAZIO e ficava muda.**
   39 das 926 combinações. A causa é a tangente ZERO: quando os dois vizinhos de um nó escolhido
   caem no MESMO ponto não há direção para arredondar, e a passada devolvia o traço idêntico. O
   `commitShapes` não protege — `withActiveShapes` sempre monta um asset novo, então `updated ===
   state.asset` nunca dá certo e a entrada de desfazer entra. É exatamente o "`null` no no-op é
   obrigatório" que este pacote repete em todo lugar, e eu deixei passar.
   **Fix inicial:** uma rede final comparava o `d` de antes com o de depois. O review seguinte
   encontrou o caso sub-centésimo e levou a regra para dentro do `escalate`: hoje ela compara a
   geometria depois da serialização e releitura, com tolerância de 0,01, e continua apertando o
   épsilon enquanto a passada for visualmente igual.
2. ⭐ **O nó degenerado perdia as alças dele, em silêncio.** Com tangente zero o `tangentNode`
   devolvia um nó PELADO. Quando outro nó do mesmo trecho mudava, a passada valia e o degenerado ia
   junto, sem alça. O `makeSmooth` já resolvia isso do jeito certo desde sempre (`if (chord.x === 0
   && chord.y === 0) return node`) — bastava seguir o irmão. Hoje devolve o nó INTACTO.
3. ⭐ **Recado errado na recusa por tamanho.** Eu reusei o `nodeCutTooBig` ("Este desenho está
   grande demais para **cortar** aqui") num botão que não corta nada. Nasceu o
   `nodeSimplifyTooBig`. ⚠️ E isso importa mais no parcial do que parece: o ramo inteiro só
   ENCOLHE o `d`, mas o parcial o **engorda** (cada reta escolhida vira cúbica; medido 28 → 88
   chars num triângulo). Olhar o booleano do `applyNodeEdit` deixou de ser luxo.
4. **Lacuna de teste: o trecho que dá a volta nunca chegava a APAGAR ponto.** O caso da emenda só
   exercitava um trecho de 2 (sem miolo). Teste novo: polígono de 7 em que os nós 6 e 0 caem
   exatamente na reta que liga o 5 ao 1, então escolher `[5,6,0,1]` prende as pontas e joga os dois
   fora — atravessando a emenda.

**Não-achados, todos MEDIDOS** (valem porque poupam a próxima rodada):

- **Custo, remedição final**: 100 passadas num traço sintético de teto (1500 pontos crus → 376 nós,
  14k chars) deram média de **1,6 ms** para um trecho de 2 e **6,9 ms** para o ramo inteiro. Trecho
  sem miolo não escala mais o épsilon, porque por construção não pode remover ponto.
- **O rótulo mais longo não mexe no layout**: `ToolButton` desenha só o ícone e o rótulo vive no
  `aria-label`/`title`. Zero risco do "a faixa cresce e o palco pula" que este pacote já pagou uma
  vez.
- **A guarda de piso é um BACKSTOP que não dispara** — 0 disparos na sonda, e a conta fecha: com
  `r` trechos e nunca todos os nós escolhidos, sobram pelo menos `2r + 1 ≥ 3`. Ficou, com o
  comentário dizendo isso em vez de fingir que é load-bearing.
- **Extrair o `escalate` não mexeu no ramo inteiro**: os 51 testes antigos do arquivo passaram
  desde o primeiro minuto, sem uma linha editada.
- **Identidade em vez de coordenada** para marcar quem o RDP guardou: `simplifyRDP` é um `filter`,
  então devolve as MESMAS referências. Dois nós com a mesma coordenada continuam distinguíveis, o
  que a comparação por valor não daria.

**QA em navegador dos consertos** (módulo de produção pelo `/@fs/` do Vite, Chrome): os dois
degenerados recusam; o hexágono com `[1,2]` sai `M 0 20 C … C … C 70 3.33 80 20 80 20 L 60 40 L 20
40 Z` (só os dois escolhidos com alça, o resto reto); e no traço de pincel os nós de fora saem pela
MESMA referência.

#### Remediação do review final (24/08/2026)

- **Nó com alça ainda pode ser quina.** A heurística `!in && !out` recusava um nó com uma única
  alça ou duas desalinhadas. A igualdade persistida substituiu a heurística: se re-tangenciar muda
  a geometria visível, a passada vale independentemente de quantas alças já existiam.
- **Tangente sub-centésima não cria undo vazio.** O controle pode ser não-zero em memória e
  arredondar sobre a âncora no `d`; a comparação agora serializa e relê antes de decidir. A rede
  cobre o traço inteiro e o parcial.
- **O teste de UI prova o alcance.** Além de contar os quatro nós e preservar os dois escolhidos,
  confere 3 comandos `C` e 1 `L`: suavizar os quatro pontos por engano deixa o teste vermelho.
- **Recusa por tamanho tem duas mensagens.** O traço inteiro fala em “suavizar o traço”; uma
  seleção fala em “suavizar os pontos escolhidos”.

## Misturar formas: unir, tirar a da frente, o pedaço em comum e o resto (14/08/2026)

Pedido dela com a captura do Pathfinder do Illustrator: as quatro "Shape Modes" numa barra que
aparece ao escolher duas formas. O Pinta já sabia **agrupar** (andam juntas, continuam separadas) e
**cortar um traço em dois**; o que faltava era **fundir geometria**. Sem isso, uma lua crescente ou
uma estrela vazada numa placa só saíam desenhando o contorno inteiro ponto a ponto.

Três módulos PUROS, em camadas, e oito linhas de cola:

| arquivo | sabe o quê |
|---|---|
| `vector/flatten.ts` | forma → anéis de pontos, rotação já assada |
| `vector/polygonClip.ts` | só anéis; **não conhece `VectorShape`** |
| `vector/pathfinder.ts` | dobra N-ária, teto de caracteres, IDENTIDADE do resultado |

A separação não é enfeite: o clipper ser cego à forma é o que deixa os casos difíceis serem
testados como número entra, número sai, sem fixture de forma no meio.

### ⭐⭐ O algoritmo robusto e o orçamento

As quatro booleanas usam o sweep de Martinez de `polygon-clipping` (MIT). O clipper próprio por
noding/encadeamento foi removido depois que fuzz determinístico encontrou cadeias abertas em
interseções quase paralelas: a rede de segurança recusava corretamente, mas uma forma suportada não
pode falhar de modo probabilístico. `vector/polygonClip.ts` continua sendo a fronteira do Pinta:

- converte o array plano de anéis nonzero para `MultiPolygon` sem inventar furo em anéis aninhados
  com a mesma winding;
- converte a saída de volta para anéis sem ponto repetido, externo positivo e furo negativo;
- mantém `polyArea`, `pointInPoly` e o serializer M/L/Z como API pura do pacote.

`pathfinder.ts` separa componentes pelas caixas antes da conta. União/xor concatenam componentes
desconectados e só clipam o grupo que realmente se toca; interseção entre componentes é vazia;
diferença ignora cortadores desconectados da base. A dobra conectada tem orçamento determinístico de
pares de arestas e recusa com `too-big` antes de congelar a thread. Regressão: 500 elipses válidas,
com só as duas primeiras sobrepostas, precisam terminar em menos de 500 ms (31–47 ms local), não em
9–15 s.

Rasterizar e vetorizar de volta continua proibido: dá escadinha que a criança amplia depois.

### A régua do achatamento (`CHORD_TOLERANCE = 0.1`)

Não é chute, e duas contas independentes batem no mesmo número: o export re-renderiza em ×4 (meio
pixel ⇒ ≤ 0.125) e o editor chega a ×16 (dois pixels ⇒ ≤ 0.125). **Círculo de 100px = 50 segmentos,
~700 chars de `d`.** Sagita por arco `Δθ ≤ √(8·tol/r)`; cúbica por `n ≥ √(3L/(4·tol))`.

⚠️ O anel é INSCRITO no arco, então sai um tiquinho MENOR que a conta exata (cada gomo perde
`(r²/2)(θ − sen θ)`). Cobrar igualdade exata num teste é cobrar que o achatamento não achate.

### ⭐ NONZERO, não par-ímpar

O modelo não tem `fill-rule` e o SVG usa nonzero por padrão, então é **o que a criança já vê na
tela**. Par-ímpar furaria o meio de um traço fechado que se cruza sozinho, que lê como "o computador
estragou meu desenho". O furo aparece pela **winding invertida**: externo `signedArea > 0`, furo
`< 0`, e o aninhamento sai da PROFUNDIDADE (par pintado, ímpar furo) — "o maior é o de fora"
deixaria uma ilha dentro de um furo vazada.

### ⭐⭐ A identidade do resultado

**O resultado guarda o id, o lugar na pilha, o estilo e o grupo do participante de TRÁS**, com
`rotation: 0`.

O id é **obrigação, não gosto**: com um id novo, `selectedIds` fica órfão por um render, `selected`
vira `[]` e a `VectorSelectionBar` INTEIRA devolve `null`. Ela está no FLUXO, então o palco pularia
uns 54px e voltaria. É a lição do corte com a tesoura, um degrau pior.

A frase para a criança: *a forma de trás é quem manda; ela cresce, encolhe ou ganha um buraco, e
continua com a cor dela.* Uma regra só para os quatro botões — "a da frente manda" seria impossível
no "tirar a da frente", onde ela é justamente a que some.

⚠️ **Z-order é o contrato**: o array entra fundo → frente, que é a ordem natural de
`currentShapes()`. NUNCA reordenar por `ids` — a ordem em que ela TOCOU não é a do desenho. Travado
por um anti-vácuo que passa os ids invertidos.

⚠️ Forma **escondida** não participa **e não some**: filtrar pelos ids dos PARTICIPANTES, não pela
seleção crua.

### A UI

- Bloco na `VectorSelectionBar` gated por `selected.length >= 2`, o mesmo gatilho do Agrupar. **O
  bloco inteiro é gated, não cada botão**: um gatilho só significa UMA mudança de layout, e a
  lixeira desliza uma vez em vez de duas. Medido no playground: faixa continua com **54px**, uma
  linha só, alvos de 44px.
- Os quatro ficam **sempre habilitados**; quem avisa é o TOAST. Botão morto não ensina o que fazer.
- ⭐ **Os quatro ícones existem no lucide 0.546** (`SquaresUnite/Subtract/Intersect/Exclude`), já
  tipados como `LucideIcon`: nada de desenhar à mão nem de afrouxar o tipo do `ToolButton`. Medido a
  20px: 120–154 pixels de tinta cada, os quatro perfis distintos (menor diferença 29).
- **No TOQUE só o "Virar uma forma só"** (decisão dela): as outras três pedem enxergar quem está na
  frente, e em 375px a barra já chega a 6 alvos. No mesmo lote a barra flutuante ganhou o
  `max-w`/`overflow-x-auto` que a irmã do reshape já tinha.
- O mapa de recusas é um **`Record<PathfinderRefusal, string>`**, não um `switch`: recusa nova no
  núcleo quebra o typecheck em vez de virar toast vazio.

⭐ **A recusa `apart` merece existir**: unir duas formas separadas produz um resultado que PARECE
idêntico ao que estava lá, e as outras três viram no-op ou apagam tudo. Botão que parece não fazer
nada é o pior desfecho possível para uma criança, e um diagnóstico cobre os quatro. (No QA em
navegador foi uma recusa que me disse o que eu tinha feito de errado: o desenho de teste já tinha um
traço aberto e o meu laço o pegou junto.)

### ⭐ A faixa dos pontos passa a DIZER em vez de sumir

Resultado com furo tem dois `M`, e `toEditablePath` recusa vários sub-caminhos de propósito
(`pathNodes.ts:102`). Antes a `VectorSelectionBar` inteira devolvia `null` no modo reshape, o que lê
como "quebrou". Agora mostra `COPY.vector.nodeUneditable`, com `min-h-11` nos dois ramos para o
palco não pular. Texto, figura e traço com vários subcaminhos recebem a explicação em vez de
apagar a faixa em silêncio; retângulo e círculo agora oferecem pontos editáveis.

**Fora deste lote, nomeadamente:** ensinar sub-caminhos ao `toEditablePath`.

### Quem entra e quem não entra

`rect`, `ellipse`, `polygon` e `path` **fechado** (tantos `Z` quantos `M`). Traço de pincel nunca
fecha (`catmullRomToPath` não emite `Z`), então cai em `open-path` com uma frase que diz o que fazer.

**Recusados, com o porquê:** linha (não tem miolo), texto (pediria decodificar WOFF2 e ler os
glifos — o Illustrator também exige "Criar contornos" antes) e figura (é imagem, não tem contorno).

### Testes

`vector/polygonClip.test.ts`, `vector/flatten.test.ts`, `vector/pathfinder.test.ts` e o bloco de
integração no `vectorUi.test.tsx`. As regressões incluem a combinação rotacionada que quebrava o
clipper antigo e o SLA de 500 elipses.

Os que valem mais que os outros:
- **A identidade inclusão-exclusão**, table-driven: `área(união) + área(interseção) = área(A) +
  área(B)` e as duas irmãs. Cruza as quatro operações entre si sem uma constante calculada à mão.
- **`o d de saída sobrevive ao parsePathD e ao sanitize`**, para todo caso `ok`. Pega "emiti um `A`",
  "emiti minúscula", "emiti `M0 0` colado" e "emiti 25k chars" — todos produzem forma que DESENHA
  bem no editor e **some da galeria no próximo load, em silêncio**. Mesma família do bitmap que não
  casava com o quadro no lote do redimensionar.
- **Formas giradas**: o anti-vácuo é `área(união) > 10000`, porque quem ignora a rotação devolve
  10000 nas duas e **ainda assim satisfaz a identidade da soma**.
- **UM desfazer devolve as duas formas** (a prova de "um commit só"; com dois commits voltaria uma).

⚠️ Casos que existem porque criança produz exatamente eles: dois quadrados IDÊNTICOS (o anti-vácuo é
`ring.length === 4`, não a área), aresta inteira compartilhada, sobreposição colinear parcial
(anti-vácuo: a lista exata de 8 vértices), encostar num ponto só, tocar só no canto (um oito tem a
mesma área).

### QA em navegador, feito

O playground é Vite, então dá para `import('/@fs/…/pathfinder.ts')` e rodar o **módulo de verdade no
Chrome**. Medido lendo PIXEL do SVG rasterizado (Blob URL → `<img>` → canvas → `getImageData`):

| conta | só-quadrado | só-círculo | em comum |
|---|---|---|---|
| tirar a da frente | pintado | vazio | vazio |
| interseção | vazio | vazio | pintado |
| excluir | pintado | pintado | vazio |
| **furo** (círculo dentro) | anel pintado | — | **miolo VAZIO** |

⭐ O furo é a única parte que teste de unidade nenhum prova: é a winding invertida virando buraco de
verdade no rasterizador. E no app real, ponta a ponta: 2 retângulos → 1 traço com o `d` sendo o L de
8 pontos exato; quadrado + círculo dentro → 1 traço com 2 sub-caminhos; **um** Desfazer devolve as
duas formas.

⚠️ **O painel do navegador desta sessão fica OCULTO**: `visibilityState: 'hidden'`, então print não
sai e o rAF é estrangulado — mas o LAYOUT funciona (`getBoundingClientRect` devolve valores reais),
diferente do que acontece no studio. Medir por pixel e por rect dá; fotografar não.

⚠️ Gotcha de QA que custou uma rodada: disparar `pointerdown/move/up` no mesmo turno de JS faz o
gesto ser lido como toque, e o rect do palco tem que ser relido A CADA evento (a faixa contextual
aparecendo move o palco).

**Pende o QA dela desenhando.**

### Full review do lote do pathfinder (14/08/2026) — 3 achados

Rodada inicial logo depois de escrever a feature, porque **código novo escrito de uma sentada é
código que ninguém revisou**. Ela encontrou três defeitos na borda entre o núcleo e a criança; o
full review posterior de 14/08 encontrou também as falhas raras de geometria e o custo no limite,
hoje cobertos pelas regressões descritas acima.

1. ⭐⭐ **"Tirar a da frente" que não tira nada apagava as formas da frente e devolvia a base
   intacta.** O `apart` pergunta "NENHUM par se encosta?", e com TRÊS formas as duas da frente podem
   se encostar ENTRE SI enquanto nenhuma toca a base: a guarda não disparava, a conta devolvia a
   base igualzinha, e o efeito era o pior possível — as da frente SUMIAM do desenho e nada foi
   recortado. **Não é clique morto, é perda de desenho.** Fix: a régua passou a ser a ÁREA (o
   resultado tem que diferir da base), o que também pega o caso das caixas que se cruzam sem as
   formas se cruzarem. Medido antes do conserto: base de 1600 entrava e saía 1600, com `ok: true`.
   ⚠️ Só o `menos-frente` precisa disso: unir formas soltas de fato as junta numa forma só (é a
   promessa do botão) e interseção vazia já caía no `empty`.

2. ⭐ **Um `d` ILEGÍVEL dizia à criança que o traço "está aberto".** São coisas diferentes: aberto
   ela fecha, ilegível ela não tem como consertar. Nasceu a recusa `bad-path`, com frase própria.
   ⭐ O `Record<PathfinderRefusal, string>` fez exatamente o trabalho para o qual foi escolhido:
   somar a recusa nova na união **quebrou o typecheck** até a copy existir. Um `switch` teria virado
   toast vazio.

3. ⭐⭐ **A faixa da seleção CRESCIA 17px em altura, e o comentário do arquivo jurava que não.**
   Ele promete "*rola de LADO (`overflow-x-auto`) … nunca cresce em altura, nunca rouba altura do
   palco*". A promessa nunca foi verdadeira: a barra de rolagem do Chrome é CLÁSSICA e ocupa layout.
   Medido numa janela de 800px: conteúdo 1107px, faixa de **52 → 69px**, empurrando o palco. É o
   mesmo defeito de "os botões piscam e a grade sobe e desce" que este pacote já tratou uma vez.
   ⚠️ **Pré-existente, e o meu bloco alargou muito a faixa de larguras onde aparece** (de 768–843
   para 768–1107). Fix: `.pin-scroll-x` (`styles/pinta.css`) esconde o desenho da barra sem tirar a
   rolagem, aplicado nas quatro faixas roláveis do vetor. Medido depois: **54px**, sem barra
   ocupando altura, e `scrollWidth 1107 > clientWidth 800` provando que ainda rola.
   ⚠️ **Contrapartida honesta:** abaixo de ~1107px de largura os últimos botões pedem rolagem
   lateral SEM aviso visual. É limite antigo desta faixa; o palco pulando é o mal maior, e foi o que
   este pacote já decidiu uma vez.

**Não-achados, todos MEDIDOS** (valem porque poupam a próxima rodada):

- **Custo pequeno**: 700 + 700 pontos numa união e seis círculos continuam rápidos, mas isso não
  substitui o orçamento: o caso desconectado de 500 formas provou que a dobra binária crescia por
  segundos antes de recusar pelo tamanho final.
- ⭐⭐ **A ESTRELA que se cruza sozinha sai EXATA** pela interpretação nonzero do clipper:
  área visível 2806 (a com sinal é 3674, porque o miolo conta duas vezes), e unir um quadradinho
  DENTRO do miolo já pintado acrescenta **0,0**. Nonzero é o que o SVG já fazia, então o resultado
  bate com o que ela via.
- **Ilha dentro do FURO**: as quatro contas certas (união 7900 = 7500 + 400, interseção vazia,
  diferença 7500, xor 7900). A profundidade par/ímpar funciona.
- **Rosca como a da FRENTE**: quadrado de 100 menos um anel devolve exatamente **2500** (o miolo).
- **Caixas que se cruzam sem as formas se cruzarem**: união 2 anéis, interseção vazia, diferença
  intacta. Todas certas.
- **Degradê** no de trás sobrevive (o id é preservado, então o `<linearGradient>` regenera).
- **Frente cobrindo a base por inteiro** → `empty`. **Largura zero** → recusa. **Id repetido na
  lista** → dedup.

## Ajustes do VETOR: faixa da seleção, caixa que encolhe, degradê em modal, paleta (08/2026)

Pedido dela sobre a captura anotada: "os recursos de alinhamento quando o objeto está selecionado
podem aparecer na barra", "ajustar a altura ao conteúdo" (a caixa), "colocar um botão para abrir o
card de degradê", "altura fixa, sem rolagem na página, mas sim nos componentes internos" e "a paleta
de cores tem que melhorar, ser igual a de pixel art, até porque pelo controle na caixa de ferramenta
já saberemos o que é preenchimento e o que é contorno".

- ⭐ **`VectorSelectionBar`**: faixa contextual colada EMBAIXO da barra de cima (mesmo
  `bg-pin-surface` + `border-b-2`), com alinhar ×6 · espelhar ×2 · ordem ×4 · agrupar/desagrupar ·
  duplicar · apagar. Só existe com seleção; `overflow-x-auto` (nunca `flex-wrap`: crescer em altura
  roubaria palco). 14 botões = ~800px, cabem numa linha em 1366. O bloco equivalente SAIU do
  `VectorPropertiesPanel` — era o fim da coluna da direita, onde a criança só achava rolando.
  ⚠️ **Pré-requisito arquitetural**: o `VectorEditorScope` subiu para o TOPO do ramo vetorial
  (`EditorScreen`), envolvendo a faixa + o corpo. A `EditorTopbar` continua FORA dele (ela é irmã
  do corpo, e o escopo devolve `null` sem documento ativo — só o corpo pode sumir).
- **Barra flutuante da seleção = só TOQUE** (`VectorStage` checa `useMediaQuery('(min-width:768px)')`):
  no desktop as ações moram na faixa. As duas NUNCA coexistem — por isso compartilham o
  `aria-label` `selectionBar` e os rótulos `sel*`. Os rótulos-irmãos do painel
  (`vector.remove/duplicate/group/ungroup`) foram REMOVIDOS do copy (ficaram órfãos).
- ⭐ **A caixa de ferramentas não estica mais**: `VectorToolbox` virou filha de um wrapper
  (`VectorLeftColumn`, gêmeo do `PixelLeftColumn`) — era a ÚNICA assimetria estrutural entre os
  dois editores. Sendo filha direta da linha `items-stretch`, o `.pin-panel` esticava até a altura
  do palco e o `flex-1` do miolo virava um vão branco acima das cores (`shrink-0` não protege: ele
  age no eixo PRINCIPAL, o stretch é no cruzado).
- ⭐ **`max-h-full` nas DUAS caixas** (pixel e vetor): sem ele a caixa crescia até a altura do
  CONTEÚDO (medido: 672px numa faixa de 532px), quem rolava era a coluna e as duas cores iam parar
  embaixo da linha d'água — exatamente o que o comentário do `ToolBar` jurava evitar. Com o teto,
  quem rola é a grade do meio e os extremos ficam fixos de verdade.
- **Degradê em MODAL** (`VectorPropertiesPanel`): um `Button` com amostra do degradê vigente
  (`gradientCss`, helper compartilhado com os slots da caixa) abre um `Dialog` com os 3 tipos + as
  2 cores + **"Tirar o degradê"** (`applyStyle({fill: gradiente.from})`) — antes NÃO existia
  caminho de volta e tocar qualquer controle já convertia o preenchimento. O `Panel` "Aparência"
  continua existindo (botão + espessura + opacidade): `section[aria-label="Aparência"]` é asserido.
  As seções condicionais (lados/pontas, cantos, tamanho da letra) viraram `Panel` com o VALOR no
  título e `aria-label` no input (o `<label>` que envolvia o range sumiu).
- ⭐ **Conta-gotas na janelinha de cor do degradê (02/09/2026, pedido dela)**: "Cor do começo"/
  "Cor do fim" abrem o `ColorPickerDialog`, que ganhou a prop OPCIONAL `onPickFromDrawing` (botão
  "Pegar uma cor do desenho"; sem a prop nada muda, o pixel segue igual). Como a janelinha é uma
  MODAL (trap de foco, overlay), tocar no palco exige um **modo de captura** fora dela: o clique
  fecha as DUAS janelas num commit só e o escopo entra em `colorPick` (`beginColorPick` guarda a
  request + a ferramenta de agora num REF e liga o conta-gotas); o palco resolve UMA cor
  (`pickColorAt`: preenchimento sólido; no degradê a ponta mais PERTO do toque, por projeção na
  bbox em unidades do `objectBoundingBox`, e no radial o meio fica a 0,25 do centro; contorno para
  `none`/linha/pincel; ⚠️ **desde 15/09/2026 a figura de pixel art responde com o PIXEL sob o
  toque** (`imageSampler.ts` — ver "Cores por CANAL"; antes ela toastava "tem muitas cores"), e o
  pixel transparente cai no `pickColorNone`; forma SEM cor nenhuma nem
  entra no hit-test, `paintsSomething`; a caixa cresce pela folga `10/zoom` + metade do contorno,
  senão linha reta tem altura zero) e `endColorPick` restaura a
  ferramenta e entrega a cor: `rememberColor` + `applyGradient` (UMA entrada de undo, como o
  "Aplicar") + a janela do Degradê REABRE. Tocar no vazio não sai do modo. X na faixinha
  flutuante (toque não tem Esc) e Esc (listener em CAPTURA com `preventDefault`, guardado por
  `isPintaModalOpen`, senão o "soltar a seleção" dos atalhos rodava junto) cancelam e reabrem sem
  mudar nada; trocar de ferramenta cancela SEM reabrir (ela quis desenhar). Na captura, alças e
  barras flutuantes SOMEM (as alças não checam a ferramenta: tocar numa começaria um resize).
  ⚠️ Limpar o ref ANTES do `setTool(previous)` é load-bearing (o efeito sobre `tool` cancelaria de
  novo). ⚠️ O botão some quando o `picker` foi curado na aula (o `toolFallback` reverteria a
  ferramenta na hora). ⭐ **A janela do Degradê é `VectorGradientDialog`, montada pelo PALCO, com
  `gradientOpen`/`gradientButtonRef` no escopo** (full review 02/09): o painel de Aparência, dono
  do botão, DESMONTA na tela estreita quando o disclosure "Cores e camadas" recolhe, e recolher
  para enxergar o desenho é o gesto natural no meio da captura; antes disso a volta se perdia em
  silêncio. Os handlers da captura vivem num ref atualizado a cada commit (`useLayoutEffect`) para
  um `applyGradient` velho não aplicar com a seleção do render em que nasceu. Já em captura,
  reabrir o Degradê e pedir a OUTRA ponta SUBSTITUI a request (a última pedida vence; antes a
  recusa deixava a request velha e a cor caía na ponta errada). Pegar a MESMA cor que já está na
  ponta não grava desfazer vazio. FOCO: a janela reaberta sozinha foca o botão "Degradê" ANTES de
  abrir (o `Dialog` devolve o foco a quem estava focado ao abrir; depois de um toque no palco isso
  seria o body) e o pointerdown da captura é cancelado (o mousedown de compatibilidade moveria o
  foco para o body DEPOIS de o card focar). Leitor de tela: `role=status` sr-only SEMPRE montado
  no palco recebe `pickColorBar` na captura. Alças somem com o conta-gotas em geral (ferramenta ou
  captura; elas não checam a ferramenta). `useToolShortcuts` ganhou o portão `isPintaModalOpen`
  (letra com modal aberto não troca a ferramenta por trás). Faixinha com `w-max` (com `left-1/2`
  o shrink-to-fit só via a metade direita e a dica quebrava em 3 linhas em 375px); ela cobre
  ~52px do topo do palco, aceito (a forma dali se pega noutro ponto ou rolando). Borda aceita:
  entrar na captura descarta pontos pendentes da Caneta (é uma troca de ferramenta). Testes:
  `vector/pickColor.test.ts`, `stageCursor.test.ts`, o describe "pegar uma cor do desenho" em
  `vectorUi.test.tsx` (13 casos) e o caso curado em `toolCurationUi.test.tsx`. QA em navegador
  no playground (:5199): as duas pontas, ponta mais perto num degradê em pé, X/Esc, troca de
  ferramenta, um undo, 375px.
- ⭐⭐ **A janela do Degradê INSPECIONA e edita a FORMA selecionada, não o estilo vigente
  (`inspectedFill`, 03/09/2026)**: relato dela em produção, "a cor do fim não recebe a cor do
  conta-gotas, ela substitui a primeira". O fio do botão sempre mandou a cor para a ponta certa;
  o defeito era a FONTE: `currentGradient()` lia `style.fill` e `applyGradient` espalhava
  `{...currentGradient(), ...partial}` em todas, então editar UMA ponta reescrevia a OUTRA a
  partir do estilo, e o estilo descola da seleção em quatro casos reais com o mesmo sintoma:
  seleção com VÁRIAS formas (grupo: o efeito de sincronização só rodava com UMA forma);
  conta-gotas da CAIXA antes de abrir (`adoptStyle` não commita, o efeito não roda); LINHA
  (`applyStyle` pula o fill, e o efeito ressincronizava o estilo pela linha, perdendo o degradê);
  TRANCADA (o estilo mudava antes de a seleção recusar). Agora:
  - `inspectedShape` = a primeira forma LIVRE com preenchimento, na ordem do documento (a de
    baixo; linha e figura não contam; trancada só quando a seleção inteira está trancada: a
    janela mostra o que ela PODE editar, porque `applyStyle` só escreve nas livres). Sem seleção,
    o estilo. `inspectedFill()`/`currentGradient()` alimentam a janela (amostras, `active` dos
    tipos) e a amostra do botão no painel.
  - ⭐ **`applyGradient` edita CADA forma livre em cima do PRÓPRIO degradê** (sólida vira degradê
    a partir da própria cor; o começo de uma nunca vira o da outra) e o estilo em cima do
    inspecionado. Forma que já tem exatamente esse degradê sai pela MESMA referência: é o "pegar
    a mesma cor que já está na ponta" sem desfazer vazio, forma a forma (o guard saiu da janela
    porque olhava só a inspecionada e ENGOLIA a cor nas outras). `clearGradient` ("Tirar o
    degradê") idem: cada uma volta para o começo DELA; `hasGradient` deixa o botão vivo se ALGUMA
    forma com preenchimento tem degradê (trancada conta: o clique leva ao toast do cadeado, que
    explica; desligado seria botão morto).
  - O estilo sincroniza da inspecionada também na seleção com VÁRIAS (`styleSource = single ??
    inspectedShape`): senão o slot da caixa e a paleta mostravam a cor da forma ANTERIOR enquanto
    o botão do Degradê mostrava a do grupo. Linha e figura não recebem `fill` no `applyStyle` nem
    apagam o fill do estilo no efeito (uma figura tem `fill: 'none'`, e selecioná-la matava o
    degradê recém-montado para a próxima forma e gravava um `<linearGradient>` morto no export).
  - `applyStyle`/`applyGradient`/`clearGradient` checam o cadeado ANTES do `setStyle`
    (`freeForStyle`) e `updateFree` não commita quando o updater devolve as mesmas referências
    (sem desfazer VAZIO). ⚠️ Custo aceito: com a seleção inteira trancada (o painel Camadas
    seleciona trancada de propósito), a paleta não arma a cor da PRÓXIMA forma; o toast do
    cadeado explica e Esc solta a seleção. O conta-gotas da caixa segue "adotar estilo" (Scratch)
    e o `swapFillStroke` segue descartando o `to`.
  - Testes (describe "pegar uma cor do desenho" em `vectorUi.test.tsx`): grupo (cada forma guarda
    o próprio começo + o slot da caixa concorda), conta-gotas da caixa, linha, trancada, trancada
    + livre, mesma cor numa ponta com várias, "Tirar o degradê" com várias, figura.
  ⭐ **Na captura, a PALETA (e a cor livre do "+") também é fonte** (03/09/2026): ela testava
  clicando numa cor da paleta com a captura ligada, e o clique aplicava a cor SÓLIDA na forma
  selecionada (apagando o degradê) enquanto a captura seguia aberta. `applyChannelColor` em
  captura chama `endColorPick(hex)` e sai; "Sem cor" toasta `pickColorNone` (clique mudo não
  ensina). A dica da faixinha diz "Toque numa forma ou numa cor" ("paleta" não aparece em lugar
  nenhum da tela; a seção se chama Cores) e o `role=status` do palco a anuncia junto. Enquanto a
  captura está ligada, os quadradinhos do painel dizem "Pegar esta cor: <nome>" (o canal não
  vale ali), sem `aria-pressed` (o destaque é do estilo), com a mira do palco e um anel na grade.
  ⚠️ O "+" confirmado na captura fecha no MESMO commit em que o Degradê reabre, e o React roda
  todos os cleanups antes de todos os efeitos: o "+" devolvia o foco ao seu botão e o Degradê
  guardava o "+" como acionador (ao fechar, o foco caía no painel de Cores). O `Dialog` ganhou
  `returnFocusTo` e o Degradê aponta para o próprio botão. Testes: paleta como fonte (rótulos,
  "Sem cor", azul escuro) e o caso do "+".
- ⭐ **Paleta do vetor = espelho do `PaletteBar`**: sem chips (o canal é dito pelos dois
  quadradinhos da caixa), título = NOME da paleta com dropdown (Arcade/Doces/Lápis e carvão),
  lixeira + "+" no cabeçalho, grade 5/linha com "sem cor" na frente. Ordem: paleta escolhida (15) →
  cores do JOGO (Pensa) → personalizadas no fim (as apagáveis). O `paletteId` do vetor vive em
  `useState` no `VectorEditorScope` (kinds vetoriais não têm o campo no asset, e criá-lo entraria
  no desfazer sem mudar o desenho) → vale enquanto o editor está aberto, como as cores recentes.
  A lixeira NÃO pede confirmação: no vetor a forma guarda o hex, então some só a sugestão.
- **Cor livre é uma transação**: `ColorPickerDialog` mantém um rascunho local e só chama o
  consumidor em “Aplicar”/“Adicionar”. Cancelar não cria swatch nem histórico; confirmar uma ponta
  do degradê cria uma única entrada de undo. `VectorEditorScope` deduplica a união paleta base →
  projeto → recentes e ressincroniza o inspetor com a forma após undo/redo.
- **`PaletteMenu.tsx`** (novo): o dropdown ancorado (`position:fixed`, `role=menu` +
  `menuitemradio`, fecha em clique-fora/Esc/scroll/resize, setas ↑↓) foi EXTRAÍDO do `PaletteBar` e
  é consumido pelos dois. `paletteUi.test.tsx` é a prova de que a extração não mudou nada.
  ⚠️ Ele é `w-56` e `vectorSpriteUi.test.tsx` exige `.w-56` ausente em REPOUSO → só pode renderizar
  aberto. ⚠️ O menu mora DENTRO do `<section aria-label="Cores">`: contar botões da seção com o
  menu aberto traz 3 a mais.
- Medido no playground (1366×768, vector-sprite com Spritesheet + seleção): página não rola
  (768=768), faixa 54px, caixa travada na altura da coluna com as cores à vista, coluna da direita
  rolando por dentro (⚠️ esse "rolando por dentro" era falso: os painéis encolhiam; ver o bullet
  seguinte). Em 375×812: faixa ausente, barra flutuante presente.
- ⭐⭐ **A coluna direita nunca corta um painel (04/09/2026)**: relato dela, "a prévia está
  ficando cortada", com a proposta de a Aparência nascer recolhida, abrir um painel recolher
  outro e painel que cresce ter rolagem interna. Medido em 1366×768: a coluna (`min-h-0
  overflow-y-auto`) NUNCA rolava porque o `Panel` é `min-h-0 overflow-hidden` (o `overflow-hidden`
  zera o mínimo automático do item flex) e a Prévia era o ÚNICO filho sem `shrink-0`: ela
  absorvia o déficit inteiro e media 8 px (4 com uma forma selecionada). No pixel os três
  encolhiam juntos (Prévia 204 de 248: a fileira de botões sumia). Causa raiz: `shrink-0` na raiz
  do `Panel` (nenhum consumidor dependia de encolher: todos vivem em colunas que rolam ou em
  fileiras de largura fixa) e `.pin-scroll-y` nas duas colunas direitas (a barra clássica do
  Windows roubaria 17 px e o `overflow-x-hidden` cortaria a borda direita dos painéis `w-68`).
  Em cima disso, **accordion POR MEDIDA** no `VectorRightColumn` (decisões dela): ao abrir o
  desenho e depois de cada ABRIR, se `scrollHeight > clientHeight + 1`, fecha o painel aberto há
  mais tempo (LRU, `pickPanelToCollapse` em `vector/rightColumnFit.ts`), um por passada de
  `useLayoutEffect`, até caber; nunca o recém-aberto (vai para o fim da lista) nem o último que
  sobrou; só quem está aberto E presente no DOM conta (Prévia só no personagem, Camadas só com
  forma: fechar ausente não ganha altura e o faria nascer recolhido). Ordem de sacrifício inicial
  `appearance → layers → preview → colors` (Aparência primeiro, pedido dela; Cores por último
  porque os slots da caixa só trocam o canal: sem o painel não se escolhe cor). Recolher à mão
  NÃO cascateia; crescer (Camadas ganhando linhas, Aparência com texto) e redimensionar a janela
  também não (nem reabre o que a régua fechou): aí a coluna rola. ⚠️ Num notebook de 768 px a
  coluna de um personagem tem ~370-430 px: cabe UM painel aberto (o de Cores, 258, + 3 cabeçalhos
  de 50 + 3 vãos de 8 = 432), então ali o accordion vira "um por vez"; só tirar a Prévia da
  coluna (rodapé, como na tela estreita) mudaria a conta — adiado por decisão dela. Em happy-dom
  (0/0) a régua é inerte e tudo nasce aberto; os testes a dirigem com o stub de
  `testing/rightColumnStub.ts` (`stubColumn` vivo na instância e `withRightColumnPrototypeStub`
  para o encaixe no MOUNT, patch no protótipo condicionado ao atributo e restaurado no `finally`;
  aberto = 250, recolhido = 50, vãos de 8 — o modelo NÃO sabe que a Aparência cresce com os
  sub-painéis): `vectorUi.test.tsx` (describe "a coluna da direita cabe na tela": LRU +
  recém-aberto protegido em três passadas, ausente não é vítima e nasce aberto, crescer e
  `resize` não fecham, anúncio, título que abre/recolhe, Cores recolhida sem botões, captura de
  cor), `vectorSpriteUi.test.tsx` (regressão do `shrink-0`; mount mudo + miniatura),
  `animationUi.test.tsx` (pixel), `rightColumnFit.test.ts` (puro: `pickPanelToCollapse` e
  `touchRecent`). Fora do escopo: tela estreita (`VectorPanelsDisclosure`), accordion no pixel,
  lembrar painéis entre sessões, reabrir ao crescer a janela, rolagem interna própria da
  Aparência (um `max-h` obrigaria o wrapper a encolher e recriaria o defeito; o caso raro de
  ~570 px com texto rola a coluna).
  **Full review do lote (04/09/2026, 3 revisores)**, corrigido no mesmo dia: (1) em CAPTURA de
  cor a Aparência (dona do botão Degradê, que a janela reabre focando) e as Cores (fonte da
  captura) não são vítimas (`colorPick` do escopo); (2) coluna sem layout (`clientHeight` 0) não
  é "estourou" (a régua desarma sem fechar nada); (3) a régua só arma quando o painel de fato
  abre (`!open[key]`, o mesmo guard do updater — armar num no-op deixaria a régua pendurada para
  o próximo recolher à mão); (4) o leitor de tela ouve quem a régua recolheu depois de um abrir
  DA CRIANÇA (`role=status` sr-only que monta VAZIO, `COPY.panel.autoCollapsed`: "Recolhi
  Camadas e Cores para tudo caber na tela."; o mount é mudo); (5) foco dentro do painel que vai
  recolher vai para o chevron dele (Safari não foca botão no toque: cairia no body); (6) a
  Prévia recolhida virou MINIATURA VIVA no cabeçalho (em 768 px ela nasce recolhida e a
  animação sumia e parava sem aviso); (7) `Panel` com disclosure: título inteiro abre/recolhe,
  recolhido esconde as `actions` (menu/lixeira/"+" das Cores agiam num corpo desmontado — a
  lixeira APAGAVA cor invisível) e mostra o `ariaLabel`; (8) degradê no pé das duas colunas
  (`useScrollMore`, irmão absoluto FORA do rolável para não entrar no `scrollHeight` da régua):
  com a barra escondida, no pixel em 768 px o painel de Cores fica inteiro abaixo da dobra e a
  única pista era um painel cortado; (9) as listas internas (Camadas/Cores dos dois editores)
  perderam o `overscroll-contain`, que impedia a roda de chegar à coluna quando a lista chegava
  ao fim; (10) `.pin-scroll-x` nas fileiras estreitas (`SpritePanelDisclosure` e
  `VectorPanelsDisclosure`): o `LayerPanel` `w-68` não encolhe mais e a barra clássica somaria
  17 px acima do palco. Aceitos e documentados: cruzar o breakpoint desmonta a coluna (tudo nasce
  de novo); recolher a Aparência leva os sub-painéis condicionais junto (fonte/alinhamento/
  cantos); o pixel segue sem chevrons (assimetria visível, decisão dela).

## Colisão por peça: sólido × plataforma (one-way) — lote MapperMate F2 (18/07)

`TilesetAsset`/`VectorTilesetAsset` ganharam **`platform: boolean[]`** paralelo a `solid`
(mutuamente exclusivos — sólido vence no conflito; `sanitizePintaAsset` impõe a exclusividade e
ausência → tudo falso, então asset antigo sanitiza sem plataforma). `tiles/tilesetOps.ts`:
`cycleCollision` (livre→sólido→plataforma→livre, substituiu `toggleSolid`) + `tileCollisionAt`;
add/duplicate/remove fazem splice/filter dos DOIS arrays. UI: `TileStrip` ciclo de 3 estados +
`TileCollisionBadge` (🧱 sólido vermelho / ⬆️ plataforma âmbar via `--color-pin-collision-platform`),
`TilemapEditor` overlay "Ver as colisões do mapa" (vermelho sólido / âmbar plataforma com faixa forte
no TOPO). **Cadeia de export** (`platform` OMITIDO quando vazio = payload byte-idêntico ao antigo):
`core/types.ts` (`PintaTilesetMeta`/`PintaTilemapMeta` + `platform?`), `export/studioGrid.ts`
(`tilesetPlatformList`), `export/studioBridge.ts` (`tilesetMetaFrom`/`tilemapMetaFrom` emitem só
quando não-vazio). O Estúdio re-sanitiza (`sanitizeTilesetMeta`/`sanitizeTilemapMeta` dedup contra
solid) e os runtimes game-2d + gk fazem o one-way (pisa por cima caindo, atravessa por baixo/subindo).

## Modelos prontos + importar imagem — lote MapperMate F3 (18/07)

**Modelos prontos ("Começar de um modelo")**: `templates/` — `art.ts` (`bitmapFromArt`/`cellsFromArt`,
mesmo dialeto do `bmp()` dos fixtures, que agora DELEGA aqui), `builders.ts` (monta assets pelas
fábricas + arte, ids frescos por chamada = cópia independente), `catalog.ts` (`PintaTemplate{id,
style,role,suggestedName,build()}` + `PINTA_TEMPLATES`), `data/*.ts` (8 modelos: herói/slime/moeda/
nave pixel-sprite, chao-de-grama tileset [tem 1 peça PLATAFORMA, vitrine do F2], fase-plataforma
mapa 20×15 2 camadas + tileset companheiro no MESMO build, fantasminha vetor, ceu-com-sol vetor).
`galleryStore.createFromTemplate` (orçamento de bytes c/ companheiros, `firstFreeName`, projectRef sanitizado em
TODOS, persiste na ordem do build = tileset antes do mapa). Wizard: 3º cartão "✨ Modelos prontos"
no passo de estilo → passo `template` (TemplatePicker, miniatura real por kind) → nome pré-preenchido;
bolinhas por ramo. Teste-guarda `catalog.test.ts` (todo build passa sanitize, células<tileCount, ids
frescos).

**Importar imagem ("Trazer uma foto")**: `import/` — `quantize.ts` PURO (`downscaleRGBA` box+alpha
premult, `resizeCover` cover+crop central, `sliceIndexedTiles` usa `ceil`, completa bordas com
transparência, dedupe+pula vazias+`tooMany`, `detectTileSize` = MENOR peça que cabe
no teto ⚠️ [maior daria 1 peça p/ imagem do tamanho de 1 tile]), `decodeImage.ts` BROWSER (ctx antes
do `createImageBitmap`, cap 2048, accept png/jpeg/webp — `null` no happy-dom). `ImportImageDialog`
(cenário `pixel-background` cover-crop OU peças `tileset` fatiado → entra por `galleryStore.
importAssets`). Imagem pequena ainda produz uma peça preenchida nas sobras; imagem sem nenhum
pixel visível mostra erro específico, usa Arcade na prévia e nunca anuncia "0 cores" nem importa
um tileset vazio. Botão "Trazer uma foto" no header da galeria.
⚠️ **Desde 26/08/2026 a QUANTIZAÇÃO da foto mudou de casa e de resultado**: o desenho importado
nasce com a `customPalette` PRÓPRIA da foto (`quantizeToPhotoPalette` em
`import/paletteFromImage.ts`, via `core/quantizeFrames.ts`, ≤15 cores + transparente, ZERO extras)
— ver §"Correções do uso real (26/08/2026)". O quantizador antigo sem consumidor foi removido.

## Camada da frente + jogar meu mapa — lote MapperMate F4 (18/07)

**Camada "da frente" (F)**: `TilemapLayer` ganhou **`front?: boolean`** (saneado em
`sanitizePintaAsset` — `...(l.front === true ? { front: true } : {})`, ausente = fundo). Camada da
frente = desenhada POR CIMA do jogador (copa de árvore, telhado). `tiles/tilemapOps.ts`:
`flattenLayers(tilemap, include?)` virou genérico com predicado + `flattenBackground` (`l.front !==
true`), `flattenFront` (`l.front === true`), `hasFrontLayer` (tem camada front visível não-vazia),
`toggleLayerFront`. `export/studioGrid.ts` (`tilemapToStudioGrid(tilemap, include?)`) e
`export/studioBridge.ts` (`tilemapMetaFrom(tilemap, tileset, sheet, include?)`) aceitam o predicado:
o payload leva `tilemap` (só fundo, `l.front !== true`) + **`tilemapFront`** (só frente, OMITIDO
quando não há frente = retrocompat byte-idêntico). UI: `TilemapEditor` painel de camadas ganhou o
botão "camada da frente" (ícone `BringToFront`) + selo "frente" no nome.

**"Jogar meu mapa" (C)**: `PintaHostAdapter` ganhou **`sendGameToStudio?(asset)`** e
`PintaExportedAsset` ganhou `tilemapFront?`. O `EditorScreen` mostra o botão "Jogar meu mapa" só em
`kind === 'tilemap'` E com o callback presente (`handlePlayMap`: exporta, guarda o teto de folha
`180_000` = o `MAX_TILEMAP_SHEET_CHARS` do studio, chama o adapter com `tilemap` + `tilemapFront`).
Quem MONTA o jogo é o **Estúdio** (`@sistemazero/studio` → `buildTilemapGameProject`, ver o CLAUDE.md
de lá); o kids (`pinta-client`) liga o callback só com o Estúdio Completo. QA browser: marcar
"Decoração" como frente → payload separa fundo (sem a peça 5) e frente (só a peça 5), zero erro no
console. ⚠️ **Follow-up adiado:** o dropdown 'frente' do bloco `sz_gk_draw_tilemap` na extensão gk
(desamarrar de `solid`) NÃO entrou — evitei tocar os arquivos do WIP concorrente da gk.

## Camadas de OBJETOS + peças POR CAMADA no mapa (10/2026)

Contexto: a plataforma deixa de aceitar arquivos Tiled/TMX, então o mapa inteiro tem de nascer no
Pinta — inclusive o que não é peça (onde o jogador começa, inimigos, portas, áreas de colisão).

- **Modelo** (`core/project.ts`): `TilemapLayer = TilemapTileLayer | TilemapObjectLayer`.
  - Camada de PEÇAS: a de sempre + `tilesetId?` (as peças DELA). ⭐ `kind?: 'tiles'` e `tilesetId?`
    são OPCIONAIS de propósito: o sanitize OMITE os dois na forma canônica (o `tilesetId` igual ao
    do mapa também some), então todo mapa antigo atravessa o round-trip **byte a byte**. Leia sempre
    por `tileLayerTilesetId(map, layer)`; `tilemapTilesetIds(map)` lista todas (a padrão primeiro).
  - Camada de OBJETOS: `{kind: 'objects', id, name, visible, objects}`; objeto =
    `{id, name, type, x, y, width, height, properties}` em PIXELS DO MAPA (largura e altura 0 =
    PONTO). `properties`: `string | number | boolean`, chave em `OBJECT_PROPERTY_KEY_PATTERN`
    (começa com letra; `normalizeObjectPropertyKey` é o da UI). As duas variantes têm as chaves da
    outra como `never` opcional (`cells?: never` etc.): ler `layer.front` na união dá `undefined`,
    escrever uma camada de objetos com células não compila.
  - Tetos (`PINTA_LIMITS`): 8 camadas (peças + objetos somados; era 4), 512 objetos por camada,
    16 propriedades, chave ≤ 32, texto ≤ 200, nome/tipo ≤ 48, coordenada ≤ `maxObjectCoord`
    (128 × 48). O sanitize DESCARTA objeto sem id ou com medida não numérica, propriedade de tipo
    desconhecido e camada de `kind` desconhecido; arredonda/corta o resto. Mapa sem NENHUMA camada
    de peças é descartado (e `removeLayer` não tira a última).
  - ⚠️ **O sanitize não sabe o tamanho da peça** (ele vê um asset só). A regra "toda peça do mapa
    tem o MESMO estilo e o mesmo `tileSize` das peças padrão" (`isCompatibleMapTileset`) é imposta
    por quem conhece os tilesets: `setLayerTileset` recusa (mesmo asset), `collectMapTilesets`/
    `resolveMapTilesets` (`tiles/mapTilesets.ts`) deixam o incompatível de fora (a camada dele não
    aparece; nunca é desenhada com as peças erradas) e `buildTilemap` LANÇA.
- **Ops puras**: `tiles/tilemapOps.ts` (`addObjectLayer`, `setLayerTileset`, `flattenWithTilesets` —
  o achatado que diz de QUAL tileset veio cada peça —, `topTileAt`, `usesMapTileset`, `growTilemap`
  com `tileSize` empurra os objetos) e `tiles/mapObjects.ts` (criar/mudar/apagar objeto,
  propriedades com recusa tipada, hit-test, encaixe). ⭐ `remapTilemapCells(map, change, tilesetId)`:
  inserir/apagar peça renumera SÓ as camadas daquele tileset (o `TileStrip` passa o id).
- **Desenho**: os renderizadores recebem `MapTilesets` (UM tileset, como sempre, ou a lista). Pixel
  pinta cada célula com a paleta do tileset dela (`composeSheetPngDataUrl` aceita `colors` por
  célula); vetor mantém `tile-<i>` para as peças padrão (markup de mapa antigo igual) e usa
  `tile-<s>-<i>` para as outras. Miniatura da galeria, ZIP, ExportDialog, biblioteca do Estúdio e a
  miniatura da ponte passam TODAS as peças.
- **`.pinta.json` v2** (`export/projectJson.ts`): só sai v2 quando algum desenho PRECISA
  (`tilemapNeedsV2`: objeto ou peça por camada); o resto continua v1 byte a byte (cloud, hashes da
  imagem derivada e versões antigas do Pinta não percebem nada). O import lê 1 e 2 e recusa o resto.
  As duas versões têm um dígito: o cabeçalho mede o mesmo (o medidor incremental conta com isso).
  `assetBundleToJson` leva todas as peças do mapa; `isTilemapBundle` reconhece o pacote (restauro
  atômico). `galleryStore.importAssets` religa o padrão E cada camada (`remapTilemapTilesetIds`);
  `remove` recusa apagar peças usadas por QUALQUER camada; o pack por seleção leva todas.
- **Fronteira com o Estúdio** (decisão: os runtimes JS continuam como estão): o `PintaTilemapMeta`
  segue sendo de UM tileset, o padrão do mapa. `tilemapToStudioGrid` (grade colável, `.grade.txt`,
  meta da ponte, `frontGrid`, `tilemapFront`) leva só as camadas dessas peças; as de outras peças
  e os objetos aparecem na miniatura e no `.pinta-tilemap.json`. A imagem derivada PLANA do
  Estúdio (`selection.kind: 'tilemap'`) idem, com UMA dependência; o `kind: 'map'` (pygame) leva
  todas as peças e os objetos — ver a seção logo abaixo.
- **`.pinta-tilemap.json` v2** (`export/studioGrid.ts`): os campos antigos ficam (`tileSize`, `cols`,
  `rows`, `grid`, `solid`, `platform` = peças padrão) + `format: 'pinta-tilemap'`, `version: 2`,
  `tilesets: [{name, tileSize, columns, tileCount, solid[], platform[]}]` (padrão primeiro) e, por
  camada, `type: 'tiles'` (`name`, `visible`, `front` — antes se perdia —, `tileset` = índice em
  `tilesets` ou `null`, `cells`) ou `type: 'objects'` (`name`, `visible`, `objects`).
- **Editor** (`TilemapEditor`): uma folha por tileset (`sheetsRef`, refeita só quando AQUELE muda;
  carregamento vetorial cancelado esquece a entrada para recomeçar). Painel de camadas: "Nova
  camada" (peças) e "Nova camada de objetos"; a camada de peças ativa mostra "Peças desta camada"
  quando há outras compatíveis. A caixa troca com o TIPO da camada ativa (`MAP_TOOLS[].modes`;
  `object-select`/`object-point`/`object-rect`, V/O/R, mais a Mão e "Encaixar os objetos na
  grade"). Os objetos moram num `<svg>` por cima do canvas (`MapObjectsOverlay`, `viewBox` em
  pixels do mapa, hit-test por CONTA), tocável só na camada de objetos com ferramenta de objeto;
  `replace` no arrasto + `commitGesture` = um desfazer por gesto. Encaixe: canto de área na linha da
  grade, ponto no MEIO da peça. `MapObjectPanel`: lista (o caminho do teclado) + nome, tipo, X/Y,
  largura/altura e propriedades (texto / número / sim ou não); texto e número gravam ao sair do
  campo ou no Enter (Esc devolve), para não criar um desfazer por letra. Delete apaga o objeto.
- **Por código** (`@sistemazero/pinta/assets`): `buildTilemap({name, tileset, tilesets?, cols?,
  rows?, layers, objectUnits?})` com `LayerSpec` (peças: `rows` em arte ou `cells`, `tileset`,
  `front`) e `ObjectLayerSpec` (`kind: 'objects'`, `objects` com `x/y/width/height` em pixels ou
  em peças). LANÇA no erro de autoria e confere que o mapa sobrevive inteiro ao sanitize.
- **Ficou de fora**: ícone de sprite no objeto (`spriteAssetId`) — pede seletor de desenho no painel
  e miniatura no palco; misturar peças pixel e vetor no mesmo mapa; desenhar as camadas de outras
  peças no "Jogar meu mapa"/runtimes JS.
- Testes: `tiles/mapObjects.test.ts` (sanitize, tetos, propriedades, ops, renumerar por tileset,
  wire, v1/v2, pacote, `.pinta-tilemap.json`, SVG e minimapa com várias peças),
  `templates/builders.test.ts`, `components/editor/mapObjectsUi.test.tsx` (camada, ponto, área,
  propriedades, Delete, peças por camada), mais casos em `galleryStore.test.ts`,
  `gallerySelection.test.ts` e `studioBridge.test.ts`. Helper de teste: `tileLayerAt(map, i)`
  (`testing/fixtures.ts`).

**Review da integração com o Estúdio (25/10/2026), o que mudou aqui:**
- ⚠️ **A camada sem as peças dela NÃO tapa a de baixo** (`DrawableTile`, 3º parâmetro de
  `flattenWithTilesets` e 5º de `topTileAt`/`flattenCellAt`; o filtro sai de `drawableMapTile`
  sobre o `resolveMapTilesets`, ou de `drawableIn` com as peças que o editor achou). O achatado
  decidia quem vencia a célula ANTES de saber se o tileset existia: a camada cujas peças sumiram
  (ou são de outro tamanho) ficava em branco por cima do chão no editor, no PNG/miniatura, no SVG
  e no minimapa, enquanto o atlas `map` do pygame omite a camada. Agora só vence a peça que um
  tileset achado TEM (a casa que aponta para peça inexistente também não tapa, como o -1 do
  atlas). Sem o filtro, a regra antiga (export de grade, que só leva as peças padrão).
- **O rascunho do painel não se perde** (`CommitInput` do `MapObjectPanel`): tocar outro objeto
  no mapa trocava a seleção no `pointerdown`, antes do blur, e o `key={selected.id}` remontava os
  campos sem gravar. O `MapObjectsOverlay` tira o foco do campo ANTES de ler o asset do gesto (o
  blur grava de forma síncrona, e o `commitGesture(base)` não engole a edição), e o campo que
  desmonta com rascunho pendente grava na desmontagem. Texto igual = nada gravado (nenhum
  desfazer vazio). `setObjectProperty` ignora mudar/renomear uma chave que já saiu (o rascunho da
  linha apagada não a ressuscita).
- **O campo mostra o valor GRAVADO**: depois de gravar, o recusado (chave repetida/inválida,
  número ilegível) volta ao de antes e o aceito chega pelo `value` (`useLayoutEffect`, sem um
  quadro do velho).
- **Delete/Backspace respeitam as janelas do Pinta** (`isPintaModalOpen`), como os outros atalhos.
- Testes: `mapObjectsUi.test.tsx` (rascunho com e sem foco, sem desfazer vazio, Delete com
  janela, chave recusada) e o caso "a camada sem as peças dela" de `mapObjects.test.ts`.

**M3: proteção implementada (17/11/2026).** A nuvem declara a versão por tipo com
`pintaWriteFormatVersion`; leitura, conflito e remoção preservam versões futuras. O cliente
completo declara 3 e recusa leituras acima disso. O servidor barra a regravação por clientes
anteriores, inclusive a implementação parcial que declarava 2. A galeria apresenta atualização
quando encontra formato futuro. Testes e limites de homologação: `docs/pinta-cenarios/`.
A proteção depende da ordem de publicação leitor → gravador. Uma aba antiga no mesmo aparelho
não pode ser corrigida localmente pelo bundle novo; a nuvem conserva a cópia íntegra. Envios
em aula não têm trava de formato; mapas continuam fora dos tipos oferecidos na autoria.

## PNG com os dados do Pinta dentro, para o pygame (10/2026)

Projetos Python com `python-pygame@1.0.0` trazem o desenho INTEIRO, com os dados num `iTXt` do
próprio PNG; o leitor é o `pinta.py` do Estúdio (`carregar_sprite`/`carregar_pecas`/`carregar_mapa`).

- **Receita** (`@sistemazero/core/studio/pinta-image`): `selection.kind` ganhou `spritesheet`
  (sprite pixel/vetor), `tileset` (folha inteira) e `map` (atlas de todas as peças do mapa + camadas
  + objetos). Sempre PNG (`output: 'svg'` recusado). Dependências: `map` = TODAS as peças usadas
  (1..8, a padrão primeiro), `tilemap` segue com exatamente 1, o resto 0
  (`pintaImageDependencyRule`). As chaves das receitas antigas não mudaram.
- **Geometria por construção**: `export/portableImageData.ts` (puro) usa `packAnimationsGeometry` e
  `tilesetGridGeometry`; o atlas empilha as folhas (padrão primeiro, depois `tilemapTilesetIds`),
  alinhadas à esquerda. Todo número do JSON é em pixels da SAÍDA (× `scale`); quadro/peça com
  fração de pixel na saída é recusado ("Escolha outra escala"). Camada de peças sem tileset (ou
  incompatível) sai do JSON, casa que aponta para peça inexistente vira -1, e a `hitbox` é a do
  `spriteHitbox` (`null` = quadro inteiro).
- **O bloco** (`export/pngText.ts`): `iTXt` logo depois do IHDR (offset 33): `pinta` + NUL + flag 1
  + método 0 + idioma vazio + NUL + traduzida vazia + NUL + zlib(JSON UTF-8), comprimido pelo
  fflate (determinístico: mesma entrada, mesmos bytes, mesma SHA). `pngCrc32` é o único CRC do
  pacote (o `readPngDimensions` também o usa). O pacote só ESCREVE o bloco: o leitor (espelho do
  `ler_dados` do `pinta.py`) mora no `portableImageData.test.ts` (era `readPngITxt`, exportado só
  para o teste e descomprimindo sem teto).
- **Captura**: `capturePintaAssetForImage` lê o mapa e TODAS as peças numa transação só
  (`tilesets`, compatíveis, padrão primeiro; `tileset` segue sendo o padrão). Camada que troca de
  peças entre as leituras = `source-changed`. `inspectImageForStudio(id, { selection })`: com
  `map` a provenance lista todas as peças; sem o campo, a resposta histórica (só a padrão).
- **Resumo da galeria**: `imageSelection.sheet` (tamanho da folha/atlas em pixels do desenho) em
  `frame`, `tile` e `tilemap` diz ao Estúdio que o desenho oferece o modo novo.
- Testes: `export/portableImageData.test.ts` (decodifica o PNG, lê o iTXt, bytes crus, atlas com
  várias peças, objetos, determinismo, limites) e o bloco "tileset per layer" de
  `portableImageCapture.test.ts`.

## Full review (correções) — 18/07/2026

Auditoria multi-agente (correção/segurança/desempenho/a11y, lente infantil) com foco no lote
MapperMate F1–F4. **Segurança: NADA acionável** (raster via Blob→Image, não innerHTML; cores
validadas por `sanitizeFill`; dados 100% locais no IndexedDB). 6 achados corrigidos; verde no
typecheck+test(344)+biome do pinta e no studio (`tilemapGame` 6/0). QA browser real (:5199).

- **[ALTA — regressão do F4] Camada da frente sumia no "Usar no Estúdio":** o `studioBridge.ts`
  passou (no F4) a montar `tilemap` só com o FUNDO (`l.front !== true`), e o `handleSendToStudio`
  repassa esse meta ao `savePersonalAsset` ("Meus desenhos") → um mapa com camada "da frente"
  PERDIA a decoração da grade que o bloco "Criar mapa do meu desenho" lê (sobrevivia só na
  miniatura). **Fix:** o campo `tilemap` do payload voltou a ser o mapa COMPLETO (todas as camadas
  visíveis); `tilemapFront` (só-frente) permanece p/ o passe "por cima do jogador" do jogo. O
  `buildTilemapGameProject` desenha `tilemap` (base) + `tilemapFront` (topo): peça de frente nos dois
  passes = oclusão idêntica, colisão inalterada (frente = decoração não-sólida). QA browser: "Usar no
  Estúdio" num mapa com "Decoração" marcada frente → a grade INCLUI a peça 5.
- **[MÉDIA — a11y ≥44px]** `TilePicker` (X de limpar carimbo 36→44px) e `AnimationDetails` (botões do
  segmentado 40→44px).
- **[MÉDIA — a11y] Trap de Tab do `Dialog` escapava p/ o fundo:** o `Dialog` renderiza INLINE (sem
  `inert`/portal); quando o foco caía no `<body>` (um botão de passo do wizard desmonta ao avançar),
  o Tab ia p/ a galeria de fundo. **Fix:** se o `activeElement` NÃO está dentro do card, o Tab é
  redirecionado p/ o 1º focável do modal (Shift→último). QA browser: foco no body + Tab → volta p/ o
  "Fechar" do modal (não escapa).
- **[BAIXA] `handlePlayMap` sem o teto de 800k do `dataUrl`:** paridade com o `handleSendToStudio`
  (a miniatura é capada em 512px, mas o guarda dá a mensagem gentil).
- **[BAIXA] Load da galeria não isolava registro corrompido:** `persistence.ts` (`listAllAssets`/
  `loadAssetById`) ganhou `safeSanitize` (try/catch por registro) — uma regressão futura que faça o
  sanitize lançar em UM registro não derruba a galeria inteira (paridade com o import `.pinta.json`).

**A heurística plataforma×top-down do jogo** também foi refinada, mas o fix vive no studio
(`projects/tilemapGame.ts`) — ver o CLAUDE.md de lá.

## Backlog sweep — 18/07/2026 (limpou o "documentado/não corrigido")

- **⭐ Transação de undo CROSS-ASSET (o maior):** editar peça do tileset (add/duplicate/remove)
  remapeia as células dos MAPAS dependentes; antes isso ia direto p/ a galeria+disco FORA do undo do
  tileset → desfazer dessincronizava os mapas. Agora o `editorStore` guarda snapshot COMPOSTO
  `{asset, linkedMaps}`: **`commitLinked(next, {before, after})`** grava o tileset E os mapas na MESMA
  entrada; `undo`/`redo` restauram/reaplicam os mapas em `linkedAssets`. A galeria NÃO recebe a
  revisão viva: depois do `setMany` confirmar, `onSaved` publica principal+ligados num único
  `absorbMany`. `commit`/`replace`/`commitGesture`
  carregam o `linkedMaps` corrente adiante (edição comum não toca mapas) → ZERO regressão nos editores
  sprite/mapa/vetor (nunca chamam commitLinked). ⚠️ a história é POR SESSÃO de editor (fechar perde o
  undo — o remap fica persistido). QA browser: remover peça → grade do mapa remapeia; remover+desfazer
  na mesma sessão → mapa volta idêntico.
- **importAssets** não orfana o mapa se o persist do tileset falhar (Set `persistedIds`).
- **Autosave** sem duplo-persist: `saveNow` usa `while (saving)` (não `if`).
- **i18n:** ~16 literais soltos → `COPY.a11y` (aria-labels + `Cor/Quadro/Passo/Abrir/quadro` +
  defaults de modelo `Chão`/`Camada`/`animação`). `core/project.ts` e `tiles/tilemapOps.ts` passaram a
  importar `COPY` (é módulo de constantes, sem ciclo de runtime).
- **Dead-click** do `createFromTemplate` (`!primary` seta `mutateError` + `GalleryScreen` com toast de
  fallback). **Packers** de tileset compartilham `tiles/packGeometry.ts tilesetGridGeometry(count)`.
  **Sanitize** coage `number[]`→`Uint8Array`/`Int16Array` (registro sem o typed array do clone/JSON).
- Gancho de teste novo: `testing/idbMock.ts setIdbWriteGuard(fn)` (faz o `set` lançar p/ testar
  caminhos de erro). **Não-mudança (por-design/inalcançável):** colisão de id de gradiente na folha
  (frames.ts regenera ids), gap de migração de kind (exaustivo/test-guarded), borda "tudo-frente"
  (resolvida pelo `tilemap` completo do full review).

**gk camada "frente" (fatia vertical):** `PintaTilemapMeta` ganhou **`frontGrid?: string`** (grade SÓ
das camadas de frente); `tilemapMetaFrom` a emite no meta COMPLETO quando `hasFrontLayer` (o
`tilemapFront` filtrado NÃO repete). O Estúdio (gk) desenha essa grade "por cima" — ver o CLAUDE.md do
studio.

## Ponte de MÃO DUPLA com o Estúdio (08/2026)

Antes, ajustar um desenho que já estava no jogo era: voltar ao Pinta, achar, editar, "Usar no
Estúdio" de novo, voltar, re-adicionar, apagar o velho. Agora o Estúdio tem um botão **"Editar"**
nos desenhos vindos daqui e o desenho salvo **se atualiza sozinho nos jogos**.

- **`initialAssetId?: string`** — abre DIRETO um desenho da galeria, 1× no mount. O kids preenche a
  partir de `/pinta?desenho=<id>` (query string, não `sessionStorage`: o botão do Estúdio abre a aba
  com `noopener` e `sessionStorage` não atravessa). ⚠️ Aplicado só DEPOIS de `gallery.loaded`, num
  componente próprio (`InitialAssetOpener` no `PintaApp`): o `EditorScreen` resolve o asset num
  inicializador de `useState` e volta p/ a galeria quando não acha — abrir cedo faria o link parecer
  quebrado. Id inexistente → galeria + toast `COPY.gallery.drawingGone`.
- **`resyncToStudio?(asset) → {updated}`** — reenvia ao PARAR de desenhar (debounce
  de 1,5s em `useStudioResync`, + flush no `visibilitychange`→hidden e no `pagehide`,
  p/ a biblioteca já estar em dia quando ela troca de aba). Gatilho = identidade de **`savedAsset`**,
  atualizada somente depois da persistência confirmar; revisão em `dirty/error` nunca atravessa a
  ponte. Devolvendo `updated`, o cabeçalho mostra "Atualizado no Estúdio" — a ÚNICA confirmação
  visível (do lado do Estúdio a troca é silenciosa, decisão da usuária).
- ⚠️ **Abrir NÃO reenvia, só editar** — a trava compara a IDENTIDADE do asset com a do 1º render.
  Um booleano "já montei" NÃO serve: em StrictMode o React monta → limpa → monta, a 2ª montagem
  passava e o desenho era reenviado só por ter sido aberto (visto no playground).
- ⚠️ **Quem decide se há o que atualizar é o HOST**, não o Pinta: o `pinta-client` do kids só reemite
  quando `getPersonalAsset(id)` já existe. Sem essa guarda, todo rascunho cairia na biblioteca do
  Estúdio sozinho e o "Usar no Estúdio" deixaria de ser a decisão explícita que é.
- ⚠️ **Sair do editor NÃO pode engolir o reenvio**: `useStudioResync` alimenta uma fila
  single-flight (`latestTaskQueue`) que serializa chamadas e mantém apenas o snapshot pendente mais
  recente. Desmontar flusha a fila; respostas antigas nunca sobrescrevem o estado de uma edição
  mais nova e toda rejeição é capturada.

O outro lado (sincronia para dentro dos projetos, o botão, o marcador cross-aba) vive no studio —
ver `packages/studio/CLAUDE.md` §"Editar o desenho".

## A CAIXA DE COLISÃO sai do desenho (08/2026)

O relato dela: no Pinta o personagem só podia ser um QUADRADO, então uma nave de 128x32 vinha num
quadro 128x128 com 96px de vazio, e no Estúdio esse vazio **encostava sem encostar**. O pedido tinha
três partes; as duas primeiras estão feitas (a terceira, um bloco explícito de hitbox, ficou de fora
de propósito — ver §"Fora de escopo" no studio).

1. **Quadro NÃO-quadrado** (a raiz): largura e altura separadas na fábrica, no assistente e no
   redimensionar. ⚠️⚠️ A fábrica declarava `frameWidth: 128, frameHeight: 32` mas chamava
   `createBitmap(size, size)` — o `sanitizePintaAsset` DESCARTAVA o asset inteiro, sem uma linha de
   erro, e o desenho sumia da galeria. Bitmap e quadro andam juntos, sempre.
2. **`export/spriteHitbox.ts`**: mede onde de fato tem pixel (ou forma visível) e manda a caixa no
   `sprite` da ponte. O Estúdio aplica sozinho, sem bloco nenhum.

⭐ Três decisões que fazem isso funcionar, e cada uma tem uma rede:

- **UNIÃO de todos os quadros**, nunca por quadro. Caixa por quadro pulsaria com a animação: o braço
  estica no golpe e a colisão muda sozinha. ⚠️ O teste usa um par ASSIMÉTRICO (o golpe vai para a
  esquerda num quadro e para a direita no outro) porque um par que cresce só para um lado passaria
  também com "o último quadro vence".
- **FRAÇÃO do quadro (0..1)**, nunca pixels: o mesmo desenho entra no jogo em qualquer tamanho.
- **Arte que preenche o quadro OMITE a chave** — quem já usava o quadro inteiro continua com payload
  byte-idêntico e comportamento idêntico. A caixa só aparece quando de fato aperta.

⚠️ **Camada escondida não conta** (achata pelo `flattenCels`, igual ao export): a colisão segue o
que se vê.

⚠️⚠️ **`shapeBounds` IGNORA a rotação, e o `svg.ts:89` a RENDERIZA** (`rotate()` ao redor do
centro). Para o editor a aproximação serve — a alça fica perto da forma —, e todos os consumidores
dela são de UI. Colisão é outra coisa: uma espada girada 45 graus ficava com caixa ~30% menor que o
desenho e o golpe passava por dentro do inimigo. Por isso o `giradaAoRedorDoCentro` mora AQUI e não
no `shapeBounds`: mexer lá moveria as alças de seleção do editor inteiro.

⚠️ **Redimensionar tem que mover as FORMAS junto**, não só o quadro. O `<svg>` aninhado já clipa,
então mudar `frameWidth`/`frameHeight` bastava para a correção — mas o pixel, no MESMO diálogo,
centraliza a arte. Medido no full review: 32→128 deixava a forma em x=8 com o quadro novo centrado
em 64, ou seja, o desenho pulava para o canto. Vale para o sprite E para o fundo vetorial.

O outro lado (sanitize, cano do preview, runtime e a regra de quem vence) vive no studio — ver
`packages/studio/CLAUDE.md` §"A caixa de colisão vem do desenho".

## Backup e restauro simétricos (15/08/2026)

`Baixar tudo` gera `meus-desenhos-pinta.zip` com os arquivos de uso e o backup canônico
`galeria.pinta.json` na raiz. `Trazer de volta` aceita esse ZIP DIRETO ou um `.pinta.json` solto.
No ZIP, `export/backupFile.ts` lê por faixas o EOCD, o diretório central, o cabeçalho local e SÓ os
bytes da entrada canônica; PNGs, SVGs e receitas nunca entram na memória. O descompactador `fflate`
só é importado dinamicamente quando a entrada usa deflate. O nome da entrada vive em
`export/backupFormat.ts`, compartilhado por escrita e leitura. O JSON descompactado é limitado a
32 MiB; ZIP inválido, criptografado, ZIP64, sem a entrada, com entrada duplicada ou acima do teto é
recusado com motivo próprio. Enquanto lê/descompacta/persiste, o botão fica desabilitado, com texto
de andamento e `aria-busy`.

O `ExportDialog` também baixa `desenho.pinta.json`. Quase todo asset viaja sozinho; TILEMAP leva o
tileset apontado por `tilesetId`, primeiro no array, e recusa o download se as peças sumiram.
`galleryStore.importAssets` cria ids e nomes novos e religa o par. ⚠️ Esse caminho usa
`assetBundleToJson`; o `assetToJson` público continua serializando UM asset com identidade
preservada, pois o bloco de aula depende desse contrato para retomar o mesmo desenho.
O par TILEMAP + tileset é restaurado com `{atomic: true}`: quota, nome ou persistência falhou, não
publica nenhuma metade. Mapa sem o tileset no mesmo arquivo nem já existente na galeria é recusado;
o restauro completo continua parcial para desenhos independentes, mas nunca cria mapa órfão.

## Bloco de aula: `@sistemazero/pinta/lesson` (Fase 1, 15/08/2026)

Pedido dela: "hoje a aula tem o bloco de Estúdio; quero o mesmo com o Pinta — eu já configuro o
tipo e o tamanho, abre no editor com o projeto criado, e a criança envia a atividade para o
professor". Esta é a **Fase 1**: abrir a API do pacote. O bloco em si (members + member-shell +
admin + kids) é a Fase 2.

O Estúdio nasceu embarcável (13 subpaths, `initialProject`, persistência injetável, `onChange`,
ref). O Pinta tinha 3 subpaths e `PintaApp({adapter})` — lia tudo do IndexedDB do perfil no mount
e **o host nunca via o desenho**. As quatro peças que faltavam:

### `assetToJson` / `assetFromJson` (`export/assetJson.ts`)

Embrulham o `galleryToPintaJson`/`importPintaJson`, que já faziam round-trip fiel. ⚠️ **Preservam
id e nome** — quem troca a identidade é o `galleryStore.importAssets`, de propósito ("import nunca
sobrescreve"), e por isso este caminho **não passa por ele**. Sem essa preservação, reabrir o bloco
criaria uma cópia a cada abertura em vez de retomar de onde parou. O arquivo é um `.pinta.json` de
UM desenho, no mesmo envelope do ZIP: baixar no bloco e importar no Pinta completo funciona sem
ponte nova.

### Curadoria da CAIXA DE FERRAMENTAS (`core/toolCuration.ts` + `adapter.allowTools`)

"A tela da criança não pode vir cheia." É o `allowBlocks` do Estúdio aplicado à caixa: lista
NÃO-VAZIA mostra só aqueles ids, ausente ou vazia mostra tudo (o Pinta solto nunca cura).

- ⭐ **Um id, três editores.** Pixel, vetor e mapa compartilham vários ids (`select`, `line`,
  `rect`, `ellipse`, `picker`, `pan`), então um preset é UMA lista e cada caixa a intersecta com o
  próprio catálogo; id desconhecido é ignorado. É o que deixa "Só o essencial" significar a coisa
  certa nos três sem três listas para drifar.
- ⭐ **A curadoria alcança a caixa INTEIRA**, não só o que é selecionável: alternadores (`mirror`,
  `mirrorV`, `grid`, `filled`) e ações do quadro (`flipH`, `flipV`, `rotate`, `clear`) têm id
  igual. Quem pede "sem tralha" está olhando a caixa toda.
- ⚠️ **Ferramenta ativa cortada é ESTADO IMPOSSÍVEL** (selecionada e fora da tela): `toolFallback`
  cai na 1ª permitida, nos três editores. De quebra, o atalho de teclado não alcança mais uma
  ferramenta escondida — ela volta sozinha.
- ⚠️ **`fit` ("Ajustar", só no vetor) está nos DOIS presets**: é o único item da caixa que mexe só
  na VISTA, e quem aproximou demais pela rolagem precisa do caminho de volta. Já `insertAsset`
  ("trazer um desenho da galeria") fica FORA dos presets: numa aula o desenho é isolado da galeria
  pessoal.
- Grupo vazio some junto com o divisor dele — senão a caixa curada fica com traços separando nada.
- ⚠️ Curar ferramenta **não** é curar painel. Camadas/Cores/Prévia/Aparência mexem no layout das
  colunas (calibrado) e saem por `features`, não por lista.

### Persistência injetável + `onChange`

- `createGalleryStore(persistence?)` e `PintaApp({persistence})`. ⚠️⚠️ **O vazamento real estava no
  EDITOR**, não na galeria: o `EditorScreen` chamava o `persistAssets` de MÓDULO, que vai direto ao
  IndexedDB do perfil e furaria qualquer armazenamento injetado. Hoje ele lê do contexto.
- `state/memoryPersistence.ts` = o `'none'`. ⭐ Ela existe para que "não guardar no navegador" NÃO
  vire "salvamento desligado": o autosave roda, `savedAsset` avança, o selo "Salvo" aparece e o
  `onChange` dispara — é assim que o host salva no backend. Arrancar a persistência cortaria o fio
  em silêncio e o desenho nunca chegaria ao professor.
- ⚠️ **Abrir NÃO dispara `onChange`, só editar** — a trava é a IDENTIDADE do `savedAsset`, nunca um
  booleano "já montei": em StrictMode o React monta → limpa → monta, e a 2ª montagem passaria. É a
  mesma lição do reenvio ao Estúdio.

### `<PintaLesson>` + `PintaHandle` (`src/lesson/`)

Um desenho só, sem galeria atrás. O `initialAssetId` do `PintaApp` não servia: é só um empurrão no
mount, com pisca de galeria, com o voltar sempre presente, e um id inexistente despeja a criança na
galeria inteira do perfil.

- **Moldura restrita por default** (`PintaLessonChrome` no appContext): sem botão voltar (não há
  para onde), sem mudar o tamanho (é escolha do professor) e sem "Baixar" (o bloco tem o download
  dele). `features={{resize, export}}` religa.
- ⚠️⚠️ **A semeadura é CONDICIONAL**: se o armazenamento já conhece o id, o que está lá é o que a
  criança desenhou. Semear incondicionalmente apagaria a aula dela a cada reabertura — o bloco
  remonta com o mesmo `initialAsset` toda vez. Mesma ordem de seed do bloco do Estúdio.
- **`PintaHandle`** (`getAsset`/`save`/`replaceAsset`): o editor se anuncia pelo
  `context.onEditorReady`. ⚠️ `replaceAsset` **recusa id diferente** — o editor é montado POR ID, e
  trocar a identidade por baixo dele deixaria a galeria apontando para um desenho que não existe.
- ⚠️ **`persistence: 'local'` grava na galeria do PERFIL** e fura o isolamento entre o desenho da
  aula e os pessoais. Existe para playground/uso solto; o bloco usa `'none'` ou adapter próprio.
- **Não há `onSave`** (o plano previa, espelhando o Estúdio): lá existe uma ação explícita de
  salvar, aqui o salvamento é automático e `onSave` seria um segundo nome do `onChange`. Quem quer
  salvar na hora chama `handle.save()` e recebe o resultado.
- **`core/newAsset.ts`** tirou `createAsset`/`NewAssetInput` do `galleryStore`: são PUROS e têm
  consumidor fora do navegador (o admin pré-cria, o servidor valida na borda), e puxar a store
  arrastaria zustand + IndexedDB para dentro de um serviço Bun.

### Fase 2 — o bloco ponta a ponta (15/08/2026)

O bloco existe: `members` (enum `pinta` na migration `0065`, gate `PINTA_GATE_NOT_SUBMITTED`,
`pintaState`, rotas `pinta-submission`), `member-shell` (`PintaBlockView`), `community-kids` +
`community` (renderizadores) e `admin` (autoria + viewer da entrega). Contratos e armadilhas de
cada lado vivem no CLAUDE.md do pacote respectivo. O que é DAQUI:

- **`PINTA_LESSON_ASSET_OPTIONS` + `createLessonAsset`** (`core/newAsset.ts`, exportados em
  `/assets`): os tamanhos que a AUTORIA de uma aula oferece. ⚠️ Param em **256** no cenário
  porque o desenho ATRAVESSA a borda (teto de 2 MB do gateway): 512x512 com 4 camadas chega a
  2,6 M chars no pior caso e a criança desenharia sem conseguir enviar. Telas maiores seguem no
  Pinta solto, onde nada trafega.
- **`PINTA_ASSET_KINDS` + `isPintaAssetLike`** (`core/project.ts`): os 7 tipos em RUNTIME. O
  admin distingue a entrega de desenho da de Estúdio por aqui — as duas moram na MESMA tabela e
  a linha não carrega o kind do bloco. Sem isso, seriam três cópias da mesma lista.
- **`createPintaPersistence({namespace})`**: banco próprio, ignorando o namespace global. É o
  que dá ao bloco um rascunho por bloco+perfil sem tocar a galeria pessoal da criança.
- **`assets/members-conformance.test.ts`**: o `members` copia os 7 tipos (não pode depender deste
  pacote — é um serviço Bun e a dep arrastaria lucide-react + o peer de React). O teste mora AQUI
  e lê o domínio dele por caminho relativo, porque só este lado consegue importar os dois.

### Full review da Fase 1 (15/08/2026) — 4 achados

Rodada logo depois de escrever a fase, porque código novo escrito de uma sentada é código que
ninguém revisou. Os quatro estavam na BORDA entre o pacote e quem o consome.

1. ⭐⭐ **O subpath `./lesson` era impossível de usar do servidor, e o cabeçalho dele mentia.**
   Ele dizia "o servidor importe só o que é puro daqui" — mas importar QUALQUER coisa de um barril
   avalia o barril inteiro, e o `PintaLesson.tsx` importa React. O `members` é um serviço Bun
   **sem React nas dependências**: a validação na borda quebraria na resolução de módulo, num
   deploy. Nasceu **`@sistemazero/pinta/assets`**, livre de React, e o `./lesson` reexporta dele.
   ⭐ A fronteira virou o GRAFO DE MÓDULOS, com `assets/purity.test.ts` percorrendo os imports
   relativos e nomeando a trilha que trouxe o problema. Provado apontando o barril puro para o
   componente: o teste acusa `assets/index.ts → lesson/PintaLesson.tsx`.
2. ⭐⭐ **Armazenamento que falha deixava a criança com um retângulo BRANCO para sempre.** A IIFE
   assíncrona da semeadura não tinha `catch`: a promessa rejeitava, o `setStatus` nunca rodava e
   nada aparecia — nem erro no console dela. Hoje há `loading` / `ready` / `error` com recado.
3. ⭐ **O `initialAsset` não era saneado na borda.** Ele vem do backend e o `createEditorStore` não
   sanea nada: um desenho malformado entraria, seria editado, e **sumiria no próximo load** (a
   falha mais cara deste pacote). Hoje o `sanitizePintaAsset` roda uma vez no boot, e `null` vira
   um recado DIFERENTE do de falha de rede — recarregar não conserta autoria.
4. **Trocar a prop `initialAsset` refazia o `load()`.** As deps do efeito eram o objeto inteiro, e
   um host que monta `initialAsset={...}` inline passa identidade nova a cada render. Hoje o
   desenho é fixado no boot; para abrir outro, remonte com `key`.

Testes: `core/toolCuration.test.ts`, `components/editor/toolCurationUi.test.tsx` (os três
editores), `components/editor/injectedPersistenceUi.test.tsx`, `lesson/pintaLessonUi.test.tsx`,
`assets/purity.test.ts`, `export/assetJson.test.ts`. **Pende QA em navegador** e as Fases 2 e 3.

## Baixar a animação em GIF (22/08/2026)

Pedido dela: "às vezes eu fiz um desenho ali e quero mostrar para alguém a minha animação como
ficou". O Pinta já baixava PNG, folha de quadros e o `.pinta.json` — só que PNG é parado, a folha
só faz sentido dentro do Estúdio e o `.pinta.json` só abre aqui. **O GIF é o único formato que ela
manda para alguém e a pessoa vê mexendo**, sem player, sem app, sem login.

Botão "Animação «nome» em GIF" no `ExportDialog`, nos DOIS estilos, exportando a animação
SELECIONADA (a que está tocando na prévia) com todos os quadros. Para outra animação, troca a
seleção e baixa de novo — exportar todas de uma vez viraria um monte de arquivo que ninguém pediu.

### ⭐ Por que não entrou dependência de runtime

**`export/gif.ts` é um codificador de GIF89a PURO** (~200 linhas: LZW de largura variável, tabela
global, extensão NETSCAPE do laço, controle gráfico por quadro). O `fflate` que já está aqui não
serviria — GIF usa LZW, não deflate.

E o formato cai como uma luva no Pinta: **o GIF é indexado com tabela de cores e um índice
transparente, que é exatamente o `PintaBitmap`** (1 byte de índice por pixel, índice 0
transparente). No caminho do PIXEL não há conversão nem perda — os índices do desenho VIRAM os
índices do GIF, sem passar por RGBA, sem canvas. Por tabela: roda no happy-dom e é testável de
ponta a ponta, ao contrário de todo o resto do `export/`. O upscale ×2/×4 é repetição de pixel
EXATA (nada de `drawImage` interpolando).

O VETORIAL é o caminho caro: rasteriza TIRAS de no máximo **4096 px** (um `<img>`/canvas por bloco,
nunca uma decodificação por quadro), fatia em quadros e reduz as cores em
`core/quantizeFrames.ts` (módulo neutro compartilhado também pela importação). No
máximo da UI, 24×128 em escala 4, são três canvases de 4096×512 em vez de um de 12288×512. Dois
caminhos lá: **cabe tudo** (desenho de formas chapadas quase sempre tem menos de 255 cores
distintas → paleta EXATA, zero perda) ou **corte mediano** sobre as cores exatas, com a caixa mais
POPULOSA sendo partida primeiro e cada caixa virando a média PONDERADA — é isso que preserva o
traço chapado em vez de virar lama. Quando precisa aproximar, dithering Bayer 8×8 estável reduz
faixas de degradê; o caminho exato de cores chapadas continua sem dithering de cor.

### ⚠️ Os três detalhes que o formato impõe

- **256 cores por arquivo** (tabela GLOBAL, uma só para todos os quadros). A paleta do pixel tem 16
  + 48 extras = 64, folgado.
- **Transparência de 1 bit**: cada pixel ainda é opaco ou some, mas o vetorial usa dithering
  ordenado para que a COBERTURA média preserve o alfa original. Uma forma em 40% ocupa ~40% da
  malha em padrão estável, em vez de desaparecer inteira; a mesma matriz entre quadros evita ruído
  aleatório/cintilação.
- **Tempo inteiro em centésimos de segundo**, e navegador troca 0 e 1 por 10 — daí o piso
  `MIN_DELAY_CS = 2`.

### ⭐ O tempo do GIF é o MESMO da prévia

`frameDurationsMs` (`animation/player.ts`) diz quanto cada quadro fica na tela. No `linear` é
`1000/fps`; no `ease` a passada segura nas pontas e corre no meio, e isso **não é enfeite do
player, é a animação que a criança montou** — o arquivo que ela manda para alguém tem que ser o que
ela viu. A conta usa o INVERSO de `easeInOutQuad` (a curva é monótona, então tem inverso) e as
fatias se encaixam pelas bordas, então a passada dura exatamente o mesmo nos dois modos. Travado
por um teste que **amostra o relógio real do `frameIndexAt` de 0,5 em 0,5 ms** e compara com a
conta fechada: se as duas divergirem, o GIF anima diferente da prévia.

⚠️ `loop: false` sai **sem** a extensão NETSCAPE (toca uma vez e para). Sem ela, um GIF com vários
quadros também toca só uma vez — a extensão é a única forma de dizer "repete para sempre".

### ⚠️ A ordem do LZW é o coração, e nada de spread

O código é emitido na largura ATUAL, e só depois a largura cresce e a entrada nova entra no
dicionário. Trocar essa ordem gera um arquivo que ainda **passa em teste de cabeçalho** e sai
embaralhado no decodificador de verdade. E nenhum `out.push(...bytes)` neste arquivo: um quadro
grande passa de 60 mil bytes e o spread estoura o limite de argumentos — quebraria só no desenho
grande, que é justo o que ninguém testa.

### Como isto foi PROVADO

1. **`testing/gifDecode.ts`** — um decodificador escrito a partir da especificação, de propósito por
   um caminho diferente do codificador. Asserção de cabeçalho não prova nada num formato
   comprimido: um GIF com o LZW embaralhado tem os mesmos primeiros bytes, o mesmo tamanho de
   paleta e o mesmo terminador que um GIF certo. Os testes codificam, decodificam e comparam pixel
   a pixel, incluindo 200×200 de ruído com 256 cores (que atravessa o crescimento da largura de
   código E o reset do dicionário).
2. **libvips (via `sharp`), um decodificador de produção independente**, leu o arquivo: `pages: 3`,
   `delay: [250, 100, 500]`, transparência e cores certas, e **0 pixels errados em 40.000** no
   ruído. É a rede contra o meu decodificador compartilhar uma ideia errada com o meu codificador.
3. **Teste de UI ponta a ponta** (`animationUi.test.tsx`): clica em Baixar → clica no botão do GIF
   → captura o Blob → decodifica. Prova o fio inteiro, inclusive o nome do arquivo
   (`heroi-parado.gif` — o nome diz QUAL animação, porque um sprite tem várias).

### Full review do lote do GIF (22/08/2026) — 6 achados

Rodada logo depois de escrever a feature, porque código novo escrito de uma sentada é código que
ninguém revisou. Os dois primeiros valem mais que os outros quatro.

1. ⭐⭐ **`quantizeFrames` congelava a aba por 7,2 s.** MEDIDO no pior caso real do produto (sprite
   vetorial de 128 px em ×4 com os 24 quadros do teto = 6,3 M pixels de degradê): a primeira versão
   guardava uma caixa por cor EXATA e o corte mediano ordenava sub-listas de centenas de milhares de
   entradas em cada uma das 255 divisões. Fix = histograma GROSSO de 5 bits por canal em arrays
   DENSOS (teto fixo de 32768 caixas, chave = índice, sem hash), com as somas EXATAS dentro de cada
   caixa. **7196 ms → 82 ms**, mesmos testes, e a memória parou de depender do desenho. O caminho SEM
   perda não passa pelo histograma grosso (duas cores quase iguais cairiam na mesma caixa): ele
   guarda as cores exatas enquanto couberem e DESISTE na primeira que não couber.
   ⚠️ O guarda é um orçamento de tempo com folga de ~24× (`quantize.perf.test.ts`), não uma asserção
   apertada — a suíte roda 22 pacotes juntos e teste sensível a tempo vira flake.
2. ⭐⭐ **Eu quebrei o `svgToPngDataUrl` ao extrair o `svgToCanvas`.** O `toDataURL` ficou FORA do
   try/catch, e ele **lança** em canvas manchado. Essa função é o funil de TODO export vetorial
   (folha, tileset, mapa, miniatura da biblioteca do Estúdio) e todos os chamadores esperam `null`
   para cair no recado gentil. Regressão silenciosa introduzida por um refactor "sem mudança de
   comportamento" — o catch voltou, com comentário dizendo que não é decorativo.
3. ⭐ **`encodeGif` MASCARAVA índice fora da paleta, em silêncio.** O LZW faz `& codeMask`, então
   numa tabela de 4 o índice 5 saía como 1 e o 7 como 3 (medido) — cor trocada, arquivo válido,
   nenhum erro. Não era alcançável pelos chamadores de hoje, mas é a armadilha exata que este
   pacote documenta em todo lugar. Agora recusa, com um teste do último índice VÁLIDO junto para a
   guarda não ficar estreita demais.
4. ⭐ **A regra que a feature inteira existe para garantir não tinha teste.** A escolha "GIF preserva
   os quadros, o resto vira WebP" morava DENTRO do handler do upload (que precisa de sessão, R2 e do
   hub para rodar): apagar o ramo por engano não quebraria nada, o arquivo subiria certinho e só não
   animaria. Virou `optimizeUgcImage(bytes, mime)` no `image-optimizer` do member-shell — regra
   testável, e o handler ficou com uma chamada só. ⚠️ A alternativa (mock do módulo do R2) foi
   REJEITADA: o registry de mocks do bun é global na suíte e três testes importam o R2 de verdade —
   seria a armadilha de "CI vermelho, local verde por ORDEM DE ARQUIVOS".
5. **Vetor: raster que falha EM BRANCO viraria GIF vazio com toast de sucesso.** Acima do teto de
   canvas do aparelho o `getImageData` pode devolver tudo transparente em vez de lançar, e a tira de
   uma animação longa em ×4 passa de 12000 px (o iPad corta em 4096). `rasterCameOutBlank` pergunta
   "tinha forma VISÍVEL e não sobrou pixel opaco?" — conta só as visíveis, senão animação com tudo
   escondido (legitimamente vazia) viraria erro.
6. **Nome de animação entrava cru no arquivo.** O nome do DESENHO é kebab normalizado, o da animação
   nunca foi (a criança pode chamar de "pular/cair"). Passou pelo mesmo `normalizeAssetName`.

**Não-achados, MEDIDOS** (valem porque poupam a próxima rodada): as bordas de paleta (1 cor = vetor
todo transparente, 2 cores, 3 cores) decodificam no libvips; o re-encode do GIF no servidor **não
cresce** o arquivo (−0,0% em 8,25 MB de ruído), então não abriu risco de objeto órfão no R2; e a
prova do libvips continua idêntica depois da guarda de índice.

### Remediação do review final (22/08/2026)

- O máximo da UI deixou de depender de canvas de 12288 px: `vectorGifChunks` limita cada tira a
  4096 px e mantém uma paleta global para os 24 quadros.
- Alfa parcial usa cobertura Bayer determinística; degradês quantizados usam a mesma matriz antes
  da busca pela cor mais próxima. Formas de 25–45% não somem mais e o banding fica menos marcado.
- `animationGif.test.ts` ganhou raster REAL com `@napi-rs/canvas`: exporta 24 quadros de 128 px em
  ×4, prova as três tiras de 4096 px, decodifica o GIF final e mede 38–42% de cobertura para uma
  forma de 40%. O libvips via `sharp` confirma 24 páginas de 512×512. As dependências são só de
  desenvolvimento; o browser continua no canvas nativo e no encoder próprio.

### QA em navegador, feito (playground :5199)

O caminho VETORIAL não tem cobertura possível em happy-dom (precisa de canvas), então foi medido no
Chrome, importando o módulo de produção pelo `/@fs/` do Vite:

- Sprite vetorial de 32 px, 4 quadros, exportado em ×2 → o **`ImageDecoder` do próprio Chrome** lê
  `frameCount: 4`, `animated: true`, 64×64 e **130000 µs por quadro** (= os 8 fps da animação).
  Decodificador de produção, independente do nosso e do libvips.
- Renderizado num `<img>` sobre xadrez: círculo com contorno, fundo transparente, **22 cores
  distintas** (caminho SEM perda — a borda anti-serrilhada de um desenho de formas não chega perto
  das 255) e **zero pixels meio-transparentes**, como o formato manda.
- ⭐ **O custo do alfa de 1 bit, MEDIDO**: no render nativo do mesmo quadro, 96 dos 4096 pixels
  (**2,3%**) eram meio-transparentes; no GIF, 60 viraram opacos e 36 sumiram. É uma borda de um
  pixel, não uma degradação do desenho.

⚠️ **Pende o QA dela desenhando** (o olho dela na borda, e o fluxo pelo botão de verdade).

## Baixar animação vetorial em SVG (21/09/2026)

O `ExportDialog` do `vector-sprite` baixa a animação SELECIONADA como
`<desenho>-<animação>.svg`. A criança continua desenhando quadro a quadro; “Movimento mais
suave” apenas melhora o arquivo final e vem ligado por padrão. `AnimatedSvgExport` mostra o SVG
final em `<img>` por Blob URL (revogada ao trocar o modo/fechar), tamanho, movimentos suavizados e
quadros repetidos compactados.

- `VectorShape.motionId?` é a identidade da mesma peça entre poses; `id` continua único por
  instância/quadro. Forma nova ganha os dois. Duplicar QUADRO conserva `motionId` e troca `id`
  (legado sem o campo recebe o mesmo novo valor nos dois quadros). Copiar/inserir forma ou duplicar
  a animação remapeia `motionId`, para movimentos independentes não se ligarem.
- `export/animatedSvg.ts` é PURO. Compacta poses consecutivas idênticas, extrai formas estáticas e
  só interpola `rect`/`ellipse`/`line` quando tipo, estilo, índice-Z e um `motionId` único batem em
  todas as poses. Geometria, rotação e opacidade usam SMIL; qualquer dúvida, path/polygon alterado,
  aparecimento ou mudança de estilo usa `visibility` discreta. A rotação suave usa
  `rotationPivotOf`, não o centro presumido. Se qualquer pose contém máscara, a relação entre
  slots impede interpolação segura: o arquivo emite uma cena composta completa e prefixada por
  pose (`clipPath` incluído), alternada discretamente. Desligar a opção força o fallback normal.
- Os tempos vêm de `frameDurationsMs` (inclusive `easing`), `loop=false` congela a última pose e
  uma cópia integral do primeiro quadro, com defs de máscara/degradê próprios, aparece sob
  `prefers-reduced-motion: reduce`.
- Perfil "SÓ VETOR": texto visível e `image` embutida bloqueiam o botão; conteúdo escondido não
  conta; saída acima de 2 MiB também bloqueia. Não entram script, evento, fonte/data URL ou recurso
  externo.
  ⚠️ **21/09/2026 — o consumidor sumiu, o exportador ficou.** Este perfil nasceu para o slot de
  ilustração de módulo da trilha Kids, e havia um teste integrado
  (`packages/admin/tests/module-illustration-svg.test.ts`) que passava o SVG real pelo
  `validateModuleIllustrationSvg` do Admin. A trilha migrou para **Rive (`.riv`)**, e o upload de
  SVG, o validador e aquele teste foram DELETADOS. O exportador segue valendo para download e
  compartilhamento, mas o Pinta **não** alimenta mais os módulos — a cópia do diálogo foi reescrita
  para não prometer isso, e o teto de 2 MiB agora é limite do próprio Pinta, não espelho do Admin.
- Regressões: `export/animatedSvg.test.ts` (classificação/tempo/teto/máscara/pivô),
  `components/export/AnimatedSvgExport.test.tsx` (Blob/download/bloqueios),
  `animation/framesVector.test.ts` (identidade/relações), `export/animationGif.test.ts` e
  `export/studioLibrary.test.ts` (funis herdados), além de
  `components/editor/vectorSpriteUi.test.tsx` (fluxo completo do diálogo).

## Pack por seleção + paletas personalizadas (25/08/2026)

Dois pedidos da artista no mesmo dia; design travado em plano com review adversarial.

### F1 — "Baixar seleção" (pack distribuível)

Modo "Selecionar" na galeria (`GalleryScreen` + `AssetCard`): a MINIATURA vira alternador
(`aria-pressed`, check + anel; props PRIMITIVAS `selectable`/`selected` + `onToggleSelect(id)`
estável — NUNCA o Set, senão o `memo` re-renderiza a galeria a cada toque), as 3 ações do card
ficam `disabled` (sumir mudaria a altura e a grade pulava) e uma barra STICKY no rodapé do
scroll root mostra "N selecionados · Baixar seleção · Cancelar". Esc sai do modo (sem atropelar
o Esc da busca nem o de Dialog aberto — guarda `[data-pinta-dialog]`). Download =
`zipGallery(expandSelection(...).assets)` → **`pack-pinta.zip`** (o MESMO envelope do backup:
restaurável pelo "Trazer de volta" sem uma linha nova; alunos importam e criam os próprios packs).

O estado/ciclo de vida fica em `components/gallery/useGallerySelection.ts`: entrada/saída,
toggle, limpar, poda de ids, Escape, contagem viva e snapshot por identidade para não encerrar
uma seleção alterada enquanto o ZIP era montado. `GalleryScreen` só renderiza e coordena o download.

- **`core/gallerySelection.ts` `expandSelection(assets, selectedIds)`**: mapa selecionado leva o
  TILESET dele junto (decisão dela — sem as peças o restauro recusa o mapa; toast avisa), dedupe,
  peças ANTES do mapa, órfão entra (paridade com "Baixar tudo"), id fantasma ignorado.
- ⚠️ **Sticky de verdade exigiu `pb-0` no scroll root em modo seleção**: o clamp do `bottom: 0` é
  o CONTENT box do container — com `p-4/p-6` a barra flutuava 24px acima do rodapé (medido no
  Chrome). O contador NÃO é `role=status` (o da busca é o único status da tela).
- Testes: `gallerySelection.test.ts` (puros) + `gallerySelectionUi.test.tsx` (entra/sai/Esc,
  toggle, disabled, download decodificado de volta com o tileset auto). QA browser feito
  (44px, barra flush em qualquer scroll, 375px sem rolagem lateral).

### F2 — Paletas personalizadas (embutidas no desenho + biblioteca na conta)

O desenho VIAJA com a paleta; a biblioteca "Minhas paletas" é conveniência por perfil.

- **Modelo**: `AssetPaletteId = PaletteId | 'custom'` (⚠️ a união `PaletteId`/`PALETTES`/
  `isPaletteId` fica FECHADA) + `customPalette?: PintaCustomPalette {name, colors}` nos 3 kinds
  de pixel — 16 posições, `[0]=''`, slots vazios `''` PRESERVADOS (compactar deslocaria índices
  pintados). `sanitizeAssetPalette`: `'custom'` só com paleta válida, senão arcade SEM a chave
  (asset antigo byte-idêntico; `customPalette` órfã cai). `resolveAssetPalette` é a fronteira
  única (custom vence; extras ≥16 continuam por cima); `assetPaletteName`/`customPaletteOf`
  para títulos. Round-trip travado em `project.test`/`wire.test` + caso no members
  (`tests/integration/pinta.test.ts`) provando que o sanitize do SERVIDOR preserva a chave.
- **Extração de cores**: `import/paletteFromImage.ts` `paletteColorsFromImage(image)` — print de
  paleta → 16 posições por FREQUÊNCIA, via `core/quantizeFrames.ts` (median-cut do GIF, SEM
  PERDA ≤15 cores). O fluxo "Cores de uma imagem" CRIA uma paleta (não anexa a
  `extraColors` — esse é o "Trazer uma foto", intocado).
- **Biblioteca**: registro ÚNICO `pinta:palettes` FORA do prefixo `pinta:asset:` → nunca entra
  em galeria/backup/orçamento (travado por teste). Métodos OPCIONAIS no `PintaPersistence`
  (`loadPaletteLibrary`/`savePaletteLibrary`); `core/paletteLibrary.ts` (puro, exportado em
  `/assets`): `sanitizePaletteLibrary` + `mergePaletteLibraries` (paletas por id com
  `updatedAt` maior vencendo E **LÁPIDES** `removed: RemovedPaletteMark[]` por id com
  `removedAt` maior — a regra ÚNICA da nuvem; lápide mais nova MATA a paleta, edição mais
  nova RESSUSCITA, a perdedora SAI; registro antigo lê `removed: []`) +
  `paletteLibraryContentKey` (chave de conteúdo CANÔNICA — insensível à ordem dos arrays E
  das chaves de cada objeto; é o "mudou vs remoto" do wrapper da nuvem) + tetos
  `MAX_SAVED_PALETTES` 24 / `MAX_REMOVED_MARKS` 48. `state/paletteLibraryStore.ts` (por
  instância, no `appContext`): `removePalette` grava a lápide junto, e `load()` RELÊ o disco
  SEMPRE (single-flight; só adota leitura com `updatedAt` ≥ o da memória) — a descida da
  nuvem grava por fora e o menu reabre mostrando; o `<PintaLesson>` cria com
  `disabled: true` (isolamento da aula, régua do clipboard). O save atômico retorna o merge
  autoritativo, que o emissor aplica; eventos locais e `BroadcastChannel` avisam as outras
  stores/abas, que releem o registro. Duas instâncias convergem sem depender de novo F5/menu.
- **UI (pixel + vetor)**: `PaletteMenu` generalizado — seção "Minhas paletas" + ações Criar/
  Da-imagem/Gerenciar (`CreatePaletteDialog` semeado da paleta ativa; `PaletteFromImageDialog`
  LAZY; `ManagePalettesDialog` renomeia/exclui em 2 toques — excluir NUNCA toca desenho). No
  PIXEL aplicar = commit desfazível + ⚠️ **CLAMP obrigatório** (`firstPaintableIndex` de
  `core/palette.ts` — cor de sessão num slot `''` é o "lápis que não pinta"); escolher uma
  pronta REMOVE a chave embutida por destructuring. No VETOR = `VectorPaletteChoice`
  (`vectorTools.ts`) — SNAPSHOT de sessão só-swatches. As ações aparecem TAMBÉM sem biblioteca
  (aula): criam e aplicam direto no asset.
- **Nuvem (kids)**: a biblioteca viaja como item ESPECIAL do canal de creations: identidade
  exata `tool=pinta` + itemId `sz-pinta-palettes` + kind `palette-library` (contrato único em
  `@sistemazero/core/creations`; ver o CLAUDE.md do community-kids). O members exclui somente
  essa combinação exata da cota de itens e do cartão do admin; marcadores parciais são inválidos.
- ⚠️ Skew ACEITO: asset custom aberto num Pinta velho degrada p/ arcade e o autosave consolida
  (perde SÓ a cor; índices/desenho intactos; janela real = bundle cacheado).
- Testes: `paletteLibrary.test.ts`, `paletteLibraryPersistence.test.ts`, `paletteFromImage.test.ts`,
  `paletteLibraryStore.test.ts`, casos novos em `project.test.ts`/`paletteUi.test.tsx`/
  `wire.test.ts`. QA browser feito no playground (criar → aplica → sobrevive ao reload → undo →
  vetor snapshot → gerenciar). **Pende QA integrado no kids (:3008, 2 perfis/nuvem).**

### Full review do lote (25/08/2026) — 2 ALTOS + 6 MÉDIOS + 5 BAIXOS corrigidos

Rodado logo depois de escrever, porque código novo de uma sentada é código que ninguém revisou.
3 revisores (pipeline de cor com slots vazios; estado/UX; nuvem/members + F1), achado só com
evidência arquivo:linha; muitos suspeitos REFUTADOS com prova (ver o fim).

1. ⭐⭐ **[ALTA] Excluir paleta ressuscitava por MERA reconciliação do outro aparelho.** O doc
   dizia "volta se outro REGRAVAR"; a realidade era pior: ausência remota não remove no merge,
   então a cópia local do outro aparelho sobrevivia e RE-SUBIA — excluir era um no-op de um
   ciclo. Fix = LÁPIDES (`removed`) no modelo/merge/sanitize/store (ver a seção acima) +
   convergência provada no teste do kids (a lápide da nuvem mata a cópia local e NADA re-sobe).
2. ⭐⭐ **[ALTA] A proteção 2-toques do Gerenciar furava entre aberturas**: o dialog retorna
   `null` sem DESMONTAR (o estado `armedDeleteId` sobrevivia), então fechar armado e reabrir
   deixava o Apagar já armado — 1 toque apagava. Fix = `key={String(manageOpen)}` nos DOIS
   consumidores (o CreatePaletteDialog já tinha; o Manage não). Provado no navegador: fechar
   armado → reabrir → rótulo volta a "Apagar <nome>".
3. **[MÉDIA] Pingue-pongue perpétuo de uploads**: o "mudou vs remoto" comparava
   `JSON.stringify` cru — sensível à ordem dos ARRAYS (duas ordens locais nunca se adotavam)
   e das CHAVES (o remoto vem reconstruído pelo sanitize; o local, de quem o escreveu). Fix =
   `paletteLibraryContentKey` canônica (sort por id + projeção campo a campo).
4. **[MÉDIA] Biblioteca descida da nuvem invisível até o F5**: o store tinha latch `loaded` e
   nunca relia a escrita externa do wrapper. Fix = `load()` relê sempre (single-flight, adota
   só leitura ≥ memória) + reload ao ABRIR o menu (PaletteBar/VectorColorsPanel) + o wrapper
   relê e re-funde antes de gravar (a UI pode ter salvo entre a leitura e a gravação).
5. **[MÉDIA] "Lápis que não pinta" por 3 caminhos que o clamp do aplicar não cobria**: undo/
   redo de troca de paleta, lixeira de extra com clamp puramente aritmético, e conta-gotas em
   pixel FANTASMA (índice apontando slot `''`). Fix = efeito re-clamp no PaletteBar observando
   `[asset, session]` (pintabilidade + `firstPaintableIndex`), pintabilidade no confirmDelete,
   e conta-gotas em slot vazio vira BORRACHA (PixelCanvas — mesma régua do transparente).
6. **[MÉDIA] Reaplicar a custom já ativa gravava um desfazer VAZIO** (Ctrl+Z que "não faz
   nada"). Fix = early-return por igualdade (nome + colors).
7. **[MÉDIA] Par kind/itemId literal em 4 lugares sem conformance** → módulo puro no members
   (`domain/creations/palette-library.ts`) re-exportado pelo wrapper do kids + teste de
   conformance no kids (molde do badge-conformance; a regex da borda aceita o itemId).
8. **[MÉDIA] maxLength ausente nos 3 dialogs de nome** + truncate MORTO no menu/Gerenciar
   (o nome tinha `shrink-0` — estourava o w-56 p/ fora da tela). Fix = `maxLength=48` ×3 +
   nome truncável e listra em wrapper `flex min-w-10 flex-1`. Medido no navegador: menu fixo
   em 224px, reticências vivas, listra no piso de 40px.
9. **[BAIXAS]** `bitmapDominantColor` contava fantasmas e podia devolver `''` (o `?? null`
   não pega string vazia) → filtro + `|| null`; Esc na busca VAZIA da galeria era morto →
   sai do modo seleção; download de card recém-apagado era clique-morto → toast
   `drawingGone`; "Criar novo" dentro do modo seleção não saía do modo → sai; copy
   `libraryFull` contraditória e comentário mentiroso no CreateDialog → corrigidos.

**REFUTADOS com prova (não mexer à toa):** render/PNG/GIF/zip/ponte/remap/backup toleram
slots `''` POR CONSTRUÇÃO (o `!hex → null` do bitmapToRGBA e o `paletteTable` do GIF pintam
transparente — o "pixel fantasma" é uma CLASSE ACEITA, documentada, não um bug); balde/
trocar-cor/seleção operam por ÍNDICE e preservam fantasmas; o itemId não-uuid PASSA na borda
do members (a regex `^[A-Za-z0-9_-]{1,64}$` não exige uuid); F1 inteiro são; segurança limpa
(nenhum caminho de injeção/PII novo).

### Correções do uso real (26/08/2026) — "não exporta os selecionados" + teto de 16 na criação

Relato dela em cima do lote acima: "o exportar selecionado não exporta os selecionados", "quero
limpar a seleção" e "a paleta tem horas que fica com mais de 16 cores". Três agentes de
exploração + fixes; decisões DELA via AskUserQuestion antes de codar.

- ⭐⭐ **O caminho seleção→zip estava CERTO; o vilão era o "Baixar tudo".** Ao entrar no modo, o
  botão "Selecionar" desmonta e o "Baixar tudo" DESLIZAVA para a posição exata do clique anterior
  (mesmo ícone `Download`, MESMO toast de sucesso) — baixava a galeria inteira ignorando a
  marcação, sem sair do modo. Fix: ele **some no modo seleção** (mesma condição do "Selecionar");
  a barra sticky é o comando do modo. E o toast do pack passou a dizer a CONTAGEM
  (`gallery.downloadedSelection(n)`, com `expanded.assets.length` = o que FOI pro zip, coerente
  com o sufixo do tileset auto-incluído) — o toast confere o pack sozinho.
- **Botão "Limpar" na barra sticky** (decisão dela: além do limpar-ao-baixar, que já existia):
  desmarca tudo e PERMANECE no modo; `disabled` com 0.
- **A barra ASSENTA no rodapé mesmo SEM rolagem** (pedido dela, 2ª rodada 26/08; ⚠️ desde 11/09/2026 o mecanismo é outro: a barra é a IRMÃ de baixo da área que rola, ver §"A galeria das telas-modelo"): espaçador
  `<div aria-hidden className="mt-auto" />` antes da barra — o scroll root já é coluna flex,
  então em galeria CURTA o `mt-auto` absorve a sobra e a barra desce ao rodapé do rolável; com
  rolagem ele zera e o sticky faz o de sempre (o `mt-4` da barra preserva o respiro no fim do
  scroll). Medido no playground: sem rolagem `excesso 0` e barra em 768/768; com 40 desenhos,
  grudada no meio do scroll e respiro de 16px no fim.
  ⚠️⚠️ **O relato "não gruda quando o conteúdo rola" era o HOST kids no DESKTOP, não o Pinta**:
  o `<main>` embarcado usava `md:h-auto md:flex-1` apostando que "a sidebar h-screen trava a
  linha" — MEDIDO FALSO quando o conteúdo DÁ altura (o main cresceu a 2204px no esqueleto real):
  a JANELA rolava e o rolável interno (`data-pin-scroll-root`) nunca rolava, então o sticky
  ficava preso no fim do conteúdo, fora da tela. Fix no kids
  (`components/kids/main-container.tsx`): `md:h-dvh md:flex-none` — mesmo remédio do mobile.
  Os EDITORES nunca expuseram isso porque só TOMAM altura; a galeria é o primeiro conteúdo
  embarcado que EMPURRA. ⚠️ **Full review 26/08: o travamento exige o par `md:min-h-[36rem]`**
  (= piso 34rem dos frames + 2rem de py) — sem ele, janela desktop < ~560px (snap de meia tela,
  zoom 175-200%) CLIPAVA a barra sem caminho de rolagem (2px visíveis medidos a 500px; com o
  par, a página rola só o déficit e a barra volta inteira). Contrato travado por
  `tests/main-container.test.tsx` no kids; aqui, o espaçador ganhou asserção estrutural
  (`.mt-auto` presente no modo, ausente fora), e o foco pós-Limpar + o guard
  `[data-pinta-dialog]` do Esc ganharam teste.
- **Poda de `selectedIds`** (efeito sobre `[assets]`, updater devolve `prev` sem mudança): a
  descida da nuvem preserva o id ao regravar, então um desenho removido e re-baixado reaparecia
  **JÁ MARCADO**. ⚠️ No teste de UI, o ciclo da nuvem emite `sync-start`+`changed`+`sync-end` — o
  `sync-end` relê NA HORA; `changed` sozinho espera o coalesce de 250ms, que o waitFor do
  happy-dom transforma em MINUTOS (medido: 489s num teste).
- **"Trazer de volta"/"Trazer uma foto" saem do modo seleção** (mesma régua do "Criar novo" do
  full review): importar muda a galeria por baixo das marcas.
- **LEIA-ME do pack** ganhou abertura própria (`buildGalleryFileMap(assets, 'pack')` — param com
  default `'gallery'`, backup byte-idêntico).
- ⭐⭐ **Teto de 16 SÓ NA CRIAÇÃO de paleta (decisão dela, literal: "16 cores é só na hora da
  criação de nova paleta, mas pode adicionar manualmente outras cores normalmente, como já é
  feito hoje")**: o "+" (48 extras), o colar entre desenhos, a lixeira, o clipboard e o
  `sanitizeExtraColors` NÃO mudaram — legado com >16 fica como está (⚠️ reduzir teto via sanitize
  apagaria pixels em silêncio; o único caminho de encolher segue `removeExtraColor`). O ÚNICO
  criador que estourava era o **"Trazer uma foto"** (nascia arcade + até 48 extras = até 63
  cores): agora nasce `paletteId:'custom'` + `customPalette` "Cores da foto"
  (`quantizeToPhotoPalette` — `core/quantizeFrames`, ≤15 cores + transparente, índice↔slot
  por construção, zero extras) nos TRÊS alvos (personagem contain, cenário cover, peças
  fatiadas). Foto 100% transparente cai em arcade SEM a chave (nunca emitir 'custom' sem cor
  pintável). Copy: `photoPalette(n)`/`photoPaletteName`; `newColors(n)` morreu.
- **`PaletteMenu` marca a personalizada ATIVA** (prop `activeCustom` + `sameCustomPalette` de
  `core/paletteLibrary.ts`, régua única com o no-op do reaplicar): antes as salvas tinham
  `aria-checked={false}` FIXO → com custom ativa o foco de abertura caía no PRIMEIRO item
  (Arcade) e um **Enter descartava a customPalette**. O efeito de foco não mudou — ele já
  procurava `[aria-checked="true"]`.
- **`savePaletteLibrary` local virou ler-FUNDIR-gravar** (`mergePaletteLibraries` DENTRO do
  `runSerializedWrite` — o `get` fora da FIFO deixaria uma escrita intercalar): duas ABAS do
  mesmo perfil (o Estúdio abre o Pinta em aba nova) se sobrescreviam last-write-wins. As lápides
  preservam exclusão no merge.
- **Portões `enabled`** em `renamePalette`/`removePalette` (o `savePalette` já tinha) — store de
  aula nunca grava no disco do perfil.
- **members**: a quota de ITENS das creations deixou de contar a identidade exata da biblioteca
  (ela não ocupa vaga de desenho; bytes CONTAM — ver o CLAUDE.md do members).
- Verde: pinta 1111 (14 novos) + typecheck + biome; members 836 + typecheck + biome (tests/db
  pendem o :5433); typecheck kids. QA browser no playground (:5199): modo sem "Baixar tudo",
  Limpar, toast "Baixei 2 desenhos! Baixei também as peças do mapa.", foto de degradê → paleta
  "Cores da foto" com 15 cores + F5 + "+" ainda adiciona a Cor 16, menu marca/foca "festa" e
  Enter mantém. Pende QA integrado no kids (herdado).

#### Full review do lote (26/08/2026) — 2 MÉDIAS + 2 BAIXAS corrigidas; SQL e pipeline de cor refutados com prova

3 revisores (seleção/estado · pipeline de cor · biblioteca/members-SQL), achado só com evidência.
Nenhuma ALTA. Corrigidos no mesmo dia:

1. ⭐⭐ **[MÉDIA] Enter ainda descartava a custom SEM par salvo** — o fix do menu só marcava a
   salva correspondente, e a "Cores da foto" (que NUNCA entra na biblioteca; idem salva
   excluída/renomeada) deixava ZERO `aria-checked` → foco de abertura no Arcade → Enter removia
   a `customPalette` recolorindo o desenho. O import de foto tinha tornado essa borda o caso
   COMUM. Fix: **linha SINTÉTICA** no menu (`activeId === 'custom' && activeCustom &&
   !activeSavedId` → menuitemradio marcada com a stripe+nome da embutida; ativar = só
   `anchor.close()`). De quebra mata o estado transitório da 1ª abertura (o foco não depende
   mais do `load()` da biblioteca resolver antes do efeito de foco).
2. ⭐⭐ **[MÉDIA] O ler-fundir-gravar do `savePaletteLibrary` não era atômico ENTRE ABAS** —
   `get`+`set` são DUAS transações IDB e a FIFO do `runSerializedWrite` só serializa DENTRO da
   aba: get(A)→get(B)→set(A)→set(B) ainda perdia a paleta de A (janela de ms; e o guard
   `updatedAt ≥` do load podia ADOTAR o disco de B em empate de relógio — a paleta sumia da
   memória também). Fix: **`update()` do idb-keyval** (get+put numa ÚNICA transação readwrite —
   transação IDB serializa entre abas; updater síncrono = sanitize+merge puros). O mock de teste
   já implementava `update`.
3. **[BAIXA] Auto-fechar do download engolia sessão nova** — durante um zip demorado, Limpar/
   Cancelar+recomeçar/marcar seguiam vivos, e o `exitSelection()` do sucesso fechava e LIMPAVA a
   sessão nova. Fix: espelho `selectedIdsRef` + identidade capturada no clique — todo toggle cria
   Set novo, então **identidade igual = ninguém mexeu** → só então auto-fecha.
4. **[BAIXA] Foco morria no body ao clicar Limpar** (o botão vira `disabled` com 0) → o clique
   move o foco para o Cancelar (`nextElementSibling` — comentário marca o acoplamento de ordem).

**Refutados com prova (não re-investigar):** `quantizeFrames(_, 16)` devolve `palette.length ≤ 16`
POR CONSTRUÇÃO (`available = min(maxColors,256) - 1 = 15`; o guard `index >= PALETTE_SIZE` do
helper é inalcançável — zero fantasma por estouro) e todo índice < palette.length nos DOIS
caminhos; `sanitizeCustomPalette` PRESERVA slots duplicados (sem dedupe — contraste com
`sanitizeExtraColors`); limiar de alfa idêntico ao antigo (128, medido na fronteira 127/128 —
agora travado por teste); ⭐ **o caminho novo da foto é ~150× MAIS RÁPIDO que o antigo**
(2048×2048: 32-50 ms vs 2,1-4,8 s — o `quantizeToIndexed` antigo fazia vizinho-mais-próximo
sobre ≤63 candidatas POR PIXEL e é que travava a aba); a poda de `selectedIds` não loopa nem
pesa (updater devolve `prev`; Set só com marcação viva); merge acima de 24 paletas NÃO trunca
(design: "sync nunca trunca", igual à nuvem); SQL do members com precedente EM PRODUÇÃO
(`count(*) filter` no zappy.repository, param bindado no helpdesk); fake ↔ drizzle espelhados
nos 3 pontos; ressurreição de biblioteca soft-deleted no teto passa pelos dois skips.

**Documentado sem corrigir (baixo/aceito):** "Criar novo" herda a posição do "Selecionar" ao
entrar no modo (duplo clique abriria o diálogo — visível e cancelável, ordens de grandeza
melhor que o bug original); galeria esvaziada pela nuvem DENTRO do modo deixa a barra sobre o
empty-state; `photoPalette(n)` pode supercontar no alvo PEÇAS (paleta da imagem inteira,
fatiamento corta margens — padrão pré-existente das extras); o teto de criação da biblioteca lê
a MEMÓRIA (pós-merge o disco pode ter mais que 24 — coerente com "teto só de criação"); renomear
na biblioteca desmarca o menu (snapshot ≠ salva, por design — a linha sintética cobre o buraco).

Testes novos: linha sintética (paletteUi), foto transparente → arcade sem chave + foto de 2
cores com round-trip (ImportImageDialog), fronteira do alfa 127/128 (paletteFromImage), conteúdo
byte-idêntico do backup entre variantes (projectJson). Verde: pinta 1114 + typecheck + biome +
typecheck kids; QA browser (linha sintética marcada+focada e Enter mantém; foco pós-Limpar cai
no Cancelar).

#### Full review integrado de 27/08/2026 — correções de consistência e arquitetura

- A identidade especial da biblioteca virou contrato puro em `@sistemazero/core/creations`:
  somente tool+itemId+kind exatos recebem isenção. O Members recusa marcadores parciais e
  transições de identidade na reserva, revalida no commit e usa a mesma regra na cota, no fake e
  no read model administrativo. Kind isolado continua contando como desenho.
- `sliceIndexedTiles` agora usa `ceil` e padding transparente, preservando imagens menores que um
  tile e bordas parciais. Imagem 100% transparente não avança nem cria tileset vazio e recebe copy
  explícita; a prévia fala em Arcade em vez de "0 cores".
- `savePaletteLibrary` retorna o documento autoritativo produzido pelo `update()` atômico. A store
  emissora o adota e as demais instâncias convergem por evento local/`BroadcastChannel` + releitura.
  O teste usa duas persistências e duas stores independentes, sem `sleep` arbitrário.
- O teste do ZIP compara todos os arquivos e bytes das variantes de backup, além do LEIA-ME
  específico do pack. Assim, conteúdo parcial correto não mascara um backup corrompido.
- `quantizeToIndexed` e seus helpers/testes mortos saíram; `quantizeFrames` foi para `core/`, onde
  exportação GIF e importação de paleta podem depender dele sem inverter camadas.
- `useGallerySelection` retirou de `GalleryScreen` o ciclo do modo, poda, Escape, contagem e
  snapshot assíncrono. Há prova direta de que uma seleção alterada durante o ZIP não é encerrada.

O desenho desta rodada está em
`docs/plans/2026-08-27-pinta-members-full-review-corrections-design.md`.

## Arrastar no vetor: sem laço acidental e sem palco preso (06/09/2026)

Relato dela: "seleciono a forma e arrasto, aí seleciona o texto também e, se quero arrastar de
volta, trava". Quatro causas no `VectorStage`, todas corrigidas com teste:

- ⭐⭐ **A faixa da seleção (`VectorSelectionBar`) nascia no MEIO do clique e empurrava o palco
  54px** (ela estava no fluxo, só existia com seleção). O gesto de mover relia
  `getBoundingClientRect()` a cada `pointermove`, então o 1º movimento ganhava um delta falso de
  54px e a forma "teleportava" para longe do mouse; a criança pressionava onde a forma estava,
  acertava o FUNDO e o arrasto virava LAÇO, que pegava o texto vizinho. Dois remédios, os dois
  necessários: (1) **mover/redimensionar/girar medem o delta em coordenadas de TELA**
  (`startClient` + `docPerPx` capturados no `pointerdown`, `gesturePoint()`), imunes a qualquer
  salto de layout; (2) **a faixa SEMPRE ocupa o lugar dela** (`SelectionBarPlaceholder`: sem
  seleção vira a dica "Toque numa forma…", na MESMA altura de 54px; com a ferramenta de pontos e
  sem alvo, "Toque numa forma para mexer nos pontos dela."). Regra da casa, agora sem exceção:
  nada que aparece e some com a seleção fica no fluxo do palco.
- ⭐ **Gesto que nunca terminava = palco morto.** `endGesture` só rodava no `pointerup` do
  `<svg>`: soltar FORA dele com o capture perdido deixava o `gestureRef` preso e todo `pointerdown`
  seguinte era ignorado até recarregar. Agora `beginGesture()` (único caminho para abrir gesto)
  captura o ponteiro E instala `addPointerDragListeners(document)` para o solto; o `<svg>` ouve
  `onLostPointerCapture`; `endGesture` é idempotente e limpa os listeners; e um `pointerdown` com
  gesto vivo cujo ponteiro já não está capturado FECHA o resto (`gestureStillActive`).
  `safeSetPointerCapture` passou a devolver `boolean`.
- **Laço guloso.** Com a Selecionar, o `pointerdown` no fundo faz um hit-test (folga 4px +
  metade do contorno) ANTES de abrir o laço: forma sob o toque = MOVER (é o que salva o traço
  vazado do pincel, que o navegador só acerta no fio); trancada continua atravessando. Desde a
  revisão do lote (abaixo) o hit-test é o `hitMovableShapeAt` de `vector/hitTest.ts`, que olha a
  GEOMETRIA (a caixa do `hitShapeAt` fazia o miolo vazio de um traço virar mover). Caixa degenerada
  é toque se largura OU altura ficam abaixo de 3px de TELA (era `&&`, e em unidades do documento);
  o laço usa `boundsOverlap` (área em comum, estrito) em vez do `boundsIntersect` (`<=`, que pegava
  a caixa vizinha só tangenciando).
- **Caixa do texto mais justa**: `VECTOR_FONT_FAMILY_INFO` ganhou `ascent`/`descent` por família
  (0,78/0,22; caixa-alta 0,8/0,05) e `shapeBounds` do texto usa o topo em `y - ascent·fs` e a
  altura `asc + desc + (linhas-1)·1,2` (era um em inteiro acima da base + 1,2 por linha).
- **Alças só onde fazem sentido**: com a Selecionar e com as ferramentas de FORMA
  (`SHAPE_TOOLS`: ajustar o que acabou de desenhar); pincel/caneta/texto/mão não mostram alças, e
  `handleResizeDown`/`handleRotateDown` deixam o toque descer ao palco nesses casos.

Testes: `vectorUi.test.tsx` §"arrastar formas" (o texto não entra; palco que muda de lugar no
meio do gesto; arrasto que começa no fundo dentro da caixa move; solto no `document` fecha com um
undo; risco fino é toque), `geometry.test.ts` (caixa do texto; `boundsOverlap`),
`pickColor.test.ts` (traço vazado pela folga).

### Revisão do lote (06/09/2026, à tarde): as regras que ficaram

Um review do conserto acima achou um ALTO e sete médios/baixos, todos com regressão em teste:

- ⭐ **Mover antes do laço olha a GEOMETRIA, não a caixa** (`vector/hitTest.ts`,
  `hitMovableShapeAt`): forma com preenchimento (cor/degradê; figura e texto sempre) acerta pela
  caixa girada alargada pela folga + metade do contorno, e o círculo pela equação da elipse; forma
  SÓ de contorno acerta pela distância ao contorno (lados do retângulo, elipse amostrada em 32
  pontos, o segmento da linha, as arestas do polígono, o `d` do traço lido pelo `parsePathD` como
  polilinha dos seus pontos, controles inclusive, `Z` fecha). Pressionar no miolo vazio de um traço
  do pincel, de um círculo "sem cor" ou de uma polilinha abre o LAÇO. **Trancada nunca bloqueia**:
  a varredura pula escondida e trancada e a forma livre embaixo continua tocável (antes o código
  desistia na primeira trancada). O `hitShapeAt` da caixa segue sendo o do CONTA-GOTAS.
- **Toque × laço é em px de TELA, nos DOIS laços** (formas e nós): `w·zoom < 3 || h·zoom < 3` é
  toque. Em unidades do documento, um laço de 30px em zoom 16 media 1,9 e limpava a seleção.
- **Zoom no meio do gesto FECHA o gesto** (`useLayoutEffect` no `zoom`, via `endGestureRef`): o
  `docPerPx`/`startClient` do `pointerdown` deixam de valer com a rolagem do mouse ou Ctrl+=, e a
  forma fugia do cursor. O que já andou fica, com o undo dele; o resto do arrasto é ignorado.
- **Delta zero nunca grava desfazer**: mover com `dx = dy = 0` (toque parado, ou a grade que
  engoliu um passo de 3px), redimensionar com `fx = fy = 1` e girar com 0 graus saem SEM tocar o
  asset enquanto ele ainda é a base do gesto. Antes cada `pointermove` criava objetos novos (o `d`
  do traço re-serializado) e o `commitGesture`, que compara por identidade, gravava uma entrada
  VAZIA. Depois de um passo pintado o delta zero segue em frente (é a volta à base).
- **Trocar de quadro/tile com gesto vivo COMMITA** (`endGestureRef.current()` no efeito de
  `animationId`/`frameIndex`): a forma movida ganha a entrada de undo dela. A única exceção é o
  desenho em andamento, que é descartado como sempre foi (a prévia pertence ao documento que saiu
  e o commit cairia no quadro novo).
- **A faixa da seleção mede 54px em TODOS os ramos**: uma moldura só (`SelectionBarFrame`,
  `data-pin-selection-bar`, `px-3 py-1 border-b-2` sem `min-h`) e a altura no MIOLO (`min-h-11
  flex items-center`). O ramo dos pontos tinha o `min-h-11` no contêiner (44px com border-box) e
  o palco pulava 10px ao escolher uma forma sem pontos editáveis.
- **Sem capture, o `document` alimenta o gesto**: `beginGesture` lê o `boolean` do
  `safeSetPointerCapture` e, quando é `false`, o `onMove` do document encaminha o `pointermove`
  nativo ao `handlePointerMove` (que aceita um `StagePointer` simples, sintético ou nativo),
  filtrando os alvos dentro do `<svg>` para não ler o mesmo movimento duas vezes. Antes arrastar
  para fora do palco sem capture congelava a forma.
- **A ponte avisa quando FALHA**: `resyncToStudio` devolve `PintaStudioResyncResult`
  (`{updated:true}` | `{updated:false, reason?: 'not-linked' | 'failed', error?}`; `reason`
  opcional para o host de hoje seguir compilando), `useStudioResync` ganhou `onFailure` (chamado SÓ
  com `reason: 'failed'` ou promise rejeitada; tetos e raster ficam em silêncio) e o `EditorScreen`
  mostra `COPY.editor.studioSyncFailed`. Espelho do Molda.
- Também neste lote: `LayerRow` e `ShapeThumb` memoizados no painel Camadas (callbacks estáveis
  despachando por ref para a versão mais recente das ações) e o `doc` do `VectorEditorScope` em
  `useMemo` por asset + quadro (o objeto novo por render refazia o efeito das fontes e o contexto).

Testes: `vector/hitTest.test.ts` (geometria por tipo, trancada e escondida, `d` estranho),
`vectorUi.test.tsx` §"arrastar formas: a revisão do lote" (miolo vazio abre o laço; fio move;
trancada por cima não bloqueia; laço fino em zoom 16; zoom no meio do arrasto; grade com delta
zero sem undo; troca de quadro commita; movimento no `document` sem capture; segundo pointerdown
com captura de pé) e §"a faixa da seleção: uma moldura só" (os três ramos com a mesma estrutura),
`useStudioResync.test.tsx` (`failed` avisa, `not-linked` cala, rejeição avisa, raster falho cala;
o canvas é dublado no protótipo e restaurado).

## A linha pequena nasce: a régua do desenho é em px de TELA (26/09/2026)

Relato dela: "não consigo desenhar uma linha pequena, só a partir de um determinado tamanho".
A causa era um literal no `endGesture` do `VectorStage`: `bounds.width < 2 && bounds.height < 2`
em UNIDADES DO DOCUMENTO, ou seja 16 px de tela em zoom 8 (o default do sprite pequeno) e 32 em
zoom 16. O mesmo defeito que o laço já tinha pago em 06/09 (`MARQUEE_MIN_SCREEN_PX`), nunca
levado ao desenho. Quatro consertos, todos com teste (`vectorUi.test.tsx`, §"desenhar formas
pequenas"):

- **`DRAW_MIN_SCREEN_PX` (= 3, a régua do laço) mede a distância que a MÃO andou**, do
  `pointerdown` ao último `pointermove`, em px de tela. Não a caixa da forma: uma linha
  horizontal tem altura 0 e o polígono nasce com raio 1 até parado (por isso um toque com o
  Polígono criava um hexágono degenerado, e um com o Retângulo não criava nada). O gesto
  `draw` guarda `startClient`/`lastClient` e a PRÓPRIA prévia (`gesture.shape`): o `endGesture`
  não lê mais o `preview` do estado, que num gesto rápido ainda era o do `pointerdown`.
- **A decimação `BRUSH_MIN_POINT_DISTANCE` vale só para o pincel.** Para as formas, em zoom 16
  ela eram 5,6 px de tela e um arrasto de 4 px nunca atualizava a prévia.
- **A grade não colapsa a forma:** se o fim encaixado cai EM CIMA do começo mas a mão andou, o
  fim escapa da grade (o começo segue encaixado). A criança arrastou e viu o rastro, então algo
  tem que nascer; arrastos maiores que meio espaçamento seguem 100% na grade.
- ⭐ **As alças não roubam o toque da forma pequena** (`handlesUsable`, `HANDLE_MIN_SCREEN_PX =
  40`): com uma ferramenta de FORMA ativa, as oito alças de 14 px e a de girar só aparecem quando
  a forma recém-desenhada mede ≥ 40 px de tela nos dois eixos. Numa linha de 12 px elas a cobriam
  inteira e mais 7 px para cada lado, e o `pointerdown` da PRÓXIMA linha caía numa alça (que pára
  a propagação) e virava um redimensionamento. Ajustar a pequena é com a Selecionar (V), onde
  nada mudou. ⚠️ Com a Selecionar as alças também cobrem formas minúsculas; fica como melhoria
  futura. As alças levam `data-handle` para os testes.
  ⚠️ **Full review (26/09): a régua vale para a seleção MÚLTIPLA também.** A caixa medida é
  `transformBounds` (a da forma só OU a união das bounds da seleção), e as alças da união só
  são desenhadas sob `handlesUsable` (antes, sob `handlesActive`): com uma ferramenta de forma e
  duas formas selecionadas elas apareciam MORTAS e o toque nelas caía no palco e desenhava um
  retângulo em cima da alça (o `handleResizeDown` saía sem `stopPropagation`). Elas também
  levam `data-handle` agora.

## Régua e guias do palco (26/09/2026, só no editor de VETOR)

Pedido dela: "régua na área de desenho". Decisão dela: **só no vetor** (o pixel fica como está).
Réguas em cima e à esquerda do palco, em UNIDADES DO DOCUMENTO, acompanhando zoom e rolagem.

- **`components/editor/rulerTicks.ts`** (puro): os passos são POTÊNCIAS DE 2 (`RULER_STEPS`), não
  1/2/5/10, porque os documentos medem 16/32/64/256/2048 e a grade encaixa em 4/8/16: um sprite
  de 32 rotulado 0-8-16-24-32 lê melhor e casa com a grade. `rulerStep(zoom)` = o menor passo
  com rótulos a ≥ 40 px de tela; os traços pequenos ficam em um quarto (ou metade) do passo se
  couberem a ≥ 6 px. Zoom fracionário (o "Ajustar") funciona igual.
- **`components/editor/StageRulers.tsx`** (genérico: recebe a div rolável, o conteúdo e o
  tamanho do documento; um dia serve ao pixel): grid `--pin-ruler` (24 px) × `1fr` com canto,
  régua de cima, régua da esquerda (`<svg aria-hidden data-stage-ruler="x|y">`) e a CÉLULA do
  palco. **Nenhum `setState` em `scroll` nem em `pointermove`:** os traços são montados uma vez
  por zoom/documento e o deslocamento (canto do `<svg>` menos canto da régua) e o risquinho do
  cursor são escritos por ref no `transform`. Um `ResizeObserver` na div rolável E no conteúdo
  cobre zoom, painéis e janela (guardado por `typeof`: o happy-dom não o tem). Sem região viva
  de coordenadas, de propósito: um `role=status` a cada movimento do mouse inunda o leitor.
  O `VectorStage` embrulha o miolo (barras flutuantes + div rolável) UMA vez; as barras
  `.pin-float absolute top-2` passam a ser absolutas em relação à célula, ou seja, nascem
  abaixo da régua sem número mágico.
- ⚠️⚠️ **A árvore é a MESMA ligada e desligada** (full review 26/09): a raiz é sempre a mesma
  div (`pin-rulers grid` ligada, `flex` desligada), as réguas entram como um fragmento
  condicional na posição 0 e a CÉLULA fica sempre na posição 1. A primeira versão devolvia
  `<div>{children}</div>` desligada e a grade inteira ligada: o React desmontava e remontava a
  div rolável a cada toggle, e o `useWheelZoom` (que pendura o `wheel` nela UMA vez, deps
  estáveis) ficava preso na div morta: clicar em "Régua" (ou cruzar os 768 px) matava o zoom
  pela rolagem e devolvia o scroll ao centro. O teste prova que a div rolável é o MESMO nó
  antes e depois do toggle e que a rolagem ainda dá zoom (⚠️ comparação por booleano: um
  `toBe(nó)` reprovado faz o bun imprimir o DOM inteiro por minutos).
- **`RulerTicks` é `memo`** (`StageRulers.test.tsx`, com a sonda `onTicksRender`): o palco
  re-renderiza a cada `pointermove` de gesto, e os `ticks` já eram memoizados como DADO, mas o
  JSX `ticks.map(...)` era recriado e re-diffado (milhares de `<line>`/`<text>`) em cada render.
  Com o subcomponente e a identidade de `ticks`, o React pula a subárvore.
- **Nasce LIGADA** (`session.showRulers`; a grade nasce desligada porque suja o papel, a régua
  fica fora dele) e some na **tela estreita** (`!wide`): cada px vertical conta e uma tira de
  24 px é pouco para o dedo. Botão "Régua" na caixa (curationId `rulers`, no preset `livre`,
  fora do `essencial`), atalho **Shift+R** (o do Figma; Ctrl+R recarrega a página; as letras de
  ferramenta ignoram o Shift, então não colide). `useWheelZoom`/`zoomToFit` medem a div rolável,
  que já desconta a régua: seguem certos.
- ⚠️ happy-dom não faz layout: os testes afirmam DOM (`aria-hidden`, os rótulos por
  `data-ruler-label`, a árvore), nunca px. Testes: `rulerTicks.test.ts` e `vectorUi.test.tsx`
  §"régua do palco".

### Linhas-guia (26/09/2026): puxadas da régua, só na SESSÃO, só VISUAIS

Decisões dela, as duas explícitas: as guias **não ficam guardadas no desenho** (valem só
enquanto o editor está aberto) e **nada encaixa nelas** (são referência para o olho).

- **`vector/guides.ts`** (puro): `StageGuide {id, axis, pos}`, posições INTEIRAS em unidades do
  documento, `MAX_GUIDES = 32` (no teto `addGuide` devolve o MESMO array e a UI avisa com
  `guideLimit`). O módulo não exporta nada que o `maybeSnap` possa usar: o "não encaixa" é por
  construção, e `vectorUi.test.tsx` prova com um retângulo a 2 px da guia que nasce sem mexer.
- **Moram no `sessionStore`** (`guides`, `showGuides`, `guidesLocked`): por instância do editor,
  para TODOS os quadros/peças do desenho aberto (alinhar quadros de uma animação é o uso mais
  valioso), sem undo (como a grade, não são edição do desenho). Como não existem no asset, não
  há sanitize, migração nem filtro de export: SVG, PNG, GIF, folha, miniatura e Estúdio nunca as
  veem, por construção.
- **Criar:** `StageRulers.onRulerPointerDown` → `startGuideFromRuler` no `VectorStage`: uma
  fantasma tracejada (`data-guide-ghost`) segue o ponteiro por `addPointerDragListeners(document)`
  (não passa pelo `beginGesture`, porque o ponteiro não é do `<svg>` e a captura nele falharia);
  soltar DENTRO da div rolável cria, fora cancela. O ponto vem do `svgPoint` (o ponteiro da régua
  mapeado pelo retângulo do `<svg>`), com `clampGuidePos`. Puxar com as guias ESCONDIDAS as
  mostra de novo (Illustrator); antes nascia uma guia invisível, contando no teto.
- **Mover/apagar:** gesto `guideMove` (delta em px de tela × `docPerPx`, como mover forma);
  soltar FORA da div rolável (na régua, no canto, fora da janela) APAGA a guia. Enquanto o
  ponteiro está fora, a guia AVISA: `data-guide-leaving` no `<g>` (estado `leavingGuideId`, só
  nas bordas, como o `panning`), traço tracejado e cursor `not-allowed` (regra em `pinta.css`;
  o `<g>` tira o cursor inline nesse estado). `pointercancel` NÃO é soltar: a guia fica e volta
  para `gesture.start`. Zoom e troca de quadro já fecham qualquer gesto. **Só com a Selecionar,
  destravadas e sem o Espaço segurado** (`guidesInteractive`; `handleGuideDown` também sai
  cedo com `spaceHeld`, ANTES do `stopPropagation`, para o toque descer ao palco e fazer o
  pan): com pincel/formas o `<g data-guides>` fica `pointer-events: none` e o traço DESENHA por
  cima da guia (a mesma razão das alças). O cadeado "Travar as guias" cobre quem quer a guia
  fixa até com a Selecionar. ⚠️ Não há Delete com "guia selecionada" (exigiria um conceito de
  guia selecionada e um `keydown` concorrendo com o do Delete das formas); arrastar para fora e
  "Limpar as guias" cobrem o uso. Pendência de a11y declarada: criar/mover guia é gesto de
  ponteiro sem par de teclado.
- **Documento que encolhe:** `clampGuides(w, h)` no `sessionStore` (helper puro em `guides.ts`),
  chamado por efeito do `VectorStage` sobre `[doc.width, doc.height]`: guia com `pos` maior que
  o documento ficava invisível mas contava no teto e acendia o "Limpar". O hit-test é do
  NAVEGADOR (o `pointerdown` no `<g data-guide>`): `guideAt` foi apagada, ninguém a usava.
- **Desenho:** fúcsia `#d946ef` (distinta do azul `#00a0c8` da seleção e do cinza da grade),
  `1/zoom` de traço, com um traço TRANSPARENTE de `GUIDE_HIT_SCREEN_PX / zoom` (16 px de tela)
  por baixo como alvo do toque (`pointer-events: stroke` ignora a pintura). Renderizadas
  DEPOIS da grade e ANTES das alças.
- **Caixa:** os três botões (mostrar `Crosshair`, travar `Lock`/`LockOpen`, limpar
  `BrushCleaning`, desligado sem guias) são UMA entrada com UM id de curadoria (`guides`, no
  preset `livre`); atalho **Ctrl+;** (Illustrator; o `;` existe sem Shift no ABNT2). O cadeado
  tem rótulo FIXO ("Travar as guias") e só o `aria-pressed` muda, como o "Régua": alternar o
  rótulo E o pressed lia "Destravar as guias, pressionado" (sinal duplo); `guidesUnlock` saiu do
  copy.
- ⚠️ Nos testes o "soltar dentro" mede a div rolável, que no happy-dom tem retângulo zero: o
  helper `measureScroll()` (irmão do `measureStage`, no escopo do módulo) a mede. Testes:
  `vector/guides.test.ts`, `state/sessionStore.test.ts` e `vectorUi.test.tsx` §"guias" e
  §"régua e guias: os consertos do full review". ⚠️ O teste do pincel dispara o `pointerdown`
  NA GUIA (`[data-guide]`), não no `<svg>`: no `<svg>` ele passava em vácuo.

## O arrasto não grifa nada, e o texto volta a ser editável (18/09/2026)

Dois relatos dela no editor de VETOR, os dois já dados como corrigidos antes e os dois vivos na
staging.

### "quando seleciono um objeto e arrasto, se tiver texto, ele fica selecionado"

⭐⭐ **A correção de 06/09 (seção acima) leu isso como "o objeto de TEXTO entra no laço" e
consertou AQUILO** — e aquilo estava certo. O relato é outro andar: a **seleção nativa do
navegador**. Até aqui o pacote inteiro não tinha **uma linha** de `user-select` (a única ocorrência
era o `TilePicker` do mapa), e os dois commits de 06/09 não acrescentam nenhum `preventDefault` de
ponteiro nem tocam o CSS.

- **MEDIDO no playground com o ponteiro de verdade** (arrastando o texto do desenho até as dicas
  do topo): sem a regra, a seleção pega **457 caracteres** da interface e **termina no `<text>` do
  próprio desenho** — é literalmente o "se tiver texto, ele fica selecionado". Com a regra: **0**.
- ⚠⚠ **A regra mora na ÁREA (`[data-pinta-theme] .pin-work`), não só no palco.** Medi as duas:
  com ela só no `.pin-stage`, o texto do DESENHO sai da seleção (conteúdo com `none` fica de fora
  até quando a seleção passa por cima dele) **mas os rótulos em volta continuam azuis**. A `.pin-work`
  cobre os TRÊS editores (`EditorScreen` do pixel e do vetor, `TilemapEditor` do mapa).
- ⚠⚠ **E ela DEVOLVE `user-select: text` a `input`/`textarea`/`[contenteditable]` de dentro.** Sem
  isso a criança perde o clique duplo e o arrastar dentro do nome do desenho, do campo do hex e da
  caixa do texto (conferido no navegador: o `<textarea>` do diálogo está DENTRO da `.pin-work` e
  volta a `text`).
- ⚠ Fora de camada, como todo este arquivo: a utilitária `select-none` mora em `@layer utilities`
  e perderia para qualquer regra sem camada.
- ⚠ **O que MASCARAVA o defeito nas primeiras medições:** o `setPointerCapture` do palco já
  impede a seleção quando o arrasto começa DENTRO do `<svg>`. Só reproduz com o gesto real dela,
  que começa na forma e cruza a interface. Testar isso no `bun test` é impossível (happy-dom não
  tem seleção nativa nem layout): o que o `styles/tokens.test.ts` trava é o CONTRATO (a regra
  existe, tem o prefixo do WebKit, fica fora de camada e os campos voltam DEPOIS dela).

### "não estou conseguindo editar um texto, quando seleciono para editar ele apaga"

Eram DOIS caminhos com o mesmo sintoma, e o segundo explica o "apaga":

1. ⭐⭐ **Ferramenta Texto em cima de um texto que JÁ EXISTE** — o gesto intuitivo.
   `handleShapePointerDown` saía cedo **sem `stopPropagation`** quando a ferramenta não é
   Selecionar/Editar-pontos, o evento borbulhava para o `<svg>` e caía em
   `setTextDialog({mode:'new'})` + `setTextValue('')`: a janela abria **vazia**, e salvar criava um
   SEGUNDO texto por cima do primeiro. Agora ela abre a edição DAQUELE texto (`abrirEdicaoDeTexto`
   é o ponto único dos dois caminhos). ⚠ Trancada segue atravessando, como no resto do palco.
2. ⭐ **Duplo clique com a Selecionar num texto pequeno.** Depois do 1º clique a forma já está
   selecionada e as **oito alças de 14px de TELA** são desenhadas por cima dela; num texto pequeno
   elas cobrem quase todo o glifo, o 2º clique acerta uma alça e, como os dois cliques tiveram
   alvos diferentes, o navegador dispara o `dblclick` no **ancestral comum** (o `<svg>`) — o
   `handleShapeDoubleClick` da forma nunca roda. A rede é o `handleStageDoubleClick` do palco, que
   vale não importa em qual peça cada clique caiu (só dentro da caixa do texto selecionado, com a
   folga das alças). É por isso que o defeito era INTERMITENTE: em zoom alto o texto fica maior
   que as alças e o caminho de sempre funciona.
- ⭐⭐ **E a tremida de 1-2px desse 2º clique era um redimensionamento DE VERDADE:** no texto o
  `scaleShape` escala o `fontSize` com fator de até 0,05 (`geometry.ts`, piso 6), ou seja a palavra
  praticamente sumia — a leitura literal do "ele apaga". Entrou o **`alcaAindaParada`**: um limiar
  de 4px de TELA para as alças de redimensionar e girar, em LATCH (passou uma vez, o gesto segue
  inteiro até o solto, inclusive voltando para perto do começo). Mover não tem limiar: ele já tem
  a guarda de delta zero, e um passo de 1px lá não destrói conteúdo.
- **Provado no navegador:** com a ferramenta Texto, clicar no texto abre "Mudar o texto" com o
  conteúdo dentro, e o palco segue com UM texto só.
- Testes: `vectorUi.test.tsx` §"editar um texto no vetor" (5 casos; os três consertos provados por
  MUTAÇÃO). ⚠⚠ **Gotcha do teste:** a alça é `rect[width="14"]`, NUNCA `rect[stroke="#00a0c8"]`
  — esse seletor casa PRIMEIRO com a moldura tracejada da seleção, que é `pointerEvents: none`,
  deixa o toque descer ao palco e vira um laço cujo solto LIMPA a seleção (dois testes meus
  passaram a mentir por isso antes de eu achar).

### Full review do lote (18/09/2026) — o que ele mudou

Três revisores (estado/eventos · CSS/cascata/criança · testes). Os achados que viraram código:

- **Recuperação de desenho ausente:** o painel compartilhado recebe `recovery`, fora do corpo recolhível, e mantém o aviso e as ações para escolher/criar um desenho visíveis. A conferência normal permanece no corpo. `TaskBriefPanel.test.tsx` cobre a recuperação com o painel recolhido.
- ⭐ **[MÉDIO] A rede do duplo clique usa o `shapeHitAt`**, não o `shapeBounds`: aquele trata a
  ROTAÇÃO (a caixa a ignora, e está documentado), então num texto girado a primeira versão
  errava nos dois sentidos — em cima do glifo não abria, e no vazio abria. Trava PURA em
  `vector/hitTest.test.ts` ("TEXTO girado"), com o anti-vácuo do mesmo ponto sem o giro.
- **Vínculo inicial de arte:** somente uma missão com uma única parte e nenhuma entrega pode propor o vínculo inicial. O editor faz flush antes e o host confirma a gravação na conta; várias partes exigem associação explícita. Atualizações de recolhimento não gravam progresso.
- **[MÉDIO] `openAsset`/`closeEditor` do contexto viraram `useCallback`**: o `context` depende do
  adapter, e com eles nascendo inline o `onOpenCard` da galeria mudava de identidade a cada clique
  na seta, quebrando o `memo` de TODOS os cartões — contra o invariante escrito no próprio
  `AssetCard`.
- **[BAIXO] Texto TRANCADO com a ferramenta Texto AVISA** em vez de atravessar: atravessando, ele
  caía no palco e criava um texto novo por cima, reproduzindo o "selecionei para editar e ele
  apagou" justamente para a forma que a criança protegeu.
- **[BAIXO] `[contenteditable]:not([contenteditable="false"])`** no lugar de `[contenteditable="true"]`:
  o atributo vale sem valor e como `plaintext-only`.

E o que os revisores acharam nos TESTES deste lote (todos meus):
- o helper `corpoDe` do `styles/tokens.test.ts` casava o seletor por string EXATA e quebrou quando
  o biome partiu o seletor em três linhas — e a asserção de ordem que ele carregava era
  **silenciosamente vácua** (`indexOf` de um literal que não existe devolve -1, e qualquer índice
  é maior que -1). Hoje compara NORMALIZADO e a asserção de ordem SAIU: ela afirmava um
  invariante FALSO, porque valor herdado perde para qualquer declaração que case o elemento,
  independentemente de ordem e de especificidade;
- `toContain('mb-2')` passa com `mb-20` (virou `classList.contains`);
- `seta.querySelector('button')` era quase inerte (a seta É o botão): virou
  `seta.contains(botao)`, que é o invariante de verdade.

⚠ **Medido só com ponteiro.** A folha declara `-webkit-user-select` porque o iPad é o alvo
principal do Pinta, mas a prova que existe é de mouse. `-webkit-touch-callout` segue com a regra
do navegador. Vale reconferir no aparelho o callout de toque longo e as alças de seleção dentro
dos campos.
⚠ Efeito colateral aceito: com a regra na área, as mensagens dos diálogos do editor (que o Pinta
renderiza INLINE dentro da `.pin-work`) deixaram de ser selecionáveis. Só `input`/`textarea` e
`contenteditable` voltam.

## Shift redimensiona sem esticar + quais cantos arredondar (30/09/2026)

Dois pedidos dela no editor de VETOR: "ao redimensionar um item e pressionar Shift, redimensionar
proporcionalmente" e "ao arredondar os cantos, em vez de só arredondar todos, poder escolher qual
canto arredondar". Decisão dela para o segundo (AskUserQuestion): **um raio só + quatro botões em
grade 2x2 no MESMO painel** (canto ligado usa o raio do slider, desligado fica reto), e não um raio
por canto.

### Shift nas alças (`resizeFactors`, `components/editor/vector/vectorTools.ts`)

- O `shiftKey` sempre chegou ao gesto (`StagePointer` o carrega), mas o ramo `resize` do
  `VectorStage` nunca o lia. A conta dos fatores virou o helper PURO
  `resizeFactors(handle, anchor, start, point, proportional)`, e o palco o chama com
  `event.shiftKey` lido VIVO a cada `pointermove` (do evento do React ou do `pointermove` nativo
  do `document`): apertar ou soltar o Shift no meio do arrasto troca o modo no próximo movimento,
  sem estado acumulado, porque os fatores são sempre recalculados sobre a `base` do gesto. Ordem:
  grade PRIMEIRO, Shift depois (a mesma do desenho de formas).
- **Canto** com Shift: UM fator, a PROJEÇÃO do ponteiro na diagonal âncora→início
  (`f = ((P−A)·(S−A)) / |S−A|²`). Numa seleção não quadrada isso NÃO é a média dos
  dois fatores (anti-vácuo do teste: seleção 2:1 dá 1,7, não 1,25). **Lado** com Shift: o
  fator do eixo arrastado vale para os dois, em torno do meio do lado oposto (a âncora de
  sempre).
- Os fatores saem CRUS; quem clampa segue sendo o `clampFactor` do `scaleShape` (mínimo 0,05,
  nunca vira do avesso). `|S−A| = 0` devolve 1 e cai no guard de no-op.
- ⚠️ Com a GRADE ligada e Shift, a grade encaixa o PONTEIRO, não a forma: o fator projetado dá
  lados fracionários (no desenho de formas o `constrainPoint` depois do snap mantém o lado em
  múltiplos da grade; aqui não há como servir aos dois eixos). Aceito, e vale dizer antes de
  alguém achar que é defeito.
- Herdado, não mexer: forma girada tem as alças dentro do `<g rotate>`, mas a conta é em
  coordenadas não giradas; o proporcional herda isso (um fator só distorce MENOS que dois).
- Toque não tem Shift: cai no livre, nada quebra. Um alternador "manter a proporção" no painel
  seria a via do tablet (backlog, ninguém pediu).
- Ajuda: entrada `resizeProportional` (`Shift+Arrastar`, `bound: false`) no catálogo e uma dica
  rápida do vetor ("puxar a beirada da caixa": a UI nunca chama os quadradinhos de "alça", e a
  regra do copy é sem jargão). Testes: `vectorTools.test.ts` (`resizeFactors`) e
  `vectorUi.test.tsx` §"Shift redimensiona sem esticar" (canto vira 104×104 em vez de 128×80;
  lado, com `y="-16"` provando a âncora no lado oposto; Shift solto no meio).

### Cantos por canto (`vector/rectCorners.ts`, a fonte ÚNICA)

- **Modelo**: o rect ganhou `corners?: [tl, tr, br, bl]` (horário a partir de cima-esquerda, a
  ordem do `border-radius`). `rx` continua OBRIGATÓRIO e é o MAIOR raio: um bundle antigo em cache
  arredonda os quatro com ele (degrada para redondo, nunca descarta a forma). Invariantes do
  normalizador `rectCornerFields`: raios iguais → só `rx`, sem a chave (todo retângulo que já
  existe atravessa byte a byte); diferentes → `corners` + `rx = max`; cada raio clampado a
  `min(w, h) / 2` (o que garante que vizinhos nunca passam do lado; um canto sozinho maior que
  isso, até `min(w, h)`, fica para quando ela pedir). O sanitize aceita `corners` só como 4
  números finitos e, se for lixo, descarta SÓ o campo (o retângulo fica, com o `rx` cru).
  ⚠️ A tupla é imutável: `animation/frames.ts` clona raso e compartilha o array entre quadros
  duplicados; toda escrita passa por `rectCornerFields`/`withRectCorners`, que criam tupla nova.
- **Render**: o `<rect>` do SVG só tem um `rx`, então canto não uniforme sai como `<path>` pelo
  `roundedRectPathD` (`svg.ts`): só M/L/C/Z absolutos (o dialeto do `parsePathD`, sem `A`), um
  quarto de círculo por cúbica (`QUARTER_CIRCLE_KAPPA`). O `shapeGeometryAttrs` decide pela
  PRESENÇA da chave, não pelos raios efetivos: o `rx` legado sem clamp continua saindo cru.
  `VectorFrameSvg` já pega a tag dinamicamente, então palco, miniaturas, máscara (`clipPath`),
  SVG/PNG/GIF/folha/tileset/tilemap/ZIP/ponte e biblioteca do Estúdio saem certos pelo funil.
- **Uma geometria, três consumidores**: `rectCornerArcs` devolve os quatro cantos (tangências,
  controles, centro, ângulo) e `svg.ts`, `pathNodes.ts` (um nó por canto reto, dois por canto
  redondo; os oito de sempre quando os quatro são redondos) e `flatten.ts` (`rectRing`, agora a
  partir de cima-esquerda; o reto continua `[tl, tr, br, bl]`) só compõem em cima. O módulo não
  importa nada de runtime (só tipos): `model.ts` o consome e `geometry.ts` importa valores de
  `model.ts`; um import de runtime fecharia o ciclo.
- `scaleShape` encolhe cada canto pelo menor fator e normaliza; `flipShape` TROCA os cantos de
  lado (h: tl↔tr e bl↔br; v: tl↔bl e tr↔br); `animatedSvg` recusa interpolar rect com
  `corners` (o `<path>` não tem `x/y/width/height/rx`) e cai no `visibility` discreto.
  `hitTest.ts` segue ignorando o raio (pré-existente): com raio grande, tocar perto da quina,
  fora do arco, ainda pega a forma (pelo slider, teto 24, a zona é ~10 unidades, a mesma do
  `rx` uniforme de antes; melhoria possível: `rectOutline` sobre `rectCornerArcs`). Dois
  cantos vizinhos que se encontram (raio = metade do lado) deixam dois nós coincidentes no
  editar os pontos, como a pílula uniforme de antes (o `svg.ts` deduplica o `L` de tamanho
  zero; o `pathNodes.ts` não). Aceitos.
- **UI** (`VectorPropertiesPanel`): no painel "Cantos arredondados", abaixo do slider, um
  `<fieldset>` com a legenda visível "Quais cantos arredondar" (intenção, não estado: a grade
  também mostra o que está ARMADO para o próximo retângulo) e quatro `IconButton` em grade 2x2
  (`SquareRoundCorner` do lucide girado por classe; rótulo FIXO + `aria-pressed`, a régua do
  cadeado das guias). Custa ~115px na Aparência; a régua de encaixe da coluna não roda ao
  crescer, a coluna rola (regra do accordion). O título do painel mostra o MAIOR raio
  (`[8,0,0,0]` → "Cantos arredondados: 8"), coerente com o slider.
  - O slider é o raio dos cantos LIGADOS, e com os quatro desligados ele religa os quatro (senão
    ficava morto: o polegar voltava a 0 sem explicação). Ele também ARMA o escopo com a máscara
    da forma: passar por 0 colapsa os cantos em `rx` e a grade passa a ler o escopo, então voltar
    a 1 devolve o mesmo padrão em vez de os quatro.
  - Com rect redondo selecionado a grade mostra os cantos dele e edita na hora (canto que liga
    ganha o `rx` da forma, os já redondos ficam, o que desliga vai a zero; cada toque = um
    desfazer). Com rect todo reto selecionado, ou sem seleção, ela mostra a máscara
    `rectCorners` do escopo (o PRÓXIMO retângulo; `makeRect` ganhou o 5º parâmetro); religar
    um canto no reto usa o raio já armado no slider, e sem raio nenhum só arma (o
    `withRectCorners` devolve a mesma referência e o `updateFree` não grava desfazer vazio).
  - Rect TRANCADO selecionado (só pela linha do Camadas): nem a máscara do próximo arma; o toque
    e o slider levam ao toast do cadeado (a régua do `freeForStyle`).
- ⚠️ Testes que consultam `rect[fill=…]` no palco só valem para o retângulo uniforme: com um
  canto desligado a forma é `path[fill=…]`. Testes: `rectCorners.test.ts`, `model.test.ts`,
  `svg.test.ts`, `flatten.test.ts`, `pathNodes.test.ts`, `geometry.test.ts`,
  `animatedSvg.test.ts`, `wire.test.ts` (fixture com `corners`) e `vectorUi.test.tsx` §"quais
  cantos ficam redondos" (9 casos, inclusive trancado, slider por zero e raio armado).

### Full review do lote (30/09/2026, 3 revisores)

Rodado logo depois de escrever, porque código novo de uma sentada é código que ninguém revisou.
Lentes: geometria/modelo · estado/eventos/UI · UX/copy/docs. Nenhum ALTO. O que virou código:

- **[MÉDIO] Slider morto com os quatro cantos desligados**: o `radiiFromMask` de uma máscara
  vazia dava `[0,0,0,0]` e o `withRectCorners` devolvia a mesma referência a cada movimento.
  Agora a máscara vazia vale `ALL_CORNERS`.
- **[MÉDIO] Rect trancado armava a máscara do próximo antes de o cadeado falar** (e, com rect
  reto, o botão flipava junto do toast). O guard do cadeado passou para ANTES do `setRectCorners`
  e do `setRectRadius`, nos dois controles.
- **[MÉDIO] Passar o slider por 0 apagava o padrão de cantos**: em `rx` 0 a grade troca de fonte
  (forma → escopo) e o escopo ainda tinha a máscara de outra forma. O slider arma o escopo com a
  máscara da forma a cada movimento (o irmão `setRectRadius` já fazia isso com o raio).
- **[MÉDIO] Religar um canto num rect reto não fazia nada visível**: o canto ganha o raio já
  armado no slider (`s.rx || rectRadius`); só sem raio nenhum a forma fica e a máscara arma.
- **[MÉDIO] Copy**: a legenda dizia ESTADO ("ficam redondos") onde a grade mostra INTENÇÃO
  (quatro botões acesos num retângulo reto) → "Quais cantos arredondar"; os quatro rótulos
  seguem o vocabulário dos vizinhos ("na esquerda", como "Alinhar na esquerda"); "alça" saiu do
  copy ("puxar a beirada da caixa").
- **[MÉDIO] Cobertura**: os controles das cúbicas de tr/br/bl e o fecho com o canto de
  cima-esquerda RETO não tinham asserção exata: trocar o sinal do kappa num deles passava em
  1543 testes e dentava o canto (o `flatten` usa centro/ângulo, não os controles). Entraram as
  strings exatas dos três cantos sozinhos em `svg.test.ts` e os `c1`/`c2` dos quatro em
  `rectCorners.test.ts`; o teste do slider por zero ganhou o anti-vácuo (nenhum `<rect>` sobra).
- **[BAIXO]** `clampCornerRadii` com lado não finito devolvia NaN nos quatro (inalcançável: o
  sanitize checa `w`/`h` antes); virou 0. `data-corner` sem consumidor removido; comentário
  truncado no painel; e esta seção ganhou o custo de altura, o título com o maior raio, o
  clamp por canto e o `<fieldset>` no lugar do `role=group` do plano.
- **Decidido e aceito**: religar um canto num rect RETO usa o raio armado no slider embora o
  slider mostre 0 até o toque (uma ação sempre com resultado visível; o slider salta para o
  raio aplicado e um Ctrl+Z desfaz). Shift com a grade ligada encaixa o ponteiro, não a forma.

Refutados com prova (não reinvestigar): `shiftKey` chega pelas DUAS fontes (o `pointermove`
nativo do `document` é um `PointerEvent` cru); o guard `fx === 1 && fy === 1 && asset ===
base` só cala quando a forma JÁ está no tamanho da base; rotação do glifo → canto confere
pelo `d` do lucide; classes Tailwind existem; alvo de 40/44px; o `<fieldset>` zerado
(`m-0 border-0 p-0 min-w-0`) não é redundância (o pacote não importa o preflight); catálogo
de atalhos verde; hit-test, laço, Camadas, máscara, pathfinder e SVG animado não dependem da
tag `rect`. Sondados os 14 combos não uniformes de cantos: o `d` do `roundedRectPathD` é
byte-idêntico ao `editablePathToD(toEditablePath(shape))`, a área do anel do `flatten` bate
com a do `d` (±0,01, sinal positivo) e `fromEditablePath` devolve a mesma referência; o
normalizador é ponto fixo do sanitize; `scaleShape` nunca colapsa cantos pelo clamp
(`r·k ≤ min(w·fx, h·fy)/2`); nenhuma escrita `corners[i] =` no pacote; o members aceita o
campo (`additionalProperties: true`) e sanitiza com o MESMO código.

## Regras não-negociáveis

1. **NUNCA `fetch('data:')`** — bloqueado pelo `connect-src` da CSP do kids. Conversão data
   URL→Blob é `atob` (`export/png.ts dataUrlToBlob`).
2. **happy-dom NÃO tem canvas 2D**: `getContext()` é null E o `new Image()` nunca carrega — todo
   caminho de raster guarda o ctx ANTES do Image (senão a promise pendura a suíte; ver
   `svgToPngDataUrl`) e devolve null. `toDataURL` acima do teto do device devolve `"data:,"` sem
   lançar — os caminhos de PNG validam o prefixo (`pngOrNull`) p/ não baixar arquivo vazio com
   toast de sucesso.
3. **Compatibilidade com o Studio é por CONSTRUÇÃO** (geometria única pixel/vetor, ver acima).
   Testes reimplementam as fórmulas do runtime do Studio como guarda.
4. **Uint8Array/Int16Array vão DIRETO ao IndexedDB** (structured clone) — o codec RLE é só do
   `.pinta.json` de export (F6). `decodeBitmap` valida o teto ANTES de alocar (backup malicioso).
5. **Migração de kind SÓ via sanitize** (lazy, nunca em massa); kind novo/renomeado sem mapeamento
   = galeria "apagada".

## Testes

`bun test src` (happy-dom via bunfig/test-setup, padrão pensa). Fixtures de bitmap como
strings (`src/testing/fixtures.ts`); mock FUNCIONAL de idb-keyval em `src/testing/idbMock.ts`
(importar ANTES do código sob teste). Sem fake timers: testes passam `autosaveDelayMs` à factory
do editor, sem estado global entre arquivos. Gotcha:
update de store zustand fora de act → `await act(async () => Bun.sleep(0))`. happy-dom NÃO faz
layout — o fix do palco é testado por ATRIBUTOS width/height (`vectorSpriteUi.test.tsx`), nunca
por px reais.

## Comandos

`bun run typecheck` · `bun test src` · `bun run test:scripts` · `bun run check` (só lê;
nunca `check:fix` nem `--write` no pacote) · as conferências dos gerados e os runners reais
estão na primeira seção deste arquivo.

## Histórico / status

- **F1–F6 (07/2026, commit 5d5d4bf) — EM PRODUÇÃO (PR #65, main `e1f5ad1`, 09/07/2026)**: fundação + pixel, animações + preview
  (fps 🐢→🐇 gravado = o do export), ponte + plataforma kids (`/pinta` gate 3 estados, produto
  `pinta` R$97 no catalog), tiles com REMAP automático dos mapas, vetorial v1, export completo
  (ZIP organizado + `.pinta.json` + upscale).
- **REFACTOR "vetor de primeira classe" (07/2026, pós-5d5d4bf)**: criação em 4 passos
  (estilo→tipo), kinds `vector-sprite`/`vector-background` (migração do antigo `vector`)/
  `vector-tileset` com paridade TOTAL (animação com preview, peças, mapa, export com
  folha/receita/upscale, ponte); fix do palco vetorial invisível (svg sem dimensão); full review
  multi-agente com fixes (perda de traço do pincel, decodeBitmap sem teto, duplo clique na ponte,
  multi-touch, PNG vazio, contraste do selinho, Mão/pan, flip, teclado, zoom honesto do mapa,
  pintura incremental no arrasto do mapa). ZIP: a pasta `vetores/` MORREU — vetor sai em
  `personagens/`/`cenarios/`/`tilesets/` ao lado do pixel (+ `.svg` extra).
- **Missão funcional Pensa→Pinta:** `projectRef`, `PintaInitialIntent` e
  `PintaTaskSession` restauram contexto por `/pinta?missao=<id>`; o host busca e persiste a
  sessão no backend. Não use `sessionStorage` para o handoff.
- **Ponte de MÃO DUPLA com o Estúdio (08/2026, não commitado)**: `initialAssetId` (deep link
  `/pinta?desenho=`) + `resyncToStudio` (reenvio ao parar de desenhar). QA em browser real feito no
  playground (:5199): abrir pelo link, abrir-sem-reenviar, e o reenvio após um traço. Ver a seção
  dedicada.
- **Seleção + atalhos + zoom pela rolagem (08/2026, não commitado)**: ver a seção dedicada.
  QA em browser real feito no playground (:5199) para o pixel — duplicar+espelhar+arrastar,
  Ctrl+C/V, Delete, área vazia não seleciona, clicar fora desseleciona, âncora do zoom.
  **Pende QA no vetor e no mapa** (atalhos + rolagem) e em toque/tablet.
- **Editor de VETOR: paridade + recursos (08/2026, não commitado em main)**: ver a seção
  dedicada — layout espelho do pixel (coluna direita única w-68 com Prévia → Camadas → Cores →
  Aparência, slots de cor na caixa, faixa em largura total), palco de canto reto + papel branco,
  grade+snap, laço, multi-resize, barra flutuante, alinhar, painel Camadas + `hidden`, Caneta,
  texto reeditável, raio do retângulo, espaço-pan. Suíte 482 verde; QA de browser real pendente.
- **Misturar formas / pathfinder (08/2026, não commitado)**: unir, tirar a da frente, o pedaço em
  comum e o resto. Três módulos puros (`vector/flatten.ts`, `vector/polygonClip.ts`,
  `vector/pathfinder.ts`), zero dependência nova. QA em navegador FEITO (as quatro contas medidas em
  PIXEL de Chrome, inclusive o furo; e o fio inteiro no app: 2 formas → 1 traço, um desfazer devolve
  as duas). **Full review feito no mesmo lote: 3 achados**, sendo um de perda de desenho e um de
  altura da faixa que era PRÉ-EXISTENTE. Ver as duas seções dedicadas. **Pende o QA dela
  desenhando** e a legibilidade dos glifos no olho.
- **Bloco de aula, Fase 1 (15/08/2026, não commitado)**: subpath `./lesson` com `PintaLesson` +
  `PintaHandle`, curadoria da caixa nos três editores, persistência injetável + `onChange`,
  `assetToJson`/`assetFromJson` e `core/newAsset.ts`. 813 testes verdes. Ver a seção dedicada.
  **Pende QA em navegador e as Fases 2 e 3** (o bloco ponta a ponta e a cadeia entre aulas).
- **Pack por seleção + paletas personalizadas (25/08/2026, staging local `83da7ca3`/`7cff0467`/
  `ca0d56dd` + o lote de fixes do full review)**: "Baixar seleção" → `pack-pinta.zip` (mapa
  auto-inclui tileset) + paletas personalizadas embutidas no asset + biblioteca "Minhas
  paletas" na conta (item especial do canal de creations no kids; exclusão viaja por LÁPIDE).
  Full review no mesmo dia: 2 ALTOS (ressurreição da exclusão; 2-toques do Gerenciar furando)
  + 6 MÉDIOS + 5 BAIXOS corrigidos — ver as duas seções dedicadas. QA playground feito
  (inclui truncate do menu e o desarme do Gerenciar medidos no navegador); pende QA integrado
  no kids com nuvem.
- **Degradê inspeciona a forma selecionada + cópia dentro do papel (03/09/2026, staging
  `e89fb0d6` + o lote do full review)**: dois relatos dela em produção ("Cor do fim substitui a
  primeira"; "Ctrl+V nasce fora do papel"). Ver os bullets `inspectedFill` (conta-gotas do
  degradê) e `offsetInsideDoc` (área de transferência). Full review no mesmo dia (3 revisores):
  régua da cópia que ainda jogava formas médias para fora em papel pequeno e punha a SEGUNDA
  cópia em cima da original (ALTO); janela usando a primeira forma como molde da seleção inteira
  e "Tirar o degradê" morto num grupo (MÉDIOS); trancada como inspetora, figura, paleta muda na
  captura, foco do "+" (BAIXOS). Suíte (1175) + typecheck + biome verdes; QA em navegador no
  playground dos consertos.
- **A coluna direita nunca corta um painel (04/09/2026, staging `329ab2e9` + o lote do full
  review, no PR #155)**: relato dela ("a prévia está ficando cortada"). `shrink-0` no `Panel` +
  `.pin-scroll-y` nos DOIS editores e accordion por MEDIDA no vetor (Aparência recolhe primeiro,
  Cores por último, só ao abrir). Full review no mesmo dia (3 revisores): captura de cor
  protegida, coluna sem layout, anúncio ao leitor de tela, miniatura viva da Prévia, título que
  abre/recolhe, Cores recolhida sem botões mortos, degradê no pé das colunas. Ver o bullet em
  "Ajustes do VETOR". Suíte + typecheck + biome verdes; QA em navegador no playground.
- **Espessuras 0,5..3 + conta-gotas na janelinha do degradê (02/09/2026, EM PRODUÇÃO no PR #154)**: os
  presets foram substituídos em 10/10/2026 (ver "Espessura do contorno (10/10/2026)"); o conta-gotas segue
  em "Conta-gotas na janelinha de cor do degradê" nas seções do vetor.
  Full review no mesmo dia (3 revisores): 3 MÉDIAS corrigidas (request velha ao reabrir o Degradê
  na captura; forma sem cor roubando o toque; foco perdido ao reabrir) + baixas. Suíte (1154) +
  typecheck + biome verdes; QA em navegador no playground feito, inclusive dos consertos.
- **O conta-gotas pega a cor de uma IMAGEM (15/09/2026)**: relato dela ("o conta-gotas do vetor
  não está funcionando" + "dá para capturar a cor de uma imagem?") — eram o mesmo defeito, a
  figura. Ver o bullet `imageSampler` em "Cores por CANAL". **Full review no mesmo dia (3
  revisores: estado/eventos · lógica pura e testes · UX/a11y/copy/docs), 4 ALTOS + 6 MÉDIOS
  corrigidos:** teto do cache por CONTAGEM deixava figura ilegível para sempre num quadro com 9
  adesivos; o recado "toque de novo" era mentira (o toque não disparava abertura); a folga do
  hit-test não existia no mapeamento (mirar a beirada dava erro com a figura pronta); o efeito de
  sincronização zerava a cor recém-pega ao mover a figura; "sem cor" em silêncio era
  indistinguível do defeito original; e **nenhum teste distinguia os eixos `u`/`v`** (análise de
  mutantes: a implementação que os troca passava em 13 de 13 asserções). Suíte (1305) + typecheck
  + biome verdes; QA em navegador no playground com um PNG 2×2 de cores conhecidas.
- **Shift redimensiona sem esticar + quais cantos arredondar (30/09/2026, staging `c27ce700`
  + o lote do full review)**: ver a seção dedicada. Suíte + typecheck + biome verdes; QA em
  navegador no playground (proporção 1,333 mantida com Shift, caminho com três cúbicas no
  palco e no SVG baixado, Ctrl+Z, janela de atalhos). Full review no mesmo dia (3 revisores):
  6 MÉDIOS (UI/estado, copy, docs e cobertura) e BAIXOS corrigidos, nenhum ALTO.
- **Pendências**: QA em browser real (palco vetorial, fluxo estilo→tipo, animação vetorial
  ponta-a-ponta, peças/mapa vetoriais, export, ponte entre perfis, tema claro/escuro, touch,
  Cartão de Criação → Pinta pré-preenchido → asset vinculado → envio ao Estúdio; o lote novo do
  vetor: grade/snap/laço/camadas/caneta em touch e nos 3 kinds).
- **Backlog de produto conhecido (baixo)**: strings de UI soltas fora do copy.ts; auto-avançar no
  passo de tamanho; nome do estilo "Vetor" pode virar "Desenho de formas" se o QA com crianças
  mandar.
## Leitura privada de mundos PNG 5 (22/11/2026)

`export/pintaPngText.ts` captura bytes próprios, valida o PNG estático/CRC/tetos,
recusa iTXt Pinta duplicado antes de descomprimir e lê UTF-8 estrito. O zlib usa
os buffers explícitos da API pública de pako 3.0.1: no máximo 16 KiB por saída,
saldo + um byte junto do limite, checksum e consumo integral da entrada.
Não usar `slice` do Buffer para capturar bytes nem descompressão integral sem teto.
`regionImageLimits.ts` reúne o mesmo orçamento do escritor e do leitor.

`regionImageWorld.ts` combina essa extração com os planos Core, captura somente
PNGs inline dos destinos/recursos e confere geometria de folhas/artes e pixels
agregados, compartilhando URLs idênticas. Não busca rede ou caminhos de arquivo.
Retorna bytes/dados admitidos; IDAT e superfícies são decodificados pelos motores.
Ainda faltam os adaptadores e seus tetos temporários, inclusive os três destinos
Python, antes de ativar receitas/formatos públicos. Provas:
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/leitor-png-de-mundos-regionais-2026-11-22/`.

## Base Python independente do motor (22/11/2026)

`export/pythonSceneGeometry.ts` é a fonte única das funções Python de contorno,
animação e transformação afim. O compositor existente as embute com o mesmo
texto entregue; conferir `studio/scripts/gen-pinta-scene-python.ts --check`.
`export/pythonSceneRegions.ts` prepara somente células wire: cabeçalhos e teto
por mapa antes de base64, snapshot próprio, tentativa única e arrays i16 por
contexto. Cenas, referências, mundo, imagens e física ainda exigem seus leitores.
Não ativar formatos/receitas por essa base nem tratá-la como suporte completo em
Pygame, Pygame Zero ou Raylib 2D. Provas CPython e escopo em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/base-python-geometria-e-regioes-2026-11-22/`.

`pythonSceneDocument.ts` prepara cenas privadas 4 com a tabela gerada do Core,
semântica compartilhada pelos futuros adaptadores e planos de células. Tudo é
admitido antes do base64; tentativa única, resultado inteiro e inteiros nativos
após conservar a leitura binary64. O documento decodificado contém contextos de
células, não é JSON/wire. PNG, mundos, imagens e gameplay ainda exigem seus
loaders/adaptadores. Não ativar receitas por esse leitor. Provas:
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/admissao-python-de-cenas-regionais-2026-11-22/`.

`pythonPngText.ts` captura bytes imutáveis, confere o perfil PNG estático/CRC e
extrai iTXt com zlib limitado. Entrada/saída em janelas de até 16 KiB; fim exato,
UTF-8 estrito e somente o BOM inicial removido. Não usar `flush` como teto nem
repassar uma grande sobra comprimida a cada janela de saída. Não interpreta
JSON, IDAT/pixels ou mundos. Provas e comparação com o leitor JavaScript em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/leitor-png-python-compartilhado-2026-11-22/`.

`pythonRegionWorld.ts` compõe os leitores em um registro privado de mapas e
imagens. Admite todos os cabeçalhos/recursos e os tetos agregados antes dos
índices; devolve o mundo completo ou recusa. O medidor `pythonJsonWire.ts`
conserva o tamanho/projeção de JSON.stringify para a cena; não é JCS.
Não confundir CRC/perfil PNG com validação de IDAT/pixels ou superfícies: essa
prova pertence a cada adaptador. Os formatos públicos continuam inalterados.
Provas e limites em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/mundo-png-python-compartilhado-2026-11-22/`.

Os adaptadores regionais Python são privados e compartilham CenaRegional,
admissão e geometria. `pythonPygameRegional.ts` aplica tolerância float32 ao
pouso e entrega FRect; o padrão do núcleo segue a precisão dupla. `objetos()`
é iterador: não materializar conjuntos repetidos para achar a primeira porta.
Raylib nativo usa descarte explícito/context manager na thread da janela.
As provas CE/Wasm compõem o código no fonte do projeto QA; isso não instala
novos módulos no runtime público nem homologa PGZero/Raylib do navegador.
O fix de elipse subnormal deve conferir no gerador do pygame legado. Provas:
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/adaptadores-python-regionais-2026-11-22/`.

## "Meus desenhos" do Explorador (24/12/2026)

- Galeria em `src/components/gallery/explorador/`, sobre as peças comuns de `@sistemazero/ui`.
- Nome livre: a criança escreve qualquer nome; `core/freeName.ts` deriva o nome do arquivo e o projeto guarda `title?`.
- `title` entra na impressão digital do conteúdo; aba antiga recusa a chave e pede para atualizar.
- `MudancaGuardada` + `versoesGuardadas.ts`: escolha entre duas versões, com figura e data.
- Leitura que falha com a lista vazia mostra o erro, nunca "a primeira vez".
