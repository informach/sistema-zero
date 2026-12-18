/**
 * Copy do Pinta, 100% em português e centralizada — sem travessão, sem jargão.
 * Texto de UI vive AQUI (os componentes só referenciam), para revisão de tom
 * num lugar só.
 */
import type { PintaTemplateId } from '../templates/catalog'
import type { PintaAssetKind } from './project'

export const COPY = {
  automap: {
    areaError: 'Escolha uma área dentro do mapa.',
    sheetError: 'Uma folha mudou. Copie o antes de novo com as peças atuais.',
    loadingSheets: 'As peças ainda estão carregando. Tente de novo em um instante.',
    missingLayer: 'Uma camada das regras não está neste mapa.',
    locked: 'Destranque as camadas do depois antes de aplicar.',
    tooMuchWork: 'A área é grande demais para estas regras. Escolha uma área menor.',
    mapLimit: 'O resultado ultrapassa os limites do mapa.',
    invalidRule: 'Confira as camadas, o nome e o tamanho da regra.',
    saved: 'Regras guardadas no mapa.',
    stale: 'O mapa mudou. Confira antes de guardar.',
    captureArea: 'Escolha até oito camadas e um exemplo de até 16 por 16 casas.',
    captured: 'O antes foi copiado. Agora escolha a área e as camadas do depois.',
    equalSize: 'O antes e o depois precisam ter o mesmo tamanho.',
    noChanges: 'As regras não mudaram nenhuma casa nessa área.',
    applied: 'Regras aplicadas.',
    cancelled: 'Prévia cancelada.',
    invalidFile: 'Este arquivo de regras é inválido ou incompatível.',
    unreadable: 'O arquivo de regras não pôde ser lido.',
    column: 'Coluna',
    row: 'Linha',
    width: 'Largura',
    height: 'Altura',
    title: 'Regras por exemplo',
    useSelection: 'Usar área selecionada',
    layers: 'Camadas do exemplo',
    ignoreEmpty: 'Ignorar casas vazias no exemplo',
    name: 'Nome da regra',
    input: 'Copiar o antes',
    output: 'Guardar o depois',
    order: 'Ordem das regras',
    pick: 'Escolha uma regra',
    up: 'Subir',
    down: 'Descer',
    remove: 'Remover regra',
    variant: 'Guardar outro depois',
    /** Sorteia outra semente: as regras com mais de um depois escolhem de novo. */
    seed: '🎲 Sortear de novo',
    onPaint: 'Prévia ao pintar',
    show: 'Ver prévia na área',
    apply: 'Aplicar prévia',
    cancel: 'Cancelar prévia',
    importLayers: 'Camadas que vão usar as regras do arquivo',
    /** `layer`: the name of the matching layer in this map, or its number in the file. */
    importLayer: (rule: string, layer: string) => `Regra ${rule}, camada ${layer}`,
    pickLayer: 'Escolha a camada neste mapa',
    acceptImport: 'Guardar as regras do arquivo',
    cancelImport: 'Cancelar importação',
    import: 'Importar regras',
    export: 'Exportar regras',
    strokePreview: (n: number) =>
      `Prévia da pincelada e das regras. ${n} casas alteradas pelas regras.`,
    preview: (n: number) => `${n} casas na prévia.`,
    defaultName: (n: number) => `Regra ${n}`,
  },
  scene: {
    linkedMapMissing:
      'Uma porta aponta para um mapa que não está na galeria. Confira o destino dela.',
    linkedMapAmbiguous: 'Há mapas com o mesmo nome. Escolha uma referência de mapa para a porta.',
    linkedResourceMissing:
      'Falta um desenho usado por este cenário. Traga os desenhos que ele usa antes de enviar.',
    linkedResourceLimit: 'Este cenário usa muitos desenhos. Separe o mundo em pacotes menores.',
    keepResourceVersion: 'Guardar esta versão',
    keepTilesetVersions: 'Guardar as peças deste mapa',
    savedResourceName: (name: string, position: number) => `${name} (cópia guardada ${position})`,
    followTilesets: 'Acompanhar as peças da biblioteca',
    resourceLayoutChanged:
      'O tamanho ou o estilo das peças originais mudou. Escolha peças compatíveis antes de reconectar.',
    updateResourceVersion: 'Guardar a versão mais recente',
    followResource: 'Acompanhar o desenho da biblioteca',
    resourceLinked: 'Este objeto acompanha as mudanças do desenho na biblioteca.',
    resourceFrozen: 'Este objeto usa uma versão guardada. Mudar a biblioteca não muda esta versão.',
    resourceVersionLimit:
      'Este mapa já tem muitas versões guardadas. Tire as que não usa para guardar outra.',
    resourceMemoryLimit:
      'Estas versões ocupam muita memória. Use uma arte menor ou tire versões que não usa.',
    resourceMissing: 'Não encontrei o desenho original na biblioteca.',
    resourceAnimationMissing:
      'O original não tem esta animação. Escolha "Sem animação" para voltar a acompanhar a biblioteca.',
    resourceUnsupported: 'Você pode guardar versões de personagens, desenhos e peças.',
    resourceInvalid:
      'Não consegui guardar este desenho sem perder informações. O mapa continua como estava.',
    resourcePasteFailed:
      'Não consegui juntar as versões copiadas neste mapa. Tire versões sem uso e tente novamente.',
    clearUnusedVersions: 'Tirar versões que não uso',
    objectAnimation: 'Animação deste objeto',
    noObjectAnimation: 'Sem animação',
    missingObjectAnimation: 'Esta animação não foi encontrada',
    localImagesOnly: 'O mapa deve usar imagens locais dentro do pacote.',
    pathOutsideMap: 'O caminho saiu da pasta do mapa.',
    unpackedTooLarge: 'O pacote aberto passou de 128 MiB.',
    left: 'À esquerda',
    right: 'À direita',
    setCropAlignment:
      'Para guardar este pedaço, alinhe o deslocamento das camadas de peças à grade.',
    setCropBudget: (cols: number, rows: number) =>
      `Escolha um pedaço de até ${cols} × ${rows} casas para guardar como conjunto.`,
    setCaptureRefused: 'Não foi possível guardar esse pedaço sem mudar suas posições.',
    objectPasteFormat: 'Este mapa não consegue guardar esse grupo sem mudar suas posições.',
    scatterWorkLimit: 'Esta pincelada ficou muito grande. Espalhe em pedaços menores.',
    brushWorkLimit: 'Esta pincelada ficou muito grande. Pinte em pedaços menores.',
    brushStorageLimit: 'Não coube mais neste cenário. Apague um trecho ou crie outro mapa.',
    brushRefused: 'Não consegui pintar este trecho. Escolha a ferramenta de novo.',
    brushChanged: 'O cenário mudou. Comece a pincelada de novo.',
    gestureChanged: 'O cenário mudou. Comece de novo.',
    gestureRefused: 'Não consegui aplicar esta mudança. Tente de novo.',
    /** Janela focal (cenário grande): a frase de cada tropeço, sem termo técnico. */
    focal: {
      exitWithoutChange: 'Sair sem esta mudança',
      changeNotSaved: 'A última mudança não foi guardada. O cenário ficou como antes.',
      saveError: 'Não consegui guardar esta mudança. O cenário ficou como antes.',
      refused: 'Não consegui fazer esta mudança. O cenário ficou como antes.',
      needsAdvanced: 'Esta mudança só dá para fazer no Avançado. Toque em Avançado.',
      changedElsewhere: 'O cenário mudou em outro lugar. Volte e abra o cenário de novo.',
      windowError: 'Não consegui mostrar esta parte do cenário.',
    },
    nestedSet: 'Solte os conjuntos deste pedaço antes de guardar outro conjunto.',
    mapPanels: 'Peças, camadas e detalhes',
    dimensions: (cols: number, rows: number, layers: number) =>
      `${cols} × ${rows} · ${layers} camadas`,
    budget: (cells: number, max: number) =>
      `${cells.toLocaleString('pt-BR')} de ${max.toLocaleString('pt-BR')} células`,
    removeFrame: (frame: number) => `Tirar o quadro ${frame}`,
    dynamicPecasDe: (p0: string | number, p1: string | number, p2: string | number) =>
      `Peças de ${String(p0)} × ${String(p1)}.\n${String(p2)}`,
    dynamicPecasDe2: (p0: string | number, p1: string | number, p2: string | number) =>
      `Peças de ${String(p0)} × ${String(p1)}.\n${String(p2)}`,
    dynamicPecasDe3: (p0: string | number, p1: string | number) =>
      `peças de ${String(p0)} × ${String(p1)}`,
    dynamicPecas: (p0: string | number, p1: string | number) =>
      `${String(p0)} × ${String(p1)} peças`,
    dynamicPecasDe4: (p0: string | number, p1: string | number) =>
      `peças de ${String(p0)} × ${String(p1)}`,
    dynamicPorNoMapa: (p0: string | number) => `Pôr ${String(p0)} no mapa`,
    dynamicObjetosEscolhidos: (p0: string | number) => `${String(p0)} objetos escolhidos`,
    dynamicMover: (p0: string | number) => `Mover ${String(p0)}`,
    dynamicPosicao: (p0: string | number, p1: string | number) =>
      `Posição ${String(p0)}, ${String(p1)}`,
    dynamicTerreno: (p0: string | number) => `Terreno ${String(p0)}`,
    dynamicTerrenoNaPosicaoDaPeca: (p0: string | number, p1: string | number) =>
      `Terreno na posição ${String(p0)} da peça ${String(p1)}`,
    dynamicTerreno2: (p0: string | number, p1: string | number) =>
      `Terreno ${String(p0)} (${String(p1)})`,
    dynamicAnimacaoDaPeca: (p0: string | number) => `Animação da peça ${String(p0)}`,
    dynamicPecaDoQuadro: (p0: string | number) => `Peça do quadro ${String(p0)}`,
    dynamicDuracaoDoQuadroEmMilissegundos: (p0: string | number) =>
      `Duração do quadro ${String(p0)} em milissegundos`,
    dynamicFaltaOArquivoIncluaAsImagens: (p0: string | number) =>
      `Falta o arquivo ${String(p0)}. Inclua as imagens e folhas de peças no pacote.`,
    dynamicDesenhosForamTrazidosParaAGaleria: (p0: string | number) =>
      `${String(p0)} desenhos foram trazidos para a galeria.`,
    esteJogoPassouDe16MapasLigados: 'Este jogo passou de 16 mapas ligados por portas.',
    pontosXY: 'Pontos (x,y)',
    virarParaCima: 'Virar para cima',
    virarDeLado: 'Virar de lado',
    pecaDoDesenho: 'Peça do desenho',
    enter: 'Enter',
    escape: 'Escape',
    delete: 'Delete',
    backspace: 'Backspace',
    ctrlD: 'Ctrl+D',
    terrenosPropriedadesEAnimacao: 'Terrenos, propriedades e animação',
    detalhesDaPeca: 'Detalhes da peça',
    faltamPecasDeBordaOuCantoNeste:
      'Faltam peças de borda ou canto neste terreno. Prepare os encaixes.',
    guardarConjunto: 'Guardar conjunto',
    criarDoMeuJeito: 'Criar do meu jeito',
    nivelDasFerramentas: 'Nível das ferramentas',
    comecar: 'Começar',
    criarMais: 'Criar mais',
    avancado: 'Avançado',
    testarComPersonagem: 'Testar com personagem',
    arrowleft: 'ArrowLeft',
    arrowright: 'ArrowRight',
    arrowup: 'ArrowUp',
    arrowdown: 'ArrowDown',
    texto: '×',
    nenhumaPecaSolidaMarcada: 'Nenhuma peça sólida marcada.',
    crieOConjuntoSelecionandoUmPedacoDo: 'Crie o conjunto selecionando um pedaço do mapa.',
    deslocamentoEDistancia: 'Deslocamento e distância',
    deslocarX: 'Deslocar X',
    deslocarY: 'Deslocar Y',
    distanciaX: 'Distância X',
    distanciaY: 'Distância Y',
    desenhosDaBiblioteca: 'Desenhos da biblioteca',
    base: 'Base',
    guardarModeloDoObjeto: 'Guardar modelo do objeto',
    paraSoltarUseOTamanhoOriginalAlinhe:
      'Para soltar, use o tamanho original, alinhe à grade e gire em quartos de volta. O mapa também precisa ter espaço para as camadas.',
    soltarOConjunto: 'Soltar o conjunto',
    buscarNaBiblioteca: 'Buscar na biblioteca',
    buscarDesenho: 'Buscar desenho',
    oMapaInteiro: 'O mapa inteiro',
    navegarPeloMinimapa: 'Navegar pelo minimapa',
    minimapKeyboardHelp: 'Use as setas para passear. Home e End levam ao começo e ao fim do mapa.',
    camadas: 'camadas',
    de: 'de',
    celulas: 'células',
    desenhoDoObjeto: 'Desenho do objeto',
    emCima: 'Em cima',
    embaixo: 'Embaixo',
    centralizarNaHorizontal: 'Centralizar na horizontal',
    centralizarNaVertical: 'Centralizar na vertical',
    distribuirNaHorizontal: 'Distribuir na horizontal',
    distribuirNaVertical: 'Distribuir na vertical',
    copiar: 'Copiar',
    recortar: 'Recortar',
    colar: 'Colar',
    shiftToqueEscolheMaisDeUmObjeto: 'Shift + toque escolhe mais de um objeto.',
    organizarObjetos: 'Organizar objetos',
    organizar: 'Organizar',
    oTesteAceitaAte16MapasLigados: 'O teste aceita até 16 mapas ligados por portas.',
    testarMeuMapa: 'Testar meu mapa',
    useAsSetasOuOsBotoesAs: 'Use as setas ou os botões. As portas levam aos mapas da biblioteca.',
    preparandoOMapa: 'Preparando o mapa…',
    testeComOPersonagem: 'Teste com o personagem',
    cenarioComPersonagemFundoEFrente: 'Cenário com personagem, fundo e frente',
    recomecar: 'Recomeçar',
    propriedades: 'Propriedades',
    adicionarPropriedade: 'Adicionar propriedade',
    conjuntoInvalido: 'Conjunto inválido',
    terrenoInteligente: 'Terreno inteligente',
    terreno: 'Terreno',
    pintarPecaPorPeca: 'Pintar peça por peça',
    choosePreparedTerrain: 'Escolha um terreno para pintar com as bordas prontas.',
    paintTerrainColor: (name: string, index: number) => `Pintar ${name}, cor ${index}`,
    terrainPaintColors: 'Cores do terreno',
    libraryHelp: 'Toque para colocar ou arraste o desenho até o cenário.',
    libraryDropHint: 'Solte dentro do cenário para colocar. Esc cancela.',
    libraryCancelled: 'Arrasto cancelado. Seu cenário continua como estava.',
    libraryUnavailable: 'Não foi possível colocar aqui. Confira a camada e o espaço para objetos.',
    libraryPlaced: (name: string) => `${name} colocado no cenário.`,
    libraryPreview: 'Prévia do desenho no cenário',
    scatterObjects: 'Espalhar desenhos',
    keyboardMapHelp:
      'Use as setas para escolher uma casa e Enter para usar a ferramenta. Linha, retângulo e seleção usam dois pontos. Esc cancela. Ctrl+Home vai ao começo e Ctrl+End ao fim do mapa.',
    keyboardMapAnchor: 'Primeiro ponto escolhido. Enter termina; Esc cancela.',
    scatterWith: (name: string) => `Pinte com ${name}.`,
    scatterChoose: 'Selecione um desenho ou conjunto no cenário para usar como pincel.',
    scatterWidth: 'Tamanho do pincel (casas)',
    scatterSpacing: (value: number) => `Distância entre centros: ${value} casas`,
    scatterSeed: 'Número da variação',
    scatterRotate: 'Variar o giro',
    scatterMirror: 'Variar o lado',
    scatterHelp: 'Arraste no palco para ver. Solte para colocar. Esc cancela.',
    scatterCancelled: 'Espalhamento cancelado. O cenário continua como estava.',
    scatterLimit: 'Este trecho passa do limite de objetos. Cancele e pinte um trecho menor.',
    scatterRefused: 'Não coube na sua criação. Tente um trecho menor.',
    scatterEmpty: 'Nenhum desenho neste trecho. Aumente a quantidade ou pinte uma área maior.',
    scatterPreviewCount: (count: number) => `${count} desenhos na prévia. Solte para colocar.`,
    scatterPlacedCount: (count: number) => `${count} desenhos colocados no cenário.`,
    novoTerreno: 'Novo terreno',
    prepararAsPecasDoTerreno: 'Preparar as peças do terreno',
    nome: 'Nome',
    encaixe: 'Encaixe',
    pelosCantos: 'Pelos cantos',
    pelasBordas: 'Pelas bordas',
    cantosEBordas: 'Cantos e bordas',
    marqueOndeOTerrenoTocaAPeca: 'Marque onde o terreno toca a peça',
    prepareTambemAsPecasDeBordaE: '. Prepare também as peças de borda e canto.',
    corDoTerreno: 'Cor do terreno',
    maisUmTerrenoNesteEncaixe: 'Mais um terreno neste encaixe',
    corParaPintarOTerreno: 'Cor para pintar o terreno',
    espalharPecas: 'Espalhar peças',
    espalharComOPincel: 'Espalhar com o pincel',
    densidade: 'Densidade (',
    densidadeDe: (percent: number) => `Densidade (${percent}%)`,
    pecasSeparePorVirgula: 'Peças (separe por vírgula)',
    variacao: 'Variação',
    maisUmQuadro: 'Mais um quadro',
    oPacoteDoCenarioEstaPronto: 'O pacote do cenário está pronto.',
    naoFoiPossivelPrepararOPacote: 'Não foi possível preparar o pacote.',
    levarOCenarioCompleto: 'Levar o cenário completo',
    preparando: 'Preparando…',
    tiledJSONTMXETSX: 'Tiled (JSON, TMX e TSX)',
    jogoPhaser: 'Jogo Phaser',
    projetoPygame: 'Projeto Pygame',
    projetoGodot: 'Projeto Godot',
    umArquivoPassouDe32MiB: 'Um arquivo passou de 32 MiB.',
    naoEncontreiUmMapaTiledNoPacote:
      'Não encontrei um mapa Tiled no pacote. Traga o JSON ou TMX e as imagens juntos, ou em um ZIP.',
    naoFoiPossivelGuardarOMapa: 'Não foi possível guardar o mapa.',
    naoConseguiAbrirOZip: 'Não consegui abrir o arquivo ZIP. Ele pode estar incompleto.',
    oMapaNaoEUmJsonValido: 'O arquivo do mapa está incompleto ou não é um mapa do Tiled.',
    naoConseguiTrazerEsteMapa:
      'Não consegui trazer este mapa. Confira se ele foi salvo pelo Tiled e tente de novo.',
    trazerMapa: 'Trazer mapa',
    trazerMapaDoTiled: 'Trazer mapa do Tiled',
    fechar: 'Fechar',
    mapa: 'Mapa',
    asImagensEFolhasDePecasPrecisam:
      'As imagens e folhas de peças precisam estar no mesmo pacote. O resultado avisa o que não pôde ser convertido.',
    trazendo: 'Trazendo…',
    trazerParaAGaleria: 'Trazer para a galeria',
    conjuntoGuardado: (name: string) => `Guardei ${name} na biblioteca.`,
    conjuntoNaoGuardado: 'Não deu para guardar. Tente de novo.',
    nomeDoConjunto: (name: string) => `conjunto-${name}`,
    nomeDoModelo: (name: string) => `modelo-${name || 'objeto'}`,
    nomeDaPropriedade: (n: number) => `propriedade${n}`,
    personagemDoTeste: 'Personagem',
    bonecoDoPinta: 'Boneco do Pinta',
    vistaDoTeste: 'Jeito de ver',
    vistaDeCima: 'Vista de cima',
    vistaDeLado: 'Vista de lado',
    pular: 'Pular',
    andarParaAEsquerda: 'Andar para a esquerda',
    andarParaADireita: 'Andar para a direita',
    andarParaCima: 'Andar para cima',
    andarParaBaixo: 'Andar para baixo',
    comoAndarNoTeste:
      'Segure as setas ou as teclas W, A, S e D para andar. Na vista de lado, o espaço pula. As portas levam aos mapas da biblioteca.',
    lugarPerigoso: 'Cuidado! Esse lugar é perigoso. Você voltou para o começo.',
    comoDesenharAForma:
      'Toque para pôr cada ponto. Toque no primeiro ponto ou aperte Enter para terminar. Esc cancela.',
    pontoDaForma: (n: number) => `Ponto ${n}`,
    formaPrecisaDePontos: (n: number) => `Essa forma precisa de pelo menos ${n} pontos.`,
    formaCheiaDePontos: (n: number) => `Essa forma já tem ${n} pontos. Não cabe mais.`,
    areaVisivelNoMinimapa: 'Parte do mapa que aparece na tela',
  },
  appName: 'Pinta',
  gallery: {
    title: 'Meus desenhos',
    subtitle: 'Crie os personagens, cenários e peças dos seus jogos.',
    create: 'Criar novo',
    /** Faísca: o segundo bloco da abertura, que abre só os modelos prontos. */
    startFromTemplate: 'Começar de um modelo',
    /**
     * O cartão "Criar novo" que abre a grade (11/09/2026, a imagem-modelo): o título é o mesmo do
     * botão do cabeçalho e a dica é o que dá a ele um NOME próprio (os testes acham o botão do
     * cabeçalho pelo nome exato).
     */
    newCardHint: 'Comece um desenho do zero.',
    empty: 'Nada por aqui ainda. Toque em "Criar novo" para começar o seu primeiro desenho!',
    /**
     * O cartão de fechamento (faixa lilás): ONDE os desenhos estão. "Na sua conta" só com a nuvem
     * da conta ligada (o host diz); sem ela, "neste aparelho", nunca a promessa de uma nuvem que
     * não existe. Com a galeria vazia ele também aparece (é onde mora o "Trazer de volta").
     */
    savedAccount: (count: number) =>
      count === 0
        ? 'Nenhum desenho na sua conta ainda'
        : count === 1
          ? '1 desenho guardado na sua conta'
          : `${count} desenhos guardados na sua conta`,
    savedDevice: (count: number) =>
      count === 0
        ? 'Nenhum desenho neste aparelho ainda'
        : count === 1
          ? '1 desenho guardado neste aparelho'
          : `${count} desenhos guardados neste aparelho`,
    savedHint:
      'Tudo é guardado sozinho enquanto você desenha. Tem um arquivo do Pinta? Traga os desenhos de volta por aqui.',
    /** Faísca: trazer arquivo mora na área do responsável, então o cartão só fala do guardar. */
    savedHintFaisca: 'Tudo é guardado sozinho enquanto você desenha.',
    loading: 'Abrindo a sua galeria...',
    loadError: 'Não consegui abrir a sua galeria. Tente de novo daqui a pouco.',
    /** Bloco de aula: não há galeria por trás, então a copy fala do DESENHO. */
    lessonLoadError: 'Não consegui abrir o seu desenho. Recarregue a página daqui a pouco.',
    lessonBrokenAsset:
      'Esse desenho veio com algum problema. Use o botão Preciso de ajuda para avisar a equipe.',
    /** Veio pelo botão "Editar" do Estúdio, mas o desenho já tinha sido apagado. */
    drawingGone: 'Esse desenho não está mais aqui. Escolha outro na sua galeria.',
    drawingOpenError: 'Não consegui abrir esse desenho. Tente de novo.',
    retry: 'Tentar de novo',
    rename: 'Renomear',
    duplicate: 'Duplicar',
    remove: 'Apagar',
    removeConfirmTitle: 'Apagar este desenho?',
    removeConfirmBody: 'Ele vai sumir da galeria. Não dá para desfazer.',
    removeConfirm: 'Apagar',
    removeTilesetTitle: 'Estas peças estão sendo usadas',
    removeTilesetBody:
      'Antes de apagar este conjunto, apague os mapas abaixo ou crie versões deles com outras peças:',
    tilesetInUse: 'Estas peças ainda são usadas por um ou mais mapas.',
    drawingInUse: 'Este desenho ainda é usado por um mapa ou conjunto.',
    cancel: 'Cancelar',
    recoveredLocal:
      'Recuperei uma edição de outra janela numa cópia. Seus desenhos foram protegidos.',
    accountRemovalReturned:
      'Um desenho apagado aqui ainda estava na sua conta. Ele voltou para você conferir antes de apagar de novo.',
    accountRecovered:
      'A versão da conta está na galeria. Suas mudanças ficaram numa cópia neste aparelho.',
    storageBudget:
      'Sua galeria chegou ao limite de 32 MB. Apague um desenho ou uma figura grande para continuar salvando.',
    downloadAll: 'Baixar tudo',
    /**
     * Modo de seleção: baixar um PACK só com os desenhos marcados (o "Baixar
     * tudo" segue baixando a galeria inteira). O contador NÃO é role=status —
     * o da busca é o único status da tela.
     */
    select: 'Selecionar',
    selectionCount: (count: number) => (count === 1 ? '1 selecionado' : `${count} selecionados`),
    downloadSelection: 'Baixar seleção',
    selectionClear: 'Limpar',
    selectionMark: (name: string) => `Marcar ${name}`,
    selectionUnmark: (name: string) => `Desmarcar ${name}`,
    /** O pack levou junto as peças de um mapa marcado (sem elas o mapa não restaura). */
    selectionTilesetIncluded: 'Baixei também as peças do mapa.',
    /** Toast do pack: diz QUANTOS foram (o do "Baixar tudo" segue o downloadReady genérico). */
    downloadedSelection: (count: number) =>
      count === 1
        ? 'Baixei 1 desenho! Procure na pasta de downloads.'
        : `Baixei ${count} desenhos! Procure na pasta de downloads.`,
    /** Busca da galeria (sem teto de desenhos, ela é o que mantém a galeria navegável). */
    search: 'Buscar desenho',
    searchPlaceholder: 'Buscar por nome, tipo ou jogo',
    searchClear: 'Limpar busca',
    searchClearAll: 'Limpar busca e filtros',
    syncing: 'Buscando na sua conta os desenhos que ainda não chegaram…',
    /** Desenhos da conta feitos num Pinta mais novo que o desta página (não são abertos aqui). */
    newerFormat: (count: number) =>
      count === 1
        ? 'Um desenho da sua conta foi feito numa versão mais nova do Pinta. Atualize a página para ver.'
        : `${count} desenhos da sua conta foram feitos numa versão mais nova do Pinta. Atualize a página para ver.`,
    newerFormatReload: 'Atualizar a página',
    /** Só com a nuvem causal. O ZIP guarda os arquivos originais para a equipe; ele não restaura
     *  nada sozinho. Sem o canal de recados do host não há "Preciso de ajuda" na galeria, então
     *  esta frase não cita o botão. */
    retainedRecovery:
      'Algumas edições precisam das peças da versão anterior para abrir. Elas continuam guardadas neste aparelho. Avise a equipe e, se ela pedir, baixe os arquivos para enviar.',
    /** A mesma situação quando o host liga os recados: o pedido já leva o que a equipe precisa. */
    retainedRecoveryHelp:
      'Algumas edições precisam das peças da versão anterior para abrir. Elas continuam guardadas neste aparelho. Toque em Preciso de ajuda e a equipe arruma para você.',
    recoveryHelp: 'Preciso de ajuda',
    /** O toast depois do envio: curto, sem jargão, e diz que alguém vai cuidar. */
    recoveryHelpSent: 'Pronto! A equipe recebeu seu pedido e vai te ajudar.',
    /** A linha que fica no aviso, com o caminho até a conversa. */
    recoveryHelpAnswer: (where: string) => `A resposta aparece ${where}.`,
    recoveryHelpSeeConversation: 'Ver conversa',
    recoveryHelpError: 'Não consegui enviar o pedido. Tente de novo daqui a pouco.',
    downloadRetainedRecovery: 'Baixar arquivos para a equipe',
    retainedRecoveryUnavailable:
      'Não encontrei arquivos de recuperação disponíveis neste aparelho.',
    searchEmpty: 'Nenhum desenho combina com essa busca.',
    /** Filtros da galeria (chips): estilo e tipo. */
    filterStyle: 'Estilo',
    filterRole: 'Tipo',
    filterAll: 'Todos',
    filterRoles: {
      sprite: 'Personagem',
      background: 'Cenário',
      tileset: 'Peças',
      tilemap: 'Mapa',
    },
    /**
     * Nomes acessíveis dos chips (leitor de tela): distintos dos cartões "Pixel art"/"Vetor" do
     * "Criar novo", que ficam na mesma página atrás do modal.
     */
    filterAria: {
      allStyles: 'Mostrar todos os estilos',
      pixel: 'Mostrar só pixel art',
      vector: 'Mostrar só vetor',
      allRoles: 'Mostrar todos os tipos',
      sprite: 'Mostrar só personagens',
      background: 'Mostrar só cenários',
      tileset: 'Mostrar só peças',
      tilemap: 'Mostrar só mapas',
    },
    searchCount: (shown: number, total: number) =>
      shown === 1 ? `1 desenho de ${total}` : `${shown} desenhos de ${total}`,
    looseSection: 'Desenhos avulsos',
    restore: 'Trazer de volta',
    restoring: 'Trazendo…',
    restoreError: 'Não consegui ler esse arquivo. Ele é um arquivo do Pinta (.zip ou .pinta.json)?',
    restoreTooLarge: 'Esse backup é grande demais. Escolha um arquivo de até 32 MB.',
    restoreZipMissing: 'Esse ZIP não tem a galeria do Pinta.',
    restoreZipDuplicate: 'Esse ZIP tem mais de uma galeria do Pinta e não é seguro restaurá-lo.',
    restoreMissingTileset: 'Não encontrei as peças deste mapa, então ele ficou de fora.',
    zipError: 'Não consegui montar o arquivo agora. Tente de novo.',
    restoredOne: 'Trouxe 1 desenho de volta!',
    restoredMany: (count: number) => `Trouxe ${count} desenhos de volta!`,
    restoredMapBundle: 'Trouxe o mapa e as peças de volta!',
    restorePartial: ' Alguns ficaram de fora.',
    importImage: 'Trazer foto',
    importDecodeError: 'Não consegui abrir essa imagem. Tente um PNG ou JPG.',
    importTooLarge: 'Essa imagem é grande demais. Escolha um arquivo de até 20 MB.',
    importDone: 'Sua imagem já está na galeria!',
  },
  importImage: {
    loading: 'Abrindo a foto...',
    title: 'O que essa imagem vira?',
    asSprite: {
      emoji: '🦸',
      title: 'Personagem',
      description: 'A imagem inteira vira um personagem, pronto para animar.',
    },
    asBackground: {
      emoji: '🖼️',
      title: 'Cenário de fundo',
      description: 'A imagem grande que fica atrás do jogo.',
    },
    asTileset: {
      emoji: '🧩',
      title: 'Peças do cenário',
      description: 'Corta a imagem em pecinhas para montar mapas.',
    },
    sizeTitle: 'Escolha o tamanho',
    spriteSizeTitle: 'Tamanho do quadro do personagem',
    spriteFitNote: 'A imagem entra inteira, sem cortar. O que sobrar fica transparente.',
    tileSizeTitle: 'Tamanho de cada peça',
    colorsNote: 'As cores da foto viram uma paleta só deste desenho.',
    photoPalette: (n: number) =>
      n === 1 ? 'A foto virou uma paleta com 1 cor.' : `A foto virou uma paleta com ${n} cores.`,
    transparentPalette: 'A imagem é transparente; será usada a paleta Arcade.',
    /** Nome da `customPalette` embutida no desenho importado (título do painel de Cores). */
    photoPaletteName: 'Cores da foto',
    uniqueTiles: (n: number) => (n === 1 ? '1 peça' : `${n} peças`),
    tooManyTiles: 'Essa imagem tem peças demais! Tente um tamanho de peça maior.',
    noVisibleTiles: 'A imagem não tem pixels visíveis para virar peças.',
    detected: 'Detectei sozinho',
    preview: 'Vai ficar assim:',
    back: 'Voltar',
    next: 'Avançar',
    create: 'Trazer para a galeria',
  },
  newAsset: {
    styleTitle: 'Como você quer desenhar?',
    title: 'O que você quer criar?',
    sizeTitle: 'Qual o tamanho?',
    nameTitle: 'Qual o nome?',
    namePlaceholder: 'meu-heroi',
    nameHelp: 'Use letras minúsculas e traços. Esse nome aparece nos blocos do Estúdio.',
    nameInvalid: 'Esse nome não vai funcionar. Tente algo como "meu-heroi".',
    nameTaken: 'Você já tem um desenho com esse nome. Escolha outro.',
    back: 'Voltar',
    next: 'Avançar',
    createButton: 'Começar a desenhar',
    creating: 'Criando...',
    chooseTilesetTitle: 'Qual conjunto de peças o mapa vai usar?',
    tilesetPieces: (count: number) => (count === 1 ? '1 peça' : `${count} peças`),
    needTileset: 'Antes de criar um mapa, crie as suas "Peças do cenário".',
    forProjectPrefix: 'Desenho para o jogo',
    willLookLike: 'Vai ficar assim:',
    /** O cenário grande (mapa por regiões): só ocupa espaço onde a criança pinta. */
    world: 'Mundo gigante',
    customSize: {
      card: 'Personalizado',
      cardDetail: 'Você escolhe os números',
      width: 'Largura',
      height: 'Altura',
      frame: 'Tamanho do quadro',
      cols: 'Colunas',
      rows: 'Linhas',
      help: (min: number, max: number) => `Escolha números de ${min} até ${max}.`,
      rangeError: (label: string, min: number, max: number) =>
        `${label} precisa ser um número de ${min} até ${max}.`,
    },
  },
  styles: {
    pixel: {
      emoji: '👾',
      title: 'Pixel art',
      description: 'Desenhe quadradinho por quadradinho, no estilo dos jogos clássicos.',
    },
    vector: {
      emoji: '✏️',
      title: 'Vetor',
      description: 'Desenhe com formas e pincel, com linhas sempre lisinhas.',
    },
  },
  styleBadge: {
    pixel: 'Pixel',
    vector: 'Vetor',
  },
  kinds: {
    'map-set': {
      emoji: '🧩',
      title: 'Conjunto',
      description: 'Um pedaço do mapa para usar de novo.',
    },
    'pixel-sprite': {
      emoji: '🧍',
      title: 'Personagem',
      description: 'Um herói, bicho ou item, com animações de andar, pular e mais.',
    },
    'pixel-background': {
      emoji: '🖼️',
      title: 'Cenário de fundo',
      description: 'A imagem grande que fica atrás do seu jogo.',
    },
    tileset: {
      emoji: '🧩',
      title: 'Peças do cenário',
      description:
        'Um CONJUNTO de peças (chão, parede, decoração). Desenhe VÁRIAS peças aqui e depois monte o mapa com elas.',
    },
    tilemap: {
      emoji: '🗺️',
      title: 'Mapa',
      description: 'Monte uma fase inteira escolhendo um conjunto de peças e pintando com elas.',
    },
    'vector-sprite': {
      emoji: '🧍',
      title: 'Personagem',
      description: 'Um herói, bicho ou item feito de formas, com animações.',
    },
    'vector-background': {
      emoji: '🖼️',
      title: 'Cenário de fundo',
      description: 'A imagem grande que fica atrás do seu jogo, feita de formas.',
    },
    'vector-tileset': {
      emoji: '🧩',
      title: 'Peças do cenário',
      description:
        'Um CONJUNTO de peças feitas de formas. Desenhe VÁRIAS peças aqui e monte o mapa com elas.',
    },
  } satisfies Record<PintaAssetKind, { emoji: string; title: string; description: string }>,
  templates: {
    styleCard: {
      emoji: '✨',
      title: 'Modelos prontos',
      description: 'Comece de um desenho pronto e mude do seu jeito.',
    },
    stepTitle: 'Escolha um modelo para começar',
    items: {
      heroi: { title: 'Herói corajoso', description: 'Um personagem 16×16 que já anda.' },
      slime: { title: 'Slime saltitante', description: 'Um bichinho verde que pisca.' },
      moeda: { title: 'Moeda girando', description: 'Uma moeda com 4 quadros de giro.' },
      nave: { title: 'Nave espacial', description: 'Para jogos de atirar nas estrelas.' },
      'chao-de-grama': {
        title: 'Chão de grama',
        description: 'Peças de chão, terra, plataforma e espinho.',
      },
      'fase-plataforma': {
        title: 'Fase de plataforma',
        description: 'Um mapa pronto para explorar (já vem com as peças).',
      },
      'bosque-terrenos': {
        title: 'Bosque com terrenos',
        description: 'Grama, terra, água, areia e pedra com bordas prontas.',
      },
      fantasminha: { title: 'Fantasminha', description: 'Um fantasma de formas que flutua.' },
      'ceu-com-sol': { title: 'Céu com sol', description: 'Um cenário de dia, feito de formas.' },
    } satisfies Record<PintaTemplateId, { title: string; description: string }>,
  },
  sizes: {
    16: 'Pequeno',
    32: 'Médio',
    48: 'Grande',
    64: 'Gigante',
  } as Record<number, string>,
  /** Rótulos por POSIÇÃO nas listas de tamanho de cenário/desenho livre/mapa. */
  sizeScale: ['Pequeno', 'Médio', 'Grande', 'Bem grande', 'Gigante'],
  editor: {
    back: 'Voltar',
    undo: 'Desfazer',
    redo: 'Refazer',
    saved: 'Salvo',
    saving: 'Salvando…',
    saveError: 'Não consegui salvar',
    nativeWriterUnavailable:
      'Este mapa tem regras ou formas que esta versão do Pinta ainda não guarda. Nada foi alterado.',
    lessonMapLimit:
      'Este desenho chegou ao limite da aula. Você pode criar um cenário maior na sua galeria.',
    taskLinkError: 'Não consegui vincular o desenho à tarefa. Confira a internet e tente de novo.',
    taskStudioProgressError:
      'O desenho chegou ao Estúdio, mas não consegui atualizar a tarefa. Confira a internet e tente usar no Estúdio de novo.',
    /** O reenvio automático ao Estúdio falhou de verdade (não é o "ainda não está lá"). */
    studioSyncFailed:
      'Salvei no Pinta, mas não consegui atualizar no Estúdio. Tente salvar de novo.',
    download: 'Baixar',
    sendToStudio: 'Usar no Estúdio',
    zoomIn: 'Aproximar',
    zoomOut: 'Afastar',
    zoomFit: 'Ajustar',
    resize: {
      /** O botão mostra o tamanho de agora: "Tamanho: 128 x 32". */
      button: (width: number, height: number) => `Tamanho: ${width} x ${height}`,
      title: 'Mudar o tamanho do desenho',
      helpPixels: 'O desenho continua igual e fica no meio do novo tamanho.',
      helpCells: 'O mapa continua igual e fica no meio do novo tamanho.',
      willCut: 'Diminuir corta o que ficar de fora. Dá para desfazer com Ctrl+Z.',
      apply: 'Mudar o tamanho',
      cancel: 'Agora não',
      done: 'Pronto, o tamanho mudou',
      refused: 'Não consegui mudar o tamanho. Seus desenhos foram mantidos.',
    },
  },
  /** Painel do brief da tarefa do Pensa (galeria e editor). */
  task: {
    /**
     * O MESMO rótulo do Molda (decisão da dona): uma frase só para a mesma ação
     * nas duas ferramentas. Ele não muda enquanto guarda: trocar o texto mudaria
     * o nome acessível no meio da ação.
     *
     * ⚠️ A DIFERENÇA para o Molda é o comportamento, não o rótulo: lá o botão RECUSA
     * sair com a criação aberta e manda usar o "Voltar" da barra; aqui ele guarda e
     * sai sozinho, que é o que ela pediu. O Molda é que fica devendo, então não
     * "conserte" o Pinta para o lado de lá.
     */
    back: 'Voltar ao plano',
    /** Enquanto guarda, na região viva abaixo do botão (o botão não muda de rótulo). */
    backBusy: 'Guardando seu desenho…',
    /**
     * ⚠️⚠️ É SEMPRE esta frase que a criança lê quando a volta falha, nunca a mensagem
     * do erro. A do caso comum é `editor.saveError` ("Não consegui salvar"), que é o
     * rótulo de três palavras do SELO da barra: não diz o que aconteceu com o desenho,
     * nem que ela continua no Pinta, nem o que fazer. A técnica vai para o console.
     * ⚠️ E nada de "confira a internet": esta gravação é LOCAL (IndexedDB), então o
     * conselho mandaria a criança olhar para o lugar errado.
     */
    backError:
      'Não consegui guardar seu desenho, então você continua aqui no Pinta. Tente de novo daqui a pouquinho.',
  },
  tools: {
    pencil: 'Lápis',
    eraser: 'Borracha',
    fill: 'Balde de tinta',
    recolor: 'Trocar uma cor',
    select: 'Selecionar e mover',
    line: 'Linha',
    rect: 'Retângulo',
    ellipse: 'Círculo',
    picker: 'Conta-gotas',
    mirror: 'Espelho lado a lado',
    mirrorV: 'Espelho de cima e de baixo',
    grid: 'Grade',
    rulers: 'Régua',
    /** Linhas-guia do vetor (puxadas da régua). */
    guides: 'Guias',
    guidesLock: 'Travar as guias',
    guidesClear: 'Limpar as guias',
    guideLimit: 'Já tem guias demais. Apague alguma para criar outra.',
    filled: 'Preencher formas',
    brushSize: 'Tamanho do traço',
    flipH: 'Espelhar na horizontal',
    flipV: 'Espelhar na vertical',
    rotate: 'Girar',
    /** As duas cores da caixa de ferramentas (esquerda × direita do mouse). */
    primaryColor: 'Cor principal',
    secondaryColor: 'Cor secundária',
    primaryHint: 'Cor principal (pinta com o botão esquerdo)',
    secondaryHint: 'Cor secundária (pinta com o botão direito)',
    swapColors: 'Trocar as duas cores',
    transparentColor: 'Transparente (apaga)',
    clear: 'Limpar tudo',
  },
  /** Barra que aparece quando há um pedaço selecionado no desenho de pixel. */
  selection: {
    bar: 'O que fazer com o pedaço selecionado',
    duplicate: 'Duplicar o pedaço',
    flipH: 'Espelhar para o outro lado',
    flipV: 'Espelhar de cabeça para baixo',
    remove: 'Apagar o pedaço',
  },
  /** Janela "Atalhos" + rótulos do catálogo (`core/shortcuts.ts`). */
  shortcuts: {
    button: 'Atalhos',
    title: 'Atalhos do teclado',
    intro:
      'Os mesmos atalhos dos programas de desenho de gente grande. No Mac, use Cmd no lugar de Ctrl.',
    toolsSection: 'Ferramentas',
    toolHint: 'Só a letra, sem Ctrl.',
    close: 'Entendi',
    sections: {
      edit: 'Editar',
      select: 'Selecionar',
      arrange: 'Organizar',
      view: 'Ver',
      frames: 'Quadros da animação',
      layers: 'Camadas',
      help: 'Ajuda',
    },
    labels: {
      undo: 'Desfazer',
      redo: 'Refazer',
      copy: 'Copiar o selecionado',
      cut: 'Recortar o pedaço',
      paste: 'Colar',
      duplicate: 'Duplicar o pedaço',
      duplicateShapes: 'Duplicar as formas selecionadas',
      delete: 'Apagar o selecionado',
      swapColors: 'Trocar a cor principal com a secundária',
      swapFillStroke: 'Trocar preenchimento e contorno',
      flipFrameH: 'Espelhar o quadro para o outro lado',
      flipFrameV: 'Espelhar o quadro de cabeça para baixo',
      rotateFrame: 'Girar o quadro',
      flipShapesH: 'Espelhar a seleção para o outro lado',
      flipShapesV: 'Espelhar a seleção de cabeça para baixo',
      selectAll: 'Selecionar tudo',
      deselect: 'Soltar a seleção',
      deselectShapes: 'Soltar a seleção',
      nudge: 'Mover a seleção 1 pixel',
      nudgeFar: 'Mover a seleção 10 pixels',
      resizeProportional: 'Mudar o tamanho sem esticar (segure enquanto puxa a beirada da caixa)',
      group: 'Agrupar',
      ungroup: 'Desagrupar',
      forward: 'Uma camada para a frente',
      backward: 'Uma camada para trás',
      toFront: 'Bem para a frente',
      toBack: 'Bem para o fundo',
      lock: 'Trancar a seleção (sem nada selecionado: destrancar tudo)',
      hide: 'Esconder a seleção (sem nada selecionado: mostrar tudo)',
      zoomIn: 'Aproximar',
      zoomOut: 'Afastar',
      zoomReset: 'Zoom normal',
      zoomFit: 'Ajustar na tela',
      grid: 'Mostrar ou esconder a grade',
      rulers: 'Mostrar ou esconder a régua',
      guides: 'Mostrar ou esconder as guias',
      mirrorH: 'Espelho lado a lado (ligar/desligar)',
      mirrorV: 'Espelho de cima e de baixo (ligar/desligar)',
      onion: 'Fantasma do quadro anterior (ligar/desligar)',
      pan: 'Segurar para arrastar a tela (Mão)',
      nextFrame: 'Quadro seguinte',
      prevFrame: 'Quadro anterior',
      addFrame: 'Novo quadro',
      duplicateFrame: 'Duplicar o quadro',
      playPause: 'Reproduzir ou pausar a prévia',
      addLayer: 'Nova camada',
      help: 'Abrir esta janela',
    },
  },
  /** Copiar e colar entre desenhos (área de transferência do aplicativo). */
  clipboard: {
    objectsIntoDrawing: 'Esses objetos podem ser colados em uma camada de objetos do mapa.',
    vectorIntoPixel:
      'Formas de vetor não entram na pixel art. Cole num desenho de vetor, ou desenhe por cima.',
    biggerThanDrawing:
      'O pedaço colado é maior que este desenho. O que passar da borda fica de fora.',
    nothingToSelect: 'Não tem nada pintado nesta camada para selecionar ainda.',
    figureUnavailable:
      'Não consegui transformar essa pixel art em figura aqui. Tente um pedaço menor.',
  },
  palette: {
    title: 'Cores',
    transparent: 'Apagar (transparente)',
    switchPalette: 'Trocar paleta',
    addColor: 'Nova cor',
    addColorTitle: 'Escolher uma cor',
    add: 'Adicionar',
    colorLimit: 'Você já tem o máximo de cores neste desenho.',
    deleteColor: 'Apagar esta cor',
    deleteColorTitle: 'Apagar esta cor?',
    deleteColorBody:
      'Tudo que você pintou com ela vai ficar transparente. Quer apagar mesmo assim?',
    deleteColorConfirm: 'Apagar cor',
    baseColorLocked:
      'As cores da paleta são fixas! Você só pode apagar as cores que adicionou com o +.',
    pickColorFirst: 'Escolha uma cor primeiro para poder apagar.',
    /** Biblioteca "Minhas paletas" + criação de paleta personalizada. */
    myPalettes: 'Minhas paletas',
    createPalette: 'Criar paleta',
    paletteFromImage: 'Cores de uma imagem',
    libraryFull:
      'Sua paleta já está valendo neste desenho, mas não foi guardada: você já tem muitas. Apague uma para abrir espaço.',
    createPaletteTitle: 'Criar paleta',
    paletteNameLabel: 'Nome da paleta',
    paletteNamePlaceholder: 'Minha paleta',
    editSlot: (index: number) => `Trocar a cor ${index}`,
    createConfirm: 'Criar e usar',
    fromImageHint:
      'Traga um print de uma paleta de cores. As cores da imagem viram uma paleta sua.',
    fromImagePick: 'Escolher a imagem',
    fromImagePreview: 'Cores encontradas:',
    fromImageEmpty: 'Não encontrei nenhuma cor nessa imagem. Tente outra.',
    paletteCreated: 'Paleta criada! Já está valendo neste desenho.',
    managePalettes: 'Gerenciar paletas',
    manageEmpty: 'Você ainda não guardou nenhuma paleta.',
    /** Excluir da biblioteca NUNCA muda um desenho: a paleta usada fica embutida nele. */
    manageDeleteNote: 'Apagar uma paleta daqui não muda nenhum desenho: cada um guarda a sua.',
    manageRename: (name: string) => `Renomear ${name}`,
    manageDelete: (name: string) => `Apagar ${name}`,
    manageDeleteArm: (name: string) => `Apagar ${name}? Toque de novo para confirmar`,
  },
  colorPicker: {
    hex: 'Código da cor',
    recent: 'Cores recentes',
    apply: 'Aplicar',
    /** Conta-gotas da janelinha: fecha as janelas e deixa tocar numa forma do palco. */
    pickFromDrawing: 'Pegar uma cor do desenho',
  },
  layers: {
    title: 'Camadas',
    add: 'Nova camada',
    remove: 'Apagar esta camada',
    removeTitle: 'Apagar esta camada?',
    removeBody: 'Tudo o que você desenhou nela vai embora. Quer apagar mesmo assim?',
    removeConfirm: 'Apagar camada',
    lastOne: 'Todo desenho precisa de pelo menos uma camada!',
    limit: 'Este desenho já tem o máximo de camadas.',
    show: 'Mostrar',
    hide: 'Esconder',
    rename: 'Trocar o nome da camada',
    renameTitle: 'Qual vai ser o nome da camada?',
    nameLabel: 'Nome da camada',
    namePlaceholder: 'Ex.: roupa',
    save: 'Salvar o nome',
    reorder: 'Arrastar para mudar a ordem',
    reorderShape: 'Mudar a ordem da forma',
    /** Alça agrupada: movimento fino sobre irmã; grupo inteiro sobre externa. */
    reorderGroup: 'Mudar a ordem da forma ou do grupo',
    moveUp: 'Subir a camada',
    moveDown: 'Descer a camada',
    /** Nome automático: "Camada 1", "Camada 2"... */
    namePrefix: 'Camada',
    hiddenWarning: 'Esta camada está escondida! Toque no olhinho para ver o que você desenhar.',
    /** Cadeado: prefixo + nome da camada/forma, como o show/hide. */
    lock: 'Trancar',
    unlock: 'Destrancar',
    lockedWarning: 'Esta camada está trancada! Toque no cadeado para poder desenhar nela.',
    lockedShapeWarning: 'Essa forma está trancada! Toque no cadeado da camada para mudar ela.',
    lockedDelete: 'Esta camada está trancada! Destranque no cadeado para poder apagar.',
    lockedTransform:
      'Tem camada trancada neste desenho! Destranque os cadeados para virar ou girar o quadro.',
    thumbAlt: 'Desenho da camada',
  },
  animation: {
    panel: 'Prévia e animações',
    preview: 'Prévia',
    reproduce: 'Reproduzir',
    edit: 'Editar',
    settings: 'Configurações da animação',
    speed: 'Velocidade',
    slow: 'Devagar',
    fast: 'Rápido',
    onion: 'Fantasma do quadro anterior',
    // Painel "Animação selecionada" (detalhes à direita).
    selected: 'Animação selecionada',
    selectedBadge: 'selecionada',
    duration: 'Duração',
    seconds: (value: string) => `${value} s`,
    speedNames: { slow: 'Devagar', normal: 'Normal', fast: 'Rápido' },
    repeatLabel: 'Repetição',
    repeatOn: 'Ligada',
    repeatOff: 'Desligada',
    smoothing: 'Suavização',
    smoothingLinear: 'Linear',
    smoothingEase: 'Suave',
    // Faixa "Spritesheet" (embaixo).
    spritesheet: 'Spritesheet',
    animationCount: (count: number) => (count === 1 ? '1 animação' : `${count} animações`),
    frameCount: (count: number) => (count === 1 ? '1 quadro' : `${count} quadros`),
    addAnimation: 'Nova animação',
    renameAnimation: 'Renomear animação',
    removeAnimation: 'Apagar animação',
    duplicateAnimation: 'Duplicar animação',
    addFrame: 'Novo quadro',
    duplicateFrame: 'Duplicar quadro',
    removeFrame: 'Apagar quadro',
    moveFrameLeft: 'Mover para a esquerda',
    moveFrameRight: 'Mover para a direita',
    animationLimit: 'Você chegou ao limite de animações deste personagem.',
    frameLimit: 'Essa animação já tem o máximo de quadros.',
    expandTimeline: 'Expandir timeline',
    compactTimeline: 'Compactar timeline',
  },
  panel: {
    expand: (title: string) => `Mostrar ${title}`,
    collapse: (title: string) => `Recolher ${title}`,
    /**
     * Leitor de tela: a coluna direita do vetor recolheu painéis SOZINHA para
     * o que a criança abriu caber ("Recolhi Camadas e Cores para tudo caber na
     * tela."). Só depois de um abrir dela; ao abrir o desenho fica mudo.
     */
    autoCollapsed: (names: string) => `Recolhi ${names} para tudo caber na tela.`,
  },
  tiles: {
    turnTile: 'Virar a peça',
    tiles: 'Peças',
    addTile: 'Nova peça',
    duplicateTile: 'Duplicar peça',
    removeTile: 'Apagar peça',
    solid: 'Peça sólida (o personagem não atravessa)',
    // Colisão por peça (ciclo livre → sólido → plataforma)
    cycleCollision: 'Mudar a colisão da peça',
    collisionNone: 'Peça livre (o personagem atravessa)',
    collisionSolid: 'Peça sólida (o personagem não atravessa)',
    collisionPlatform: 'Peça plataforma (pisa por cima, passa por baixo)',
    tileLimit: 'Você chegou ao limite de peças.',
    remapRefused: (name: string) =>
      `Não consegui atualizar as peças de "${name}". Nada foi alterado.`,
    remapRefusedProjected:
      'Esta folha é usada por um mapa que ainda não abre nesta versão do Pinta. Nada foi alterado.',
    blankTile:
      'Essa peça ainda está em branco! Desenhe nela em "Peças do cenário" que o mapa se pinta sozinho.',
    layers: 'Camadas',
    addLayer: 'Nova camada',
    removeLayer: 'Apagar camada',
    layerLimit: 'Este mapa já tem o máximo de camadas.',
    show: 'Mostrar',
    hide: 'Esconder',
    pickTile: 'Peças para pintar',
    missingTileset: 'Não achei as peças deste mapa. Elas podem ter sido apagadas.',
    sheetError: 'Não consegui desenhar as peças agora. Tente fechar e abrir o mapa.',
    mapGrid: 'Grade do mapa',
    tileLabel: (index: number) => `Peça ${index}`,
    layerNamePrefix: 'Camada',
    // Ferramentas novas do mapa (MapperMate)
    autoExpand: 'Crescer o mapa pintando na borda',
    autoExpandLimit: 'O mapa chegou ao tamanho máximo!',
    stampBlock: (cols: number, rows: number) => `Bloco de ${cols} × ${rows} peças`,
    stampClear: 'Voltar para uma peça só',
    copyPiece: 'Copiar pedaço',
    clearPiece: 'Apagar pedaço',
    showCollision: 'Ver as colisões do mapa',
    statusSize: (cols: number, rows: number) => `${cols} colunas × ${rows} linhas`,
    statusCell: (col: number, row: number) => `Coluna ${col} · Linha ${row}`,
    /** A casa no jeito do Construtor: linha em letra, coluna em número ("Linha D, coluna 5"). */
    statusCasa: (rowLetter: string, col: number) => `Linha ${rowLetter}, coluna ${col}`,
    frontLayer: 'Camada da frente (aparece por cima do jogador)',
    frontBadge: 'frente',
    playMap: 'Jogar meu mapa',
    // Camadas de OBJETOS e peças por camada (10/2026)
    addObjectLayer: 'Nova camada de objetos',
    objectLayerNamePrefix: 'Objetos',
    objectLayerBadge: 'objetos',
    lastTileLayer: 'O mapa precisa de pelo menos uma camada de peças.',
    layerTileset: 'Peças desta camada',
    layerTilesetMissing: 'Peças que sumiram',
    objectsOverlay: 'Objetos do mapa',
    objectSelect: 'Mexer nos objetos',
    objectPoint: 'Marcar um ponto',
    objectRect: 'Desenhar uma área',
    objectSnap: 'Encaixar os objetos na grade',
    objectsPanel: 'Objetos',
    addMarker: 'Pôr um marcador',
    objectsEmpty:
      'Nenhum objeto ainda. Use "Marcar um ponto" ou "Desenhar uma área" e toque no mapa.',
    objectNamePrefix: 'Objeto',
    objectLimit: 'Esta camada já tem o máximo de objetos.',
    pickObject: (name: string) => `Escolher o objeto ${name}`,
    objectDetails: 'Objeto escolhido',
    objectName: 'Nome',
    objectCollision: 'Impede o personagem de passar',
    precisePhysics: 'Usar os contornos exatos do cenário',
    precisePhysicsRequired:
      'Os objetos ou conjuntos deste cenário já usam esses contornos. Para voltar à colisão antiga, retire suas marcas de barreira e desative esta opção.',
    precisePhysicsHelp:
      'Respeita curvas, caminhos e conjuntos girados. Desative para manter a colisão dos jogos antigos.',
    objectType: 'Tipo (o jogo lê este)',
    objectX: 'X',
    objectY: 'Y',
    objectWidth: 'Largura',
    objectHeight: 'Altura',
    objectPointHint: 'Largura e altura zero: o objeto é um ponto.',
    removeObject: 'Apagar objeto',
    objectProperties: 'Propriedades',
    addProperty: 'Nova propriedade',
    propertyKey: 'Nome da propriedade',
    propertyKind: 'Tipo do valor',
    propertyValue: 'Valor',
    propertyKinds: {
      text: 'Texto',
      number: 'Número',
      boolean: 'Sim ou não',
      int: 'Inteiro',
      float: 'Decimal',
      color: 'Cor',
      object: 'Objeto',
      asset: 'Desenho',
    },
    group: 'Grupo',
    addGroup: 'Novo grupo',
    showOrHide: (name: string) => `Mostrar ou esconder: ${name}`,
    layerName: 'Nome da camada',
    layerOpacity: 'Opacidade',
    layerParent: 'Dentro do grupo',
    layerRoot: 'Fora de grupo',
    layerLock: 'Trancar camada',
    layerUnlock: 'Destrancar camada',
    layerUp: 'Subir camada',
    layerDown: 'Descer camada',
    layerCollision: 'Camada de colisão',
    objectShape: 'Forma',
    objectRole: 'Papel no jogo',
    objectRotation: 'Giro',
    objectShapes: {
      point: 'Ponto',
      rect: 'Retângulo',
      ellipse: 'Elipse',
      polygon: 'Polígono',
      polyline: 'Caminho',
      art: 'Desenho',
      set: 'Conjunto',
    },
    objectRoles: {
      start: 'Onde o jogador começa',
      danger: 'Lugar perigoso',
      door: 'Porta para outro lugar',
      path: 'Caminho do inimigo',
      trigger: 'Área que ativa algo',
      enemy: 'Inimigo',
      region: 'Região',
    },
    noRole: 'Sem papel',
    propertyYes: 'Sim',
    removeProperty: (key: string) => `Apagar a propriedade ${key}`,
    objectPropertyDefaultKey: 'propriedade',
    propertyLimit: 'Este objeto já tem o máximo de propriedades.',
    propertyInvalidKey: 'O nome da propriedade precisa começar com uma letra.',
    propertyDuplicateKey: 'Já existe uma propriedade com esse nome.',
    pickTileLayer: 'Escolha uma camada de peças para pintar com as peças.',
  },
  vector: {
    paperLabel: 'Visualizar fundo',
    paperTransparent: 'Transparente',
    paperWhite: 'Branco',
    paperDark: 'Escuro',
    paperHint:
      'Só muda a visualização. Áreas vazias continuam transparentes ao exportar; branco pintado continua branco.',
    select: 'Selecionar',
    reshape: 'Editar os pontos',
    pan: 'Mão (arrastar a tela)',
    brush: 'Pincel',
    polygon: 'Polígono',
    star: 'Estrela',
    text: 'Texto',
    fill: 'Preenchimento',
    stroke: 'Contorno',
    strokeWidth: 'Espessura do contorno',
    appearance: 'Aparência',
    swapFillStroke: 'Trocar preenchimento e contorno',
    /** Disclosure da tela estreita (cores + camadas + aparência). */
    panelsTitle: 'Cores e camadas',
    /**
     * Ações da seleção. O MESMO conjunto serve a faixa colada na barra de cima
     * (desktop) e a barra flutuante sobre o palco (toque) — as duas nunca
     * aparecem juntas, então não há rótulo ambíguo.
     */
    selectionBar: 'O que fazer com as formas selecionadas',
    selectionBarEmpty: 'Toque numa forma para ver o que dá para fazer com ela.',
    nodeBarEmpty: 'Toque numa forma para mexer nos pontos dela.',
    selDuplicate: 'Duplicar a seleção',
    selFlipH: 'Espelhar a seleção para o lado',
    selFlipV: 'Espelhar a seleção de cabeça para baixo',
    selGroup: 'Agrupar a seleção',
    selUngroup: 'Desagrupar a seleção',
    selRemove: 'Apagar a seleção',
    /**
     * MISTURAR formas (o pathfinder do Illustrator). Ficam no bloco `sel*`
     * porque são ações da faixa da seleção.
     *
     * ⭐ Os rótulos são de CRIANÇA, não os termos do ramo (decisão dela): o
     * ícone já é a linguagem universal de quem conhece, e quem não conhece
     * aprende pela frase. O par "ficar só com" / "tirar" o MESMO pedaço é lido
     * junto de propósito.
     *
     * "Virar uma forma só" também vai para a barra flutuante do TOQUE; as
     * outras três não cabem em 375px e pedem enxergar quem está na frente.
     */
    pathfinderTitle: 'Misturar',
    selUnite: 'Virar uma forma só',
    selMinusFront: 'Tirar a forma da frente',
    selIntersect: 'Ficar só com o pedaço em comum',
    selExclude: 'Tirar o pedaço em comum',
    selCreateMask: 'Criar máscara',
    selEditMask: 'Editar máscara',
    selReleaseMask: 'Soltar máscara',
    selCenterPivot: 'Centralizar âncora',
    maskEditMode: 'Editando a máscara',
    maskEditDone: 'Concluir',
    rotationPivot: 'Âncora de rotação',
    rotationPivotKeyboard:
      'Arraste para mudar o ponto de giro. Use as setas para mover e Shift para andar dez passos.',
    maskLayer: 'Máscara',
    maskNeedsTwo: 'Escolha pelo menos duas formas para criar uma máscara.',
    maskLocked: 'Destranque todas as formas antes de criar a máscara.',
    maskUnsupportedSource:
      'A forma da frente precisa ser fechada, como um círculo, quadrado ou polígono.',
    maskAlreadyMasked:
      'Uma destas formas já usa uma máscara. Solte a máscara antes de criar outra.',
    maskNestedMask: 'Uma máscara não pode ficar dentro de outra. Solte a máscara primeiro.',
    maskReleaseBeforeGeometry:
      'Solte a máscara antes de misturar ou editar os pontos destas formas.',
    /** Recusas da mistura: cada uma diz o que houve E o que fazer a seguir. */
    pathfinderNeedsTwo: 'Escolha duas formas fechadas, como um quadrado ou um círculo.',
    pathfinderSkips: 'Linhas, textos e figuras não entram na mistura. Escolha só formas fechadas.',
    pathfinderOpenPath: 'Este traço está aberto. Feche ele antes de misturar.',
    pathfinderBadPath:
      'Este traço veio num formato que eu não sei ler, então não dá para misturar.',
    pathfinderApart: 'Estas formas não se encostam. Ponha uma em cima da outra para misturar.',
    pathfinderEmpty: 'Assim não sobra nada. Tente com as formas mais em cima uma da outra.',
    pathfinderTooBig: 'Este desenho ficou grande demais para misturar.',
    pathfinderFailed: 'Não consegui misturar essas formas. Tente mexer um pouquinho nelas.',
    /**
     * Ações do modo "Editar os pontos". Moram no MESMO lugar das de cima (a
     * faixa troca de conteúdo com a ferramenta), então valem a mesma regra: um
     * rótulo só, servindo desktop e toque.
     */
    nodeBar: 'O que fazer com os pontos',
    nodeRemove: 'Apagar os pontos escolhidos',
    nodeClose: 'Fechar o caminho',
    nodeOpen: 'Abrir o caminho',
    /** Com UM ponto escolhido a tesoura age ALI. Rótulos separados de propósito:
     *  "abrir o caminho" tira o trecho que fechava, "abrir neste ponto" preserva
     *  o desenho inteiro e só corta a emenda. */
    nodeOpenHere: 'Abrir o caminho neste ponto',
    nodeCut: 'Cortar em dois neste ponto',
    nodeCutOneOnly: 'Escolha um ponto só para cortar aqui.',
    nodeCutEndpoint: 'Este ponto é uma ponta do traço. Escolha um ponto do meio para cortar.',
    nodeCutDone: 'Virou dois traços.',
    nodeCutTooBig: 'Este desenho está grande demais para cortar aqui.',
    nodeHint: 'Toque no traço para acrescentar um ponto',
    /**
     * Texto, figura ou mistura com vários pedaços não expõem pontos para o
     * editor. A faixa DIZ isso em vez de sumir.
     */
    nodeUneditable:
      'Não dá para editar os pontos desta forma. Use Selecionar para mover, girar ou mudar o tamanho.',
    nodeToCurve: 'Transformar em curva',
    nodeToLine: 'Transformar em reta',
    nodeSmooth: 'Ponto suave',
    nodeCorner: 'Ponto de canto',
    nodeSimplify: 'Suavizar o traço',
    nodeSimplifyDone: 'Este traço já está o mais liso que dá.',
    /** Com pontos escolhidos o botão alcança SÓ eles, e o rótulo diz isso
     *  antes do toque — o idioma da tesoura, que também troca de rótulo. */
    nodeSimplifyPart: 'Suavizar os pontos escolhidos',
    nodeSimplifyPartDone: 'Esses pontos já estão o mais lisos que dá.',
    nodeSimplifyTooBig: 'Este desenho está grande demais para suavizar o traço.',
    nodeSimplifyPartTooBig: 'Este desenho está grande demais para suavizar os pontos escolhidos.',
    /** O número vem da forma (3 num polígono, 2 num traço): dizer "alguns"
     *  não ajuda quem está tentando entender por que não apagou. */
    nodeFloor: (min: number) =>
      `Este desenho precisa de pelo menos ${min} pontos para continuar existindo.`,
    nodeCloseNeedsThree: 'Um caminho precisa de pelo menos 3 pontos para virar uma forma fechada.',
    nodeCeiling: 'Esta forma já tem o máximo de pontos.',
    alignTitle: 'Alinhar',
    alignLeft: 'Alinhar na esquerda',
    alignCenterH: 'Centralizar na largura',
    alignRight: 'Alinhar na direita',
    alignTop: 'Alinhar em cima',
    alignMiddleV: 'Centralizar na altura',
    alignBottom: 'Alinhar embaixo',
    distributeCentersH: 'Distribuir centros na horizontal',
    distributeCentersV: 'Distribuir centros na vertical',
    pen: 'Caneta (clique para marcar os pontos)',
    cornerRadius: 'Cantos arredondados',
    /** A grade 2x2 do painel: quais cantos usam o raio do slider. Rótulo FIXO + `aria-pressed`. */
    corners: 'Quais cantos arredondar',
    cornerTopLeft: 'Canto de cima na esquerda',
    cornerTopRight: 'Canto de cima na direita',
    cornerBottomLeft: 'Canto de baixo na esquerda',
    cornerBottomRight: 'Canto de baixo na direita',
    fontSize: 'Tamanho da letra',
    fontFamily: 'Fonte',
    /** Alinhamento das LINHAS do texto. Rótulos distintos dos `align*` da faixa
     *  da seleção, que alinham FORMAS (os testes casam por nome acessível). */
    textAlignTitle: 'Alinhamento do texto',
    textAlignLeft: 'Texto na esquerda',
    textAlignCenter: 'Texto no meio',
    textAlignRight: 'Texto na direita',
    textMultilineHint: 'Enter pula de linha. Ctrl + Enter salva.',
    editText: 'Mudar o texto',
    saveText: 'Salvar',
    /** Rótulo por tipo de forma no painel Camadas (texto mostra o próprio conteúdo). */
    shapeNames: {
      rect: 'Retângulo',
      ellipse: 'Círculo',
      line: 'Linha',
      polygon: 'Forma',
      path: 'Traço',
      text: 'Texto',
      image: 'Figura',
    } as Record<string, string>,
    opacity: 'Quanto aparece',
    none: 'Sem cor',
    customColor: 'Cor personalizada',
    gradient: 'Degradê',
    gradientH: 'Degradê deitado',
    gradientV: 'Degradê em pé',
    gradientRadial: 'Degradê redondo (do meio)',
    gradientFrom: 'Cor do começo',
    gradientTo: 'Cor do fim',
    gradientAdjust: 'Ajustar no desenho',
    gradientAdjustMode: 'Ajustando o degradê',
    gradientAdjustDone: 'Concluir',
    gradientAdjustSelectOne:
      'Selecione uma forma livre com degradê por vez para ajustar no desenho.',
    gradientHandleStart: 'Mover cor do começo',
    gradientHandleEnd: 'Mover cor do fim',
    gradientHandleCenter: 'Mover brilho',
    gradientHandleRadius: 'Ajustar alcance do brilho',
    gradientHandleKeyboard: 'Arraste ou use as setas do teclado para ajustar.',
    gradientOff: 'Tirar o degradê',
    /**
     * Modo de captura do conta-gotas (a janelinha de cor fecha e a criança toca
     * numa forma). O X tem rótulo PRÓPRIO, distinto de "Cancelar", para nenhum
     * `getByRole` colidir com o cancelar de um diálogo.
     */
    pickColorBar: 'Pegando uma cor do desenho',
    /** "Cores" é o nome da seção; "paleta" não aparece em lugar nenhum da tela. */
    pickColorHint: 'Toque numa forma ou numa cor',
    pickColorCancel: 'Voltar sem pegar a cor',
    /** Rótulo dos quadradinhos de cor ENQUANTO a captura está ligada (o canal não vale). */
    pickColorTake: 'Pegar esta cor',
    /** "Sem cor" tocado na captura: não é uma cor, e clique mudo não ensina nada. */
    pickColorNone: 'Sem cor não vale aqui! Toque numa cor ou numa forma.',
    /**
     * Conta-gotas no vazio do palco: antes o clique era mudo. ⚠️ Fala em FORMA,
     * como os vizinhos: "desenho" é o asset da galeria, não o que está no palco.
     */
    pickColorMiss: 'Aqui não tem cor para pegar! Toque em cima de uma forma.',
    /**
     * A figura AINDA está abrindo — o toque já mandou abrir, então tocar de novo
     * de fato funciona. Só este recado promete o retry; o de baixo não.
     */
    pickColorFigureLoading: 'Ainda estou abrindo essa figura! Toque de novo daqui a pouquinho.',
    /** A figura NÃO abre (PNG quebrado, aparelho sem canvas): insistir não adianta. */
    pickColorFigureFailed: 'Não consegui abrir essa figura! Escolha a cor ali em Cores.',
    /**
     * Pixel VAZIO da figura com a ferramenta solta: o quadradinho vira "sem cor"
     * e isso precisa ser dito — calado, fica igual ao defeito que a figura tinha
     * (o conta-gotas apagando a cor sozinho).
     */
    pickColorFigureHole: 'Aqui a figura é vazia! O quadradinho ficou sem cor.',
    /** Pixel vazio da figura na CAPTURA: uma ponta de degradê precisa de cor. */
    pickColorFigureHoleTake:
      'Aqui a figura é vazia, e o degradê precisa de cor! Toque numa parte colorida dela.',
    /**
     * Cor de fora da paleta para quem não enxerga: um hex é lido letra a letra.
     * Ver `core/colorName.ts`.
     */
    colorApprox: (name: string) => `parecido com ${name}`,
    /**
     * Leitor de tela: pegar a cor de uma figura só mudava o rótulo de um botão
     * que ninguém estava focando — o sucesso era MUDO.
     */
    pickedColorAnnounce: (channel: string, color: string) =>
      `Peguei ${color} para o ${channel.toLowerCase()}.`,
    forward: 'Uma camada para a frente',
    backward: 'Uma camada para trás',
    toFront: 'Trazer bem para a frente',
    toBack: 'Levar bem para o fundo',
    sides: 'Lados',
    tips: 'Pontas',
    textPrompt: 'O que você quer escrever?',
    textPlaceholder: 'Digite aqui...',
    add: 'Adicionar',
    rotate: 'Girar',
    shapeLimit: 'Este desenho já tem o máximo de formas.',
    /** Trazer um desenho da galeria para dentro deste. */
    insertAsset: 'Trazer um desenho',
    insertTitle: 'Qual desenho você quer trazer?',
    insertSearch: 'Procurar pelo nome',
    insertAsShapes: 'vira formas',
    insertAsImage: 'vira figura',
    insertEmpty: 'Este desenho está em branco.',
    insertNothing: 'Você ainda não tem outro desenho para trazer para cá.',
    insertNoMatch: 'Nenhum desenho com esse nome.',
    insertFailed: 'Não deu para trazer este desenho.',
    insertTooManyShapes: 'Este desenho não cabe: passaria do máximo de formas.',
    svg: 'Desenho (SVG)',
  },
  /** Nomes amigáveis das cores livres do vetorial (aria/title dos swatches). */
  colorNames: {
    '#ffffff': 'branco',
    '#ff2121': 'vermelho',
    '#ff93c4': 'rosa claro',
    '#ff8135': 'laranja',
    '#fff609': 'amarelo',
    '#249ca3': 'verde água',
    '#78dc52': 'verde',
    '#003fad': 'azul escuro',
    '#87f2ff': 'azul claro',
    '#8e2ec4': 'roxo',
    '#a4839f': 'lilás',
    '#5c406c': 'roxo escuro',
    '#e5cdc4': 'bege',
    '#91463d': 'marrom',
    '#000000': 'preto',
  } as Record<string, string>,
  exportDialog: {
    title: 'Baixar',
    editableFile: 'Desenho editável (.pinta.json)',
    editableMissingTileset:
      'Não consegui reunir os desenhos deste cenário. Confira as peças e os destinos das portas.',
    editableFailed:
      'Não consegui montar o arquivo editável deste cenário. Ele pode ter ficado grande demais para um arquivo só.',
    currentFrame: 'Quadro atual (PNG)',
    currentFrameSvg: 'Quadro atual (SVG)',
    image: 'Imagem (PNG)',
    spritesheet: 'Folha de animações (PNG)',
    spritesheetSvg: 'Folha de animações (SVG)',
    spritesheetJson: 'Receita das animações (para o Estúdio)',
    gif: (name: string) => `Animação "${name}" em GIF`,
    gifHint:
      'O GIF leva todos os quadros da animação e roda sozinho: dá para mandar para alguém, anexar numa publicação da comunidade ou usar onde quiser.',
    gifEmpty: 'Esta animação ainda não tem quadros. Desenhe um quadro para poder baixar o GIF.',
    animatedSvgTitle: (name: string) => `Animação “${name}” em SVG`,
    animatedSvgDownload: 'Baixar animação em SVG',
    animatedSvgPreview: 'Prévia da animação em SVG',
    animatedSvgHint:
      'Arquivo vetorial otimizado, com um quadro estático para quem reduz movimento.',
    smoothMotion: 'Movimento mais suave',
    smoothMotionHint:
      'O Pinta suaviza posição, tamanho, giro e transparência quando reconhece a mesma forma nos quadros. O restante continua quadro a quadro.',
    animatedSvgStats: (size: string, smooth: number, compacted: number) =>
      `${size} · ${smooth} movimento${smooth === 1 ? '' : 's'} suavizado${smooth === 1 ? '' : 's'}${
        compacted > 0
          ? ` · ${compacted} quadro${compacted === 1 ? '' : 's'} repetido${
              compacted === 1 ? '' : 's'
            } compactado${compacted === 1 ? '' : 's'}`
          : ''
      }`,
    animatedSvgEmpty: 'Desenhe pelo menos uma forma visível para baixar esta animação.',
    animatedSvgText:
      'Esta animação tem texto. Transforme o texto em formas ou remova-o para baixar o SVG.',
    animatedSvgImage:
      'Esta animação tem uma figura de pixel inserida. Remova-a para criar um SVG só de vetores.',
    // ⚠️ 2 MB era o teto do Admin, quando a trilha Kids era alimentada por este
    // exportador. Desde 09/2026 a trilha usa Rive (.riv) e o SVG não vai mais para
    // os módulos — o teto continua, agora como limite do próprio Pinta (arquivo
    // gigante trava o navegador da criança), e não espelha mais nada.
    animatedSvgTooLarge:
      'O SVG passou de 2 MB. Simplifique alguns traços ou reduza a quantidade de quadros.',
    tilesetSheet: 'Folha de peças (PNG)',
    tilesetSheetSvg: 'Folha de peças (SVG)',
    tilemapImage: 'Imagem do mapa (PNG)',
    tilemapJson: 'Mapa completo (para o Estúdio)',
    copyGrid: 'Copiar a grade do mapa',
    gridCopied: 'Grade copiada! Cole no bloco de mapa do Estúdio.',
    copyError: 'Não consegui copiar. Tente baixar o arquivo.',
    recipeTitle: 'Para usar no Estúdio:',
    scale: 'Tamanho da imagem',
    scaleVectorHint: 'Pode ampliar sem medo: desenho de formas não perde qualidade.',
    scaleStudioWarning:
      'Para usar no Estúdio, baixe no tamanho ×1 (o tamanho de verdade do desenho).',
    tilemapGridFile: 'Baixar a grade (arquivo de texto)',
    preparing: 'Preparando...',
    close: 'Fechar',
  },
  sendToStudio: {
    success: 'Pronto! Seu desenho já está no Estúdio, em "Meus desenhos".',
    successLocked: 'Salvei! Quando o Estúdio for liberado, seu desenho vai estar lá.',
    error: 'Não consegui enviar agora. Tente de novo daqui a pouco.',
    tooBig: 'Esse desenho ficou grande demais para o Estúdio. Tente um tamanho menor.',
    openStudio: 'Abrir o Estúdio',
    sending: 'Enviando...',
    /** Confirmação do reenvio automático (a criança abriu o desenho pelo jogo). */
    resynced: 'Atualizado no Estúdio',
    // Mapa: viaja como ASSET completo (grade + peças embutidas), não mais só a
    // grade no clipboard — o caminho de texto continua no "Baixar".
    mapSuccess: 'Seu mapa já está no Estúdio! Procure o bloco "Criar mapa do meu desenho".',
    mapSuccessLocked: 'Salvei! Quando o Estúdio for liberado, seu mapa vai estar lá.',
    playSuccess: 'Pronto! Seu mapa virou um jogo no Estúdio. É só apertar Jogar!',
  },
  coach: {
    gotIt: 'Entendi!',
    pixel: {
      title: 'Dicas rápidas',
      tips: [
        'O Lápis desenha e a Borracha apaga.',
        'O Balde de tinta pinta um espaço todo de uma vez.',
        'Com "Selecionar", marque um pedaço e use Duplicar e Espelhar para fazer o outro lado.',
        'Rode a bolinha do mouse para aproximar e afastar.',
        'Teclas rápidas: P lápis, E borracha, G balde, M selecionar.',
        'O foguete leva o seu desenho para o Estúdio.',
      ],
    },
    vector: {
      title: 'Dicas rápidas',
      tips: [
        'Escolha uma forma ou o Pincel e arraste no palco.',
        '"Selecionar" deixa mover, girar e trocar a cor.',
        '"Editar os pontos" muda o contorno; o Degradê mistura duas cores.',
        'A Caneta marca pontos; aperte Enter para fechar a forma.',
        'A Grade ajuda a desenhar tudo alinhado.',
        'Rode a bolinha do mouse para aproximar e afastar.',
        'Segure Shift enquanto puxa a beirada da caixa para mudar o tamanho sem esticar o desenho.',
        'Teclas rápidas: V selecionar, B pincel, H mão, T texto.',
      ],
    },
    map: {
      title: 'Dicas rápidas',
      tips: [
        'Escolha uma peça no canto e pinte na grade.',
        'Arraste sobre as peças para pegar um bloco inteiro e carimbar.',
        'A Linha e o Retângulo pintam vários tiles de uma vez.',
        'Rode a bolinha do mouse para aproximar e afastar.',
        'Teclas rápidas: P lápis, E borracha, G balde, M selecionar.',
        'O foguete copia a grade para o bloco de mapa do Estúdio.',
      ],
    },
  },
  toast: {
    downloadReady: 'Baixado! Procure na pasta de downloads.',
    downloadError: 'Não consegui gerar a imagem agora. Tente de novo.',
  },
  /**
   * O editor da Faísca (16/12/2026, prancha 2 do canvas aprovado): os nomes dos seis instrumentos,
   * das cartas de opções e das frases do Zappy. As frases são FIXAS (sem texto da criança): o
   * cache de voz do host (`aulas/voz/<hash>.mp3`) serve a todos.
   */
  faisca: {
    back: 'Voltar para Meus desenhos',
    saved: 'Guardado',
    undo: 'Desfazer',
    done: 'Pronto!',
    // O "Desenhar" da galeria pergunta antes (17/12/2026): o personagem entra em "Quem vai
    // entrar?" no Estúdio; o cenário, em "Qual cenário?".
    drawWhat: 'O que você vai desenhar?',
    drawCharacter: 'Personagem',
    drawScene: 'Cenário',
    tools: 'Instrumentos',
    tool: {
      lapis: 'Lápis',
      balde: 'Balde',
      formas: 'Formas',
      pecas: 'Peças',
      mexer: 'Mexer',
      apagar: 'Apagar',
    },
    fala: {
      lapis: 'Escolha uma cor e desenhe.',
      balde: 'Toque dentro para pintar.',
      formas: 'Escolha uma forma.',
      pecas: 'Ponha uma peça no desenho.',
      mexer: 'Toque num desenho para mudar.',
      apagar: 'Passe o dedo para apagar.',
    },
    festaFala: 'Que bonito! Conte para alguém o que você fez.',
    festaTitulo: 'Seu desenho ficou pronto',
    continuar: 'Continuar',
    meusDesenhos: 'Meus desenhos',
    thickness: 'Grossura',
    thin: 'Fino',
    medium: 'Médio',
    thick: 'Grosso',
    shapes: 'Formas prontas',
    shape: {
      bola: 'Bola',
      quadrado: 'Quadrado',
      triangulo: 'Triângulo',
      estrela: 'Estrela',
      coracao: 'Coração',
      nuvem: 'Nuvem',
    },
    pieces: 'Peças prontas',
    piece: {
      olhos: 'Olhos',
      boca: 'Boca',
      chapeu: 'Chapéu',
      roda: 'Roda',
      janela: 'Janela',
      flor: 'Flor',
    },
    change: 'Mudar o desenho',
    levar: 'Levar',
    destino: 'Toque onde quer pôr o desenho.',
    bigger: 'Maior',
    smaller: 'Menor',
    copy: 'Copiar',
    front: 'Na frente',
    back2: 'Atrás',
    remove: 'Tirar',
    colors: 'Cores',
    color: {
      preto: 'Preto',
      branco: 'Branco',
      vermelho: 'Vermelho',
      laranja: 'Laranja',
      amarelo: 'Amarelo',
      verde: 'Verde',
      verdeEscuro: 'Verde-escuro',
      azulClaro: 'Azul-claro',
      azul: 'Azul',
      roxo: 'Roxo',
      rosa: 'Rosa',
      marrom: 'Marrom',
    },
    zappy: 'Zappy',
    listen: 'Ouvir',
    stopListen: 'Parar',
    listenLabel: 'Ouvir o Zappy',
    apoiosLoading: 'Lendo seus apoios…',
    apoiosRetry: 'Tentar novamente',
    drawingAlt: (name: string) => `Desenho: ${name}`,
    inboxOne: 'Chegou um desenho do seu responsável.',
    inboxMany: (count: number) => `Chegaram ${count} desenhos do seu responsável.`,
  },
  /**
   * O Pinta do Explorador (17/12/2026, prancha 2 do canvas do Explorador): o mesmo editor da
   * Faísca, parametrizado pela faixa. As frases são as do canvas; o que o canvas dizia com o gato
   * do exemplo ficou geral ("o primeiro desenho"). Os rótulos comuns (Desfazer, Pronto!, cores,
   * grossuras) vêm do `COPY.faisca`.
   */
  explorador: {
    redo: 'Refazer',
    tool: {
      lapis: 'Lápis',
      linha: 'Linha',
      formas: 'Formas',
      balde: 'Balde',
      escolher: 'Escolher',
      apagar: 'Apagar',
    },
    fala: {
      lapis: 'Desenhe com o dedo. Mude a cor quando quiser.',
      linha: 'Arraste para fazer uma linha reta.',
      formas: 'Escolha uma forma e toque na folha.',
      balde: 'Toque dentro de uma forma para pintar.',
      escolher: 'Toque numa parte do desenho para mudar.',
      apagar: 'Passe o dedo onde quer apagar.',
    },
    formaEscolhida: (nome: string) => `${nome}! Agora toque na folha.`,
    escolhaPrimeiro: 'Primeiro toque numa parte do desenho.',
    copiou: 'A cópia guarda o primeiro desenho.',
    maior: 'Ficou maior. Compare com antes!',
    menor: 'Ficou menor. Compare com antes!',
    girou: 'Girou um quarto de volta.',
    espelhou: 'Agora ele olha para o outro lado.',
    frente: 'Foi para a frente.',
    atras: 'Foi para trás.',
    tirou: 'Tirei. O resto do desenho ficou.',
    thickness: 'Grossura',
    shapes: 'Formas',
    fillToggle: 'Cheia ou só o contorno',
    cheia: 'Cheia',
    contorno: 'Contorno',
    change: 'Mudar a parte escolhida',
    copy: 'Copiar',
    bigger: 'Maior',
    smaller: 'Menor',
    rotate: 'Girar',
    mirror: 'Espelhar',
    front: 'Na frente',
    back2: 'Atrás',
    remove: 'Tirar',
    colors: 'Cores',
    partes: 'Partes',
    parte: {
      ceu: 'Céu',
      chao: 'Chão',
      personagem: 'Personagem',
      coisa: 'Coisa',
      detalhe: 'Detalhe',
    },
    novaParte: 'Nova parte',
    nomeDaParte: 'Nome da parte nova',
    desenharNaParte: (nome: string) => `Desenhar na parte ${nome}`,
    esconderParte: (nome: string) => `Esconder ${nome}`,
    mostrarParte: (nome: string) => `Mostrar ${nome}`,
    parteNova: (nome: string) => `Parte nova: ${nome}. O que você desenhar agora entra nela.`,
    parteAtiva: (nome: string) => `Agora você desenha na parte ${nome}.`,
    parteSumiu: (nome: string) => `A parte ${nome} sumiu. Ela continua guardada.`,
    parteVoltou: (nome: string) => `A parte ${nome} voltou.`,
    quadros: 'Quadros',
    quadro: (numero: number) => `Quadro ${numero}`,
    novoQuadro: 'Novo quadro',
    papelDeSeda: 'Papel de seda',
    verMexer: 'Ver mexer',
    parar: 'Parar',
    tocando: (numero: number) => `Mexendo: quadro ${numero}`,
    falaQuadro: (numero: number) => `Quadro ${numero}. Mude só um pouquinho.`,
    falaNovoQuadro: 'Quadro novo! O anterior aparece clarinho.',
    falaMexendo: 'Olha ele mexendo!',
    falaParou: 'Parou. Qual quadro você quer mudar?',
    falaUmQuadro: 'Faça mais um quadro para ver mexer.',
  },
  // O Pinta do Construtor (proposta "Pinta e Molda para o Construtor", 17/12/2026, prancha 2 do
  // canvas). As frases do canvas; o "herói" do exemplo virou "o desenho" e o "braço", a camada.
  construtor: {
    voltar: 'Voltar para Minhas criações',
    plano: 'Plano',
    versoes: 'Versões',
    apoios: 'Apoios',
    conferir: 'Conferir',
    fechar: 'Fechar',
    tool: {
      escolher: 'Escolher',
      lapis: 'Lápis',
      linha: 'Linha',
      formas: 'Formas',
      balde: 'Balde',
      apagar: 'Apagar',
      pegar: 'Pegar cor',
    },
    falaInicial: 'Antes de girar, espelhar ou crescer, eu pergunto o que você espera ver.',
    fala: {
      escolher: 'Toque numa parte do desenho. A etiqueta diz o que vai mudar.',
      lapis: (camada: string | null) =>
        camada ? `Desenho livre. O traço vai para a camada ${camada}.` : 'Desenho livre.',
      linha: 'Arraste para fazer uma linha reta.',
      formas:
        'Forma pronta: cheia, só o contorno ou os dois. Qual combina com o que você quer mostrar?',
      balde: 'Toque numa forma para pintar o fundo ou o contorno dela.',
      apagar: (camada: string | null) =>
        camada
          ? `Apaga só na camada ${camada}. As outras ficam como estão.`
          : 'Passe o dedo onde quer apagar.',
      pegar: 'Pegue uma cor do desenho para usar de novo. Cores iguais ligam as criações do jogo.',
    },
    grossura: 'Grossura',
    grossuras: { fina: 'Fina', media: 'Média', grossa: 'Grossa', bemGrossa: 'Bem grossa' },
    formas: 'Formas prontas',
    forma: {
      retangulo: 'Retângulo',
      circulo: 'Círculo',
      triangulo: 'Triângulo',
      estrela: 'Estrela',
    },
    formaFala: (nome: string, camada: string | null) =>
      camada
        ? `${nome}. Arraste na folha para fazer do tamanho que quiser. Ela vai para a camada ${camada}.`
        : `${nome}. Arraste na folha para fazer do tamanho que quiser.`,
    comoFica: 'Como a forma fica',
    preenchimento: { cheia: 'Cheia', contorno: 'Contorno', osDois: 'Os dois' },
    preenchimentoFala: {
      cheia: 'Cheia, sem contorno: fica mais suave.',
      contorno: 'Só o contorno: dá para ver o que está atrás.',
      osDois: 'Cheia e com contorno: destaca do fundo.',
    },
    baldePinta: 'O balde pinta',
    baldeModo: { fundo: 'O fundo', contorno: 'O contorno' },
    pegarDica: 'Toque no desenho para pegar uma cor',
    guardarCor: 'Guardar nas cores do projeto',
    corGuardada: 'Guardei nas cores do projeto. Elas aparecem em todas as criações deste jogo.',
    coresDoProjeto: 'Cores do projeto',
    corDoProjeto: (numero: number) => `Cor do projeto ${numero}`,
    // Escolher: o alvo, os três jeitos e o resto da carta.
    mudar: 'Mudar o que está escolhido',
    jeitoDeMudar: 'Jeito de mudar',
    jeito: { mover: 'Mover', tamanho: 'Tamanho', girar: 'Girar' },
    jeitoFala: {
      mover: 'Mover muda o lugar. O tamanho e o giro ficam iguais.',
      tamanho: 'Tamanho muda as medidas. O lugar fica o mesmo.',
      girar: 'Girar e espelhar mudam para onde aponta. O tamanho fica igual.',
    },
    acao: {
      esquerda: 'Esquerda',
      cima: 'Cima',
      baixo: 'Baixo',
      direita: 'Direita',
      menor: 'Menor',
      maior: 'Maior',
      girarEsq: '⅛ ↺',
      girarDir: '⅛ ↻',
      espelhar: 'Espelhar',
      dePonta: 'De ponta',
    },
    acaoAria: {
      esquerda: 'Um passo para a esquerda',
      cima: 'Um passo para cima',
      baixo: 'Um passo para baixo',
      direita: 'Um passo para a direita',
      menor: 'Menor',
      maior: 'Maior',
      girarEsq: 'Girar ⅛ de volta para a esquerda',
      girarDir: 'Girar ⅛ de volta para a direita',
      espelhar: 'Espelhar para o lado',
      dePonta: 'Espelhar de cabeça para baixo',
    },
    copiar: 'Copiar',
    original: 'Original',
    originalAria: 'Mostrar o original tracejado',
    tirar: 'Tirar',
    escolhidoTudo: (camadas: number) =>
      camadas > 0
        ? `Escolhido: o desenho todo (${camadas} ${camadas === 1 ? 'camada' : 'camadas'})`
        : 'Escolhido: o desenho todo',
    escolhidoCamada: (nome: string) => `Escolhido: só a camada ${nome}`,
    escolhidoFormas: (formas: number) =>
      formas === 1 ? 'Escolhido: uma forma' : `Escolhido: ${formas} formas`,
    mexerNaCamada: (nome: string) => `Mexer só na camada ${nome}`,
    mexerNoTodo: 'Mexer no desenho todo',
    agoraCamada: (nome: string) => `Agora só a camada ${nome} muda. O resto fica como está.`,
    agoraTudo: 'Agora o desenho todo muda junto: todas as camadas.',
    escolhaPrimeiro: 'Primeiro toque numa parte do desenho.',
    travadaCamada: (nome: string) => `A camada ${nome} está travada. Destrave para mudar.`,
    travadaTudo: (nome: string) =>
      `A camada ${nome} está travada, então o desenho todo não muda. Destrave ou mexa só numa camada.`,
    andou: 'Andou um passo. O tracejado mostra onde estava.',
    alvoTudo: 'O desenho',
    alvoCamada: (nome: string) => `A camada ${nome}`,
    ficouMenor: (alvo: string) => `${alvo} ficou menor. Compare com o tracejado.`,
    ficouMaior: (alvo: string) => `${alvo} ficou maior. O tracejado mostra o tamanho de antes.`,
    girou: 'Girou ⅛ de volta.',
    espelhou: 'Espelhou para o lado.',
    dePontaFala: 'De cabeça para baixo! O tamanho mudou?',
    copiou: 'A cópia guarda o desenho como está agora. Mude o original e compare os dois.',
    tirou: 'Tirei. O Desfazer traz de volta.',
    tirarTudo:
      'Para tirar uma parte, escolha a camada e toque em Tirar nela. O Desfazer traz de volta.',
    prever: {
      selo: 'Prever',
      cartao: 'Prever antes de mudar',
      naoSei: 'Não sei, mostra',
      antes: 'Antes de mudar: o que você espera?',
      perguntaGirar: (camada: string | null) =>
        camada
          ? `Depois de girar ⅛, a parte de cima da camada ${camada} vai ficar mais para que lado?`
          : 'Depois de girar ⅛, a parte de cima do desenho vai ficar mais para que lado?',
      lado: {
        direita: 'Mais para a direita',
        esquerda: 'Mais para a esquerda',
        meio: 'Reta, no meio',
      },
      explicaGirar: (lado: 'direita' | 'esquerda' | 'meio') =>
        lado === 'meio'
          ? 'A parte de cima foi para o meio.'
          : `A parte de cima foi para a ${lado}.`,
      perguntaEspelhar: (agora: 'direita' | 'esquerda') =>
        `Hoje a frente aponta para a ${agora}. Depois de espelhar, aponta para onde?`,
      para: { direita: 'Para a direita', esquerda: 'Para a esquerda' },
      explicaEspelhar: (lado: string) => `Agora a frente aponta para a ${lado}.`,
      perguntaEspelharCamada: (nome: string) =>
        `Espelhando só a camada ${nome}, o desenho todo muda de lado?`,
      camadaVira: { mesmo: 'Não, só a camada vira', outro: 'Sim, ele todo vira' },
      explicaEspelharCamada: 'Só a camada virou: o resto ficou igual.',
      perguntaMaior: (camada: string | null) =>
        camada
          ? `Se a camada ${camada} crescer mais um passo, ainda cabe na folha?`
          : 'Se o desenho crescer mais um passo, ainda cabe na folha?',
      cabe: { cabe: 'Cabe', passa: 'Passa da folha' },
      explicaCabe: 'Coube. Compare com o tracejado.',
      explicaPassa: 'Passou da folha: uma parte saiu.',
      previuCerto: 'Você previu certo!',
      voceDisse: (resposta: string) => `Você disse "${resposta}".`,
      porQue: 'Por que será?',
      proximaVez: 'Da próxima vez, tente prever.',
    },
    // Ver no cenário (só de vista: nunca entra no desenho nem nas exportações).
    verNoCenario: 'Ver no cenário',
    verComPersonagem: 'Ver com o personagem',
    escolherCenario: 'Escolha um cenário seu',
    escolherPersonagem: 'Escolha um personagem seu',
    semCenario: 'Você ainda não tem um cenário de desenho. Faça um em Minhas criações.',
    semPersonagem: 'Você ainda não tem um personagem de desenho. Faça um em Minhas criações.',
    soParaVer: (nome: string) => `${nome} · só para ver, não entra no desenho`,
    cenarioFala: 'Este cenário é só para ver. O desenho aparece bem na frente dele?',
    personagemFala: 'O personagem é só para ver. Ele aparece bem na frente deste cenário?',
    voltouFolha: 'Voltou à folha branca.',
    // Camadas (valem para todos os quadros).
    camadas: (numero: number, maximo: number) => `Camadas · ${numero} de ${maximo}`,
    nova: 'Nova',
    novaCamada: 'Nova camada',
    camadasDica: 'A de cima aparece na frente, em todos os quadros.',
    semCamadas: 'Ainda não há camadas. Toque em Nova para criar a primeira.',
    nomeDaCamada: 'Nome da camada',
    ok: 'OK',
    escolherCamada: (nome: string) => `Desenhar na camada ${nome}`,
    esconderCamada: (nome: string) => `Esconder a camada ${nome}`,
    mostrarCamada: (nome: string) => `Mostrar a camada ${nome}`,
    travadaSelo: 'travada',
    camadaAcao: {
      subir: 'Subir',
      descer: 'Descer',
      nome: 'Nome',
      travar: 'Travar',
      destravar: 'Destravar',
      tirar: 'Tirar',
    },
    camadaAcaoAria: {
      subir: (nome: string) => `Subir a camada ${nome}`,
      descer: (nome: string) => `Descer a camada ${nome}`,
      nome: (nome: string) => `Mudar o nome da camada ${nome}`,
      travar: (nome: string) => `Travar a camada ${nome}`,
      destravar: (nome: string) => `Destravar a camada ${nome}`,
      tirar: (nome: string) => `Tirar a camada ${nome}`,
    },
    camadasCheias: 'Seis camadas é o máximo. Tire uma que você não usa.',
    camadaNova: 'Camada nova, em cima de todas. Escreva o nome do que ela vai guardar.',
    camadaNomeOk: (nome: string) => `A camada se chama ${nome}. O nome diz o que ela guarda?`,
    camadaSemNome: (nome: string) =>
      `Ainda está "${nome}". Toque em Nome e escreva o que ela guarda, como "Sombra".`,
    camadaSumiu: (nome: string) => `A camada ${nome} sumiu da vista. Ela continua guardada.`,
    camadaVoltou: (nome: string) => `A camada ${nome} voltou.`,
    camadaTravou: (nome: string) => `A camada ${nome} ficou travada: nada muda nela sem querer.`,
    camadaDestravou: (nome: string) => `A camada ${nome} foi destravada.`,
    ordemMudou: 'A ordem mudou em todos os quadros. Olhe o que aparece na frente.',
    camadaTirada: (nome: string) =>
      `Tirei a camada ${nome} de todos os quadros. O Desfazer traz de volta.`,
    naoTiraTravada: (nome: string) => `A camada ${nome} está travada. Destrave antes de tirar.`,
    naoTiraUnica: 'Esta é a única camada. Ela fica.',
    camadaEscolhida: (nome: string) => `Agora você desenha na camada ${nome}.`,
    // Quadros (só no personagem).
    quadros: 'Quadros da animação',
    animacao: (nome: string) => `Animação ${nome}. Trocar de animação`,
    animacoes: 'Animações',
    novaAnimacao: 'Nova animação',
    nomeDaAnimacao: 'Nome da animação',
    oQueMuda: 'O que muda:',
    muda: {
      camada: (nome: string) => `a camada ${nome}`,
      lugar: 'o lugar',
      tamanho: 'o tamanho',
      pose: 'nada: é uma pose',
    },
    combinado: (muda: string) =>
      `Combinado: nesta animação muda ${muda}. O resto fica igual em todos os quadros.`,
    quadro: (numero: number) => `Quadro ${numero}`,
    novoQuadro: 'Novo quadro, cópia do último',
    falaQuadro: (numero: number) => `Quadro ${numero}. O anterior aparece clarinho para comparar.`,
    falaNovoQuadro: (numero: number, muda: string) =>
      `Quadro ${numero}, cópia do último. Mude só ${muda}.`,
    quadrosCheios: 'Oito quadros é o máximo desta animação.',
    papelDeSeda: 'Papel de seda',
    velocidade: 'Velocidade',
    velocidadeAria: (nome: string) => `Velocidade: ${nome}. Trocar`,
    vel: { devagar: 'Devagar', normal: 'Normal', rapido: 'Rápido' },
    verMexer: 'Ver mexer',
    parar: 'Parar',
    falaParou: 'Parou. Algum quadro pulou demais?',
    falaUmQuadro: 'Uma pose só não mexe. Faça mais um quadro.',
    falaMexendo: (muda: string) => `Repare no ritmo: ${muda} muda no mesmo passo?`,
    falaProximo: (numero: number) => `Quadro ${numero}. Toque de novo para o próximo.`,
    animacaoEscolhida: (nome: string) => `Animação ${nome}. O que muda de um quadro para o outro?`,
    animacaoNova: (nome: string) => `Animação nova: ${nome}. Dê um nome que diga o movimento.`,
    // Plano: Fazer, Fazendo e Feito.
    planoTitulo: 'Plano do desenho',
    planoDoPensa: 'Veio do plano do jogo, no Pensa',
    etapa: { fazer: 'Fazer', fazendo: 'Fazendo', feito: 'Feito' },
    passarPara: (item: string, etapa: string, proxima: string) =>
      `${item}: ${etapa}. Passar para ${proxima}`,
    toqueParaPassar: (proxima: string) => `Toque para passar para ${proxima}`,
    planoDica: 'Uma parte de cada vez. Quando uma etapa muda, o plano muda junto.',
    nomeDaParte: 'Nome da parte',
    porNoPlano: 'Pôr no plano',
    planoVazio: 'Escreva as partes do desenho, uma de cada vez.',
    planoFala: {
      fazer: (item: string) => `${item} voltou para fazer. O que mudou no plano?`,
      fazendo: (item: string) => `Fazendo agora: ${item}. Uma parte de cada vez.`,
      feito: (item: string) => `Feito: ${item}. Qual é a próxima parte?`,
    },
    // Versões, a imagem e o arquivo.
    versoesConta: (numero: number, maximo: number) => `${numero} de ${maximo} guardadas`,
    nomeDaVersao: 'Nome da versão',
    guardarVersao: 'Guardar versão',
    comparar: 'Comparar',
    voltarAEsta: 'Voltar a esta',
    voltarAVersao: (nome: string) => `Voltar à versão ${nome}`,
    semVersoes: 'Nenhuma versão ainda. Guarde a primeira quando gostar de como está.',
    versaoSemNome: 'Escreva um nome que diga o que mudou, como "capa azul".',
    versaoGuardada: (nome: string) => `Guardei "${nome}". Dá para abrir e continuar dali depois.`,
    versaoGrande:
      'Esta versão ficou grande demais para guardar. Tire o que você não usa e tente de novo.',
    voltou: (nome: string) =>
      `Voltei a "${nome}". O que estava na folha ficou guardado como "Antes de voltar".`,
    naoVoltou: 'Não deu para voltar a esta versão.',
    comparando: (nome: string) => `Lado a lado com "${nome}". O que mudou de lá para cá?`,
    hoje: (hora: string) => `hoje, ${hora}`,
    ontem: (hora: string) => `ontem, ${hora}`,
    fazerImagem: 'Fazer imagem para mostrar',
    imagemNota:
      'A imagem vai para Minhas criações. Ela não guarda as camadas nem os quadros: para continuar mudando, o desenho segue aqui, com as versões.',
    imagemFeita:
      'Fiz a imagem em Minhas criações. Ela é para mostrar: as camadas e os quadros ficaram só no desenho.',
    baixarArquivo: 'Baixar arquivo',
    arquivoNota: 'O arquivo guarda tudo: camadas, quadros e versões.',
    arquivoBaixado: 'Baixei o arquivo do desenho, com tudo dentro.',
    // Conferir antes do jogo.
    conferirTitulo: 'Conferir antes do jogo',
    conferirFala: 'Antes de levar ao jogo: confira cada item.',
    check: {
      camadas: 'Cada camada tem o nome do que guarda',
      versao: 'Guardei uma versão hoje',
      animacao: 'A animação volta ao começo sem pulo',
      cenario: 'O desenho aparece bem na frente do cenário',
      cenarioDoCenario: 'O personagem aparece bem na frente deste cenário',
      fora: 'Alguém de fora entendeu o desenho',
    },
    nota: {
      auto: 'A ferramenta conferiu',
      camadas: 'Falta nome em uma camada',
      semCamadas: 'Crie as camadas e dê nome a elas',
      versao: 'Abra Versões e guarde uma',
      animacao: 'O último quadro ficou longe do primeiro. Confira com "Ver mexer"',
      cenario: 'Confira com "Ver no cenário"',
      cenarioDoCenario: 'Confira com "Ver com o personagem"',
      fora: 'Mostre a alguém e pergunte',
    },
    previa:
      'Assim ele aparece no jogo, do tamanho de verdade. Dá para ver bem na frente do cenário?',
    previaAria: 'O desenho no cenário, do tamanho do jogo',
    tudoConferido: 'Tudo conferido.',
    faltam: (faltam: number, total: number) =>
      `Faltam ${faltam} de ${total}. Qual você confere agora?`,
    usarNoJogo: 'Usar no jogo',
    foiParaOJogo: 'O desenho foi para o jogo no Estúdio. Se mudar aqui, o jogo pega a versão nova.',
    semJogo: 'Este desenho não é de um jogo do Pensa: no Estúdio, use "Trazer do Pinta".',
    // Os apoios da tela (Prever começa ligado).
    apoio: {
      prever: {
        nome: 'Prever antes de mudar',
        texto: 'O Zappy pergunta o que vai acontecer antes de girar, espelhar ou crescer.',
      },
      cenario: {
        nome: 'Ver no cenário',
        texto: 'Um cenário seu aparece atrás, só para comparar.',
      },
      seda: { nome: 'Papel de seda', texto: 'O quadro anterior aparece clarinho.' },
    },
  },
  // O Pinta do Inventor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o Inventor"). As
  // frases do protótipo; o "robô" do exemplo virou "o desenho". Frases com texto da criança (nome
  // de camada, de parte, hipótese, crédito) nunca vão para a voz da plataforma.
  inventor: {
    voltar: 'Voltar para Minhas criações',
    plano: 'Plano',
    versoes: 'Versões',
    registro: 'Registro',
    arquivo: 'Arquivo',
    apoios: 'Apoios',
    fechar: 'Fechar',
    tarefa: 'Tarefa',
    tarefas: { desenhar: 'Desenhar', animar: 'Animar', conferir: 'Conferir no jogo' },
    tarefaFala: {
      desenhar: 'Desenhar: escolha uma parte e mude uma coisa por vez.',
      animar: 'Animar: cada quadro mostra o que muda em relação ao anterior.',
      conferir: 'Conferir no jogo: veja o tamanho, se aparece no fundo e onde o jogo encosta.',
    },
    painelDa: {
      desenhar: 'Painel de desenhar',
      animar: 'Painel de animar',
      conferir: 'Painel de conferir no jogo',
    },
    dicaInicial:
      'Escolha uma parte e mude uma coisa por vez. O contorno roxo mostra como era antes.',
    tool: {
      escolher: 'Escolher',
      lapis: 'Lápis',
      linha: 'Linha',
      formas: 'Formas',
      balde: 'Balde',
      apagar: 'Apagar',
      pegar: 'Pegar cor',
      mao: 'Mão',
    },
    ferramentaTitulo: (nome: string, tecla: string) => `${nome} (${tecla})`,
    fala: {
      escolher: 'Clique numa parte. A etiqueta mostra a camada e o grupo.',
      lapisSemCamada: 'O traço vai para a camada escolhida. Escolha uma na lista.',
      linha: 'Arraste para uma linha reta. Com Shift, ela anda de ⅛ em ⅛.',
      formas: 'Forma pronta: cheia, contorno ou os dois.',
      balde: 'Pinta o fundo ou o contorno da forma.',
      apagarSemCamada: 'Apaga só na camada escolhida.',
      pegar: 'Pega uma cor do desenho e guarda nas cores do projeto.',
      mao: 'Arraste para mover a folha. Segurar Espaço faz o mesmo.',
    },
    lapisNaCamada: (camada: string) => `O traço vai para a camada ${camada}.`,
    apagarNaCamada: (camada: string) => `Apaga só na camada ${camada}.`,
    // A barra do palco.
    referencia: 'Referência',
    linhaDoMeio: 'Linha do meio',
    tamanhoDoQuadro: 'Tamanho do quadro',
    dimensao: (w: number, h: number) => `${w} × ${h}`,
    fundoDaFase: 'Fundo da fase',
    fundos: { dia: 'Dia', noite: 'Noite' },
    caixaDeContato: 'Caixa de contato',
    linhaDoMeioLigou: 'A linha do meio ajuda a conferir se os dois lados ficaram parecidos.',
    linhaDoMeioSaiu: 'A linha do meio saiu.',
    referenciaEntrou: 'A referência fica ao lado. Ela não entra no desenho nem na imagem.',
    referenciaSaiu: 'A referência saiu da tela.',
    referenciaSoVista: 'Fica ao lado: não entra no desenho nem na imagem.',
    referenciaSemCredito: 'Sem crédito guardado.',
    escolherReferencia: 'Escolher a referência',
    trocarReferencia: 'Trocar',
    semReferencia: 'Ainda não há outro desenho ou foto na sua galeria.',
    referenciaAria: (nome: string) => `Referência: ${nome}`,
    // O rodapé.
    ouvirDica: 'Ouvir a dica',
    todosAtalhos: 'todos os atalhos',
    atalhosTitulo: 'Todos os atalhos',
    atalhosExtras: [
      { tecla: 'Ctrl+Z', nome: 'Desfazer' },
      { tecla: 'Ctrl+Shift+Z', nome: 'Refazer' },
      { tecla: 'Espaço', nome: 'Segurar para mover a folha' },
      { tecla: '?', nome: 'Esta lista' },
    ],
    // Desenhar.
    escolhido: 'Escolhido',
    oQueMexe: 'O que mexe',
    alvo: { camada: 'Só a camada', grupo: 'O grupo todo' },
    nadaEscolhido: 'Nada escolhido ainda',
    escolhidoCamada: (nome: string, grupo: string | null) =>
      grupo ? `${nome} · grupo ${grupo}` : nome,
    escolhidoGrupo: (nome: string, total: number) =>
      `grupo ${nome} · ${total} ${total === 1 ? 'camada' : 'camadas'}`,
    transformar: 'Transformar',
    jeito: { mover: 'Mover', tamanho: 'Tamanho', girar: 'Girar', espelhar: 'Espelhar' },
    nota: {
      mover: (passo: number) =>
        `Cada toque anda ${passo} pontos da folha. Com o mouse, arraste a parte.`,
      tamanhoJunto: 'Maior e Menor mudam largura e altura juntas: a proporção fica igual.',
      tamanhoSeparado:
        'Sem manter a proporção, largura e altura mudam separadas. Confira se a forma ainda parece a mesma.',
      girar: (graus: boolean) =>
        graus
          ? 'Cada toque gira 45°. Com o mouse, a alça para a cada 45°.'
          : 'Cada toque gira ⅛ de volta. Com o mouse, a alça para a cada ⅛.',
      espelhar: 'Espelhar troca o lado para onde a parte aponta. A forma e o tamanho ficam iguais.',
    },
    acao: {
      esquerda: 'Para a esquerda',
      direita: 'Para a direita',
      cima: 'Para cima',
      baixo: 'Para baixo',
      menor: 'Menor',
      maior: 'Maior',
      estreito: 'Mais estreito',
      largo: 'Mais largo',
      baixa: 'Mais baixo',
      alta: 'Mais alto',
      girarEsq: 'Girar para a esquerda',
      girarDir: 'Girar para a direita',
      deLado: 'De lado',
      dePonta: 'De ponta',
    },
    giroCurto: (sentido: -1 | 1, graus: boolean) =>
      `${sentido < 0 ? '↺' : '↻'} ${graus ? '45°' : '⅛'}`,
    manterProporcao: 'Manter a proporção',
    proporcaoSeparada: 'Agora largura e altura mudam separadas. A proporção pode mudar.',
    proporcaoJunta: 'Maior e Menor mantêm a proporção.',
    // O verbo de cada ação: a camada (feminino) e o grupo (masculino).
    feito: {
      esquerda: ['foi para a esquerda', 'foi para a esquerda'],
      direita: ['foi para a direita', 'foi para a direita'],
      cima: ['subiu', 'subiu'],
      baixo: ['desceu', 'desceu'],
      menor: ['ficou menor', 'ficou menor'],
      maior: ['ficou maior', 'ficou maior'],
      estreito: ['ficou mais estreita', 'ficou mais estreito'],
      largo: ['ficou mais larga', 'ficou mais largo'],
      baixa: ['ficou mais baixa', 'ficou mais baixo'],
      alta: ['ficou mais alta', 'ficou mais alto'],
      girarEsq: ['girou para a esquerda', 'girou para a esquerda'],
      girarDir: ['girou para a direita', 'girou para a direita'],
      deLado: ['virou de lado', 'virou de lado'],
      dePonta: ['virou de ponta-cabeça', 'virou de ponta-cabeça'],
    },
    mudouFala: (grupo: boolean, nome: string, verbo: string) =>
      `${grupo ? `O grupo ${nome}` : `A camada ${nome}`} ${verbo}. Confira o que mudou e o que ficou igual.`,
    travada: (grupo: boolean, nome: string) =>
      grupo
        ? `O grupo ${nome} tem camada travada. Destrave para mudar.`
        : `A camada ${nome} está travada. Destrave para mudar.`,
    escolhaPrimeiro: 'Escolha uma parte na folha ou na lista de camadas.',
    alvoGrupoFala: (nome: string) => `O grupo ${nome} muda inteiro, com as partes juntas.`,
    alvoCamadaFala: (nome: string) => `Só a camada ${nome} muda.`,
    semGrupo: 'Esta camada não está em grupo. Novo grupo junta ela num grupo.',
    numeros: (x: number, y: number, w: number, h: number, giro: string) =>
      `x ${x}  y ${y}  ·  ${w} × ${h}  ·  giro ${giro}`,
    giro: {
      0: 'reto',
      45: '⅛ de volta',
      90: '¼ de volta',
      135: '⅜ de volta',
      180: 'meia volta',
      225: '⅝ de volta',
      270: '¾ de volta',
      315: '⅞ de volta',
    },
    comparar: {
      titulo: 'Comparar a mudança',
      antes: 'Antes',
      agora: 'Agora',
      aindaNao: 'Ainda não mudou. Faça uma mudança e compare aqui o que mudou e o que ficou igual.',
      voltou: 'Voltou a ficar como era: nada mudou.',
      mudou: (mudou: string, igual: string) => `Mudou: ${mudou}. Ficou igual: ${igual}.`,
      aviso: ' A forma mudou junto com a proporção: era isso que você queria?',
      nomes: {
        posicao: 'a posição',
        tamanho: 'o tamanho',
        proporcao: 'a proporção',
        direcao: 'a direção',
        lado: 'o lado',
        cores: 'as cores',
      },
      afeta: (itens: string) => `Isso também muda: ${itens}.`,
      afetaJogo: 'o tamanho e o contato no jogo',
      afetaQuadro: (quadro: number, outros: number) =>
        `só o quadro ${quadro}: ${outros === 1 ? 'o outro quadro fica' : `os outros ${outros} quadros ficam`} como estava`,
      deNovo: (total: number) =>
        total === 1
          ? ' 1 conferência ficou para conferir de novo.'
          : ` ${total} conferências ficaram para conferir de novo.`,
      irConferir: 'Conferir no jogo',
    },
    // Camadas e grupos.
    camadasTitulo: 'Camadas e grupos',
    subir: 'Subir',
    descer: 'Descer',
    subirAria: 'Subir a escolhida',
    descerAria: 'Descer a escolhida',
    novoGrupo: 'Novo grupo',
    novoGrupoTitulo: 'A camada escolhida vai para um grupo novo',
    novaCamada: 'Nova camada',
    mudarNome: 'Mudar o nome',
    nomeDoGrupo: 'Nome do grupo',
    nomeDaCamada: 'Nome da camada',
    ok: 'Pronto',
    grupoComTotal: (nome: string, total: number) => `${nome} (${total})`,
    grupoPadrao: (numero: number) => `Grupo ${numero}`,
    abrirGrupo: (nome: string) => `Abrir o grupo ${nome}`,
    fecharGrupo: (nome: string) => `Fechar o grupo ${nome}`,
    esconderGrupo: (nome: string) => `Esconder o grupo ${nome}`,
    mostrarGrupo: (nome: string) => `Mostrar o grupo ${nome}`,
    travarGrupo: (nome: string) => `Travar o grupo ${nome}`,
    destravarGrupo: (nome: string) => `Destravar o grupo ${nome}`,
    escolherGrupo: (nome: string) => `Escolher o grupo ${nome}`,
    esconderCamada: (nome: string) => `Esconder a camada ${nome}`,
    mostrarCamada: (nome: string) => `Mostrar a camada ${nome}`,
    travarCamada: (nome: string) => `Travar a camada ${nome}`,
    destravarCamada: (nome: string) => `Destravar a camada ${nome}`,
    escolherCamada: (nome: string) => `Escolher a camada ${nome}`,
    grupoSumiu: (nome: string) => `O grupo ${nome} sumiu da tela. Ele continua no arquivo.`,
    grupoVoltou: (nome: string) => `O grupo ${nome} voltou.`,
    grupoTravou: (nome: string) => `O grupo ${nome} ficou travado: nada nele muda sem querer.`,
    grupoDestravou: (nome: string) => `O grupo ${nome} pode mudar de novo.`,
    camadaSumiu: (nome: string) => `A camada ${nome} sumiu da tela. Ela continua no arquivo.`,
    camadaVoltou: (nome: string) => `A camada ${nome} voltou.`,
    camadaTravou: (nome: string) => `A camada ${nome} ficou travada.`,
    camadaDestravou: (nome: string) => `A camada ${nome} pode mudar de novo.`,
    grupoNaFrente: (nome: string) => `O grupo ${nome} veio para a frente.`,
    grupoAtras: (nome: string) => `O grupo ${nome} foi para trás.`,
    grupoJaNaPonta: (nome: string, frente: boolean) =>
      `O grupo ${nome} já está ${frente ? 'na frente de tudo.' : 'atrás de tudo.'}`,
    camadaNaFrente: (nome: string) => `A camada ${nome} veio para a frente.`,
    camadaAtras: (nome: string) => `A camada ${nome} foi para trás.`,
    camadaJaNaPonta: (grupo: string | null, frente: boolean) =>
      grupo
        ? `A camada já está ${frente ? 'na frente' : 'atrás'} no grupo ${grupo}. Para passar de grupo, use Novo grupo ou mova o grupo.`
        : `A camada já está ${frente ? 'na frente de tudo' : 'atrás de tudo'}.`,
    jaSozinha: (nome: string, grupo: string) =>
      `A camada ${nome} já está sozinha no grupo ${grupo}.`,
    foiParaGrupo: (nome: string, grupo: string) =>
      `A camada ${nome} foi para o ${grupo}. Dê um nome que diga a função dele.`,
    gruposCheios: 'Já são 8 grupos, o máximo deste desenho.',
    camadasCheias: 'Já são 12 camadas, o máximo deste desenho.',
    grupoEscolhido: (nome: string, total: number) =>
      total === 1
        ? `O grupo ${nome} está escolhido: a camada dele muda junto.`
        : `O grupo ${nome} está escolhido: as ${total} camadas mudam juntas.`,
    camadaEscolhida: (nome: string, grupo: string | null) =>
      grupo
        ? `Escolhido: ${nome}, do grupo ${grupo}. Mude uma coisa por vez.`
        : `Escolhido: ${nome}. Mude uma coisa por vez.`,
    camadaNova: 'Camada nova. O que você desenhar agora entra nela.',
    semCamadas: 'Este desenho ainda não tem camadas. Toque em Nova camada.',
    nomeMudou: 'Nome guardado.',
    // Animar.
    animacao: 'Animação',
    animacaoComTotal: (nome: string, total: number) => `${nome} · ${total}`,
    animacaoFala: (nome: string, total: number) =>
      `Animação ${nome}: ${total} ${total === 1 ? 'quadro.' : 'quadros.'}`,
    quadroMuda: (numero: number) => `Quadro ${numero} · o que muda`,
    quadro: (numero: number) => `Quadro ${numero}`,
    quadros: 'Quadros',
    novoQuadro: 'Novo quadro',
    copiaUltimo: 'copia o último',
    tirarQuadro: 'Tirar',
    tirarQuadroAria: (numero: number) => `Tirar o quadro ${numero}`,
    quadrosCheios: 'Já são 12 quadros, o máximo desta animação.',
    precisaUm: 'A animação precisa de pelo menos um quadro.',
    quadroNovo: (numero: number) => `Quadro ${numero} é uma cópia do último. Mude algo nele.`,
    quadroSaiu: (numero: number, total: number) => `O quadro ${numero} saiu. Agora são ${total}.`,
    quadroEscolhido: (numero: number, total: number) => `Quadro ${numero} de ${total}.`,
    ritmo: 'Ritmo',
    porSegundo: (fps: number) => `${fps} por segundo`,
    maisDevagar: 'Mais devagar',
    maisRapido: 'Mais rápido',
    ritmoNota: (segundos: string, total: number, duracao: string) =>
      total === 1
        ? `Cada quadro fica ${segundos} s.`
        : `Cada quadro fica ${segundos} s. Os ${total} quadros levam ${duracao} s.`,
    ritmoFala: (fps: number) => `${fps} quadros por segundo. Toque em Ver mexer para comparar.`,
    verMexer: 'Ver mexer',
    parar: 'Parar',
    proximoQuadro: 'Próximo quadro',
    papelDeSeda: 'Papel de seda',
    mexendo: (fps: number) => `Mexendo a ${fps} por segundo.`,
    parou: 'Parou de mexer.',
    umQuadroSo: 'Com um quadro só não tem o que mexer. Faça um quadro novo.',
    umaPose: 'Uma pose só: não precisa voltar ao começo.',
    voltaSim: 'Volta ao começo: o último quadro fica perto do primeiro, então o movimento emenda.',
    voltaNao: 'O último quadro fica longe do primeiro: o movimento vai dar um pulo ao recomeçar.',
    cenarioSemQuadros: 'O cenário não tem quadros. Anime um personagem.',
    // Conferir no jogo.
    conferirTitulo: 'Conferir no jogo',
    conferirIntro:
      'Tamanho, visibilidade e contato são coisas diferentes. Confira uma de cada vez e marque o que você viu.',
    cartao: { tamanho: 'Tamanho', visivel: 'Aparece no fundo', contato: 'Contato' },
    estado: { hipotese: 'Hipótese', conferido: 'Conferido', mudou: 'Mudou depois' },
    suaHipotese: (texto: string) => `Sua hipótese: ${texto}`,
    conferi: 'Conferi',
    conferidoMarca: 'Conferido ✓',
    conferirDeNovo: 'Conferir de novo',
    conferidoFala: (titulo: string) =>
      `${titulo}: conferido. Isso agora é algo que você viu, não só uma ideia.`,
    desmarcado: 'Desmarcado. Confira de novo quando quiser.',
    tamanhoTexto: (altura: number, heroi: number, razao: string) =>
      `No jogo, o desenho tem ${altura} px de altura e o herói tem ${heroi}. O desenho fica ${razao} vez a altura do herói. É o que você queria?`,
    tamanhoCenario: (w: number, h: number) =>
      `O cenário tem ${w} × ${h}. A tela da prévia tem 640 × 360: confira se ele cobre o fundo sem cortar o que importa.`,
    tamanhoVazio: 'O desenho ainda está vazio: desenhe algo para medir.',
    visivelTexto: (valor: string, noite: boolean, ok: boolean) =>
      `A cor principal tem contraste ${valor} : 1 com o fundo ${noite ? 'da noite' : 'do dia'}. ${ok ? 'Acima de 3 : 1 ela aparece bem.' : 'Abaixo de 3 : 1 ela quase some.'}`,
    visivelContorno: (noite: boolean) =>
      `Com o contorno claro, o desenho se destaca no fundo ${noite ? 'da noite.' : 'do dia.'}`,
    visivelSemCor: 'O desenho ainda não tem uma cor cheia para medir.',
    contornoClaro: 'Contorno claro',
    contornoLigou: 'Contorno claro em volta das partes. Compare no fundo da noite e no do dia.',
    contornoSaiu: 'O contorno claro saiu.',
    contatoTexto: (w: number, h: number, dw: number, dh: number) =>
      `A caixa de contato é o quadro todo: ${w} × ${h}. O desenho ocupa ${dw} × ${dh}, então o jogo encosta antes de tocar no desenho.`,
    contatoAjustado: (w: number, h: number) =>
      `A caixa de contato segue o desenho: ${w} × ${h}. O jogo encosta quando toca no desenho.`,
    ajustarQuadro: 'Ajustar o quadro ao desenho',
    ajustou: 'O quadro agora segue o desenho, com uma folga de 4 de cada lado.',
    jaAjustado: 'O quadro já segue o desenho.',
    usarNoJogo: 'Usar no jogo',
    falta: (lista: string) => `Falta conferir ${lista}.`,
    faltaNomes: { tamanho: 'o tamanho', visivel: 'se aparece no fundo', contato: 'o contato' },
    mudouNoEnvio: 'O desenho mudou. Confira de novo antes de usar no jogo.',
    foiParaOJogo:
      'O desenho foi para o jogo. Quando você mudar o desenho, o jogo recebe a mudança.',
    semJogo: 'Este desenho não é de um jogo do Pensa: no Estúdio, use "Trazer do Pinta".',
    previaAria: (noite: boolean) =>
      `Prévia de uma fase ${noite ? 'de noite' : 'de dia'} com o desenho ao lado do herói`,
    heroi: 'herói',
    fundoFala: (nome: string) => `Fundo ${nome}. Veja se o desenho ainda aparece bem.`,
    caixaLigou: 'A caixa amarela é onde o jogo considera que o desenho encosta.',
    caixaSaiu: 'A caixa de contato sumiu da prévia. Ela continua valendo no jogo.',
    // Plano.
    planoResumo: (feitas: number, total: number) => `${feitas} de ${total} partes feitas`,
    planoIntroPensa:
      'As partes vieram da missão do Pensa. Cada uma diz do que depende e como você confere que ficou pronta.',
    planoIntro: 'Cada parte diz do que depende e como você confere que ficou pronta.',
    estadoDaParte: { fazer: 'Fazer', fazendo: 'Fazendo', feito: 'Feito' },
    avancarParte: (nome: string, estado: string) => `${nome}: ${estado}. Avançar`,
    espera: (dep: string) => `Espera: ${dep}`,
    dependeDe: (dep: string) => `Depende de: ${dep} ✓`,
    semDependencia: 'Não depende de outra parte',
    trocarDependencia: (nome: string) => `Trocar do que ${nome} depende`,
    comoConfiro: (texto: string) => `Como confiro: ${texto}`,
    comoConfiroCampo: 'Como você confere que ficou pronta',
    estimei: (n: number) => `Estimei ${n} ${n === 1 ? 'aula' : 'aulas'}`,
    estimeiLevou: (estimei: number, levou: number) =>
      `Estimei ${estimei} ${estimei === 1 ? 'aula' : 'aulas'}, levou ${levou}${levou === 1 ? ' aula.' : ' aulas.'}`,
    estimarMenos: 'Estimar menos aulas',
    estimarMais: 'Estimar mais aulas',
    levouMenos: 'Levou menos aulas',
    levouMais: 'Levou mais aulas',
    novaParte: 'Nova parte',
    porNoPlano: 'Pôr no plano',
    parteNova: 'Parte nova. Ela depende da última; troque se não for assim.',
    parteVazia: 'Escreva a parte e como você vai saber que ficou pronta.',
    planoCheio: 'Já são 12 partes, o máximo do plano.',
    esperaFala: (dep: string) =>
      `Esta parte espera ${dep}. Dá para começar, mas confira essa parte antes de terminar.`,
    parteFala: (nome: string, estado: string) => `${nome}: ${estado.toLowerCase()}.`,
    // Versões.
    versoesConta: (total: number, max: number) => `${total} de ${max}`,
    compararVersao: 'Comparar',
    voltarAEsta: 'Voltar a esta',
    agoraSemGuardar: 'sem guardar',
    versaoAgora: 'Agora',
    criterios: { longe: 'Dá para ler de longe', ideia: 'Combina com a minha ideia' },
    criteriosDica: 'Marque os critérios nas duas: assim a escolha fica explicada.',
    nomeDaVersao: 'Nome da versão',
    porque: 'O que mudou e por quê (se quiser)',
    porqueAria: 'O que mudou e por quê',
    guardarVersao: 'Guardar versão',
    versaoSemNome: 'Dê um nome que diga o que esta versão tem de diferente.',
    versaoGuardada: (nome: string) => `Versão "${nome}" guardada.`,
    versaoGrande: 'Esta versão não cabe. Tire algo do desenho ou guarde menos versões.',
    comparando: (nome: string) => `Comparando ${nome}. Marque os critérios nas duas.`,
    voltou: (nome: string) =>
      `Voltou a ${nome}. O que estava antes ficou guardado como "Antes de voltar a ${nome}".`,
    naoVoltou: 'Não deu para voltar a esta versão.',
    // Registro.
    registroTitulo: 'Registro de testes',
    registroIntro:
      'Hipótese é o que você acha que vai acontecer. Conferido é o que você testou e viu.',
    estadoDoTeste: {
      aberta: 'Hipótese',
      confirmou: 'Conferido: confirmou',
      naoConfirmou: 'Conferido: não confirmou',
    },
    ligadaA: (titulo: string) => `Ligada a: ${titulo}, em Conferir no jogo`,
    oQueVi: (texto: string) => `O que vi: ${texto}`,
    testeiConfirmou: 'Testei: confirmou',
    testeiNao: 'Testei: não confirmou',
    viuConfirmou: 'Testei e aconteceu o que eu achava.',
    viuNao: 'Testei e não foi assim. Vale outra hipótese.',
    registrado: 'Registrado. O que você viu fica junto da hipótese.',
    comecarDeUmaIdeia: 'Começar de uma ideia',
    inicios: {
      desenhar: [
        { texto: 'Acho que, maior, esta parte chama mais atenção.', liga: null },
        { texto: 'Acho que espelhar esta parte não muda nada.', liga: null },
      ],
      animar: [
        { texto: 'Acho que a 12 por segundo o movimento fica rápido demais.', liga: null },
        { texto: 'Acho que com 4 quadros o movimento trava.', liga: null },
      ],
      conferir: [
        { texto: 'Acho que o desenho fica maior que o herói.', liga: 'tamanho' },
        { texto: 'Acho que o desenho some no fundo da noite.', liga: 'visivel' },
        { texto: 'Acho que o jogo encosta antes de tocar no desenho.', liga: 'contato' },
      ],
    },
    novaHipotese: 'Nova hipótese',
    acho: 'Acho que…',
    falarHipotese: 'Falar a hipótese',
    guardar: 'Guardar',
    ligarA: 'Ligar a uma conferência',
    nenhuma: 'Nenhuma',
    hipoteseVazia: 'Escreva o que você acha que vai acontecer. Pode começar com "Acho que".',
    hipoteseGuardada: 'Hipótese guardada. Teste e volte para marcar o que viu.',
    podeMudar: 'Pode mudar as palavras antes de guardar.',
    ouviAssim: 'Ouvi assim. Confira o texto antes de guardar: ele fica do jeito que você falou.',
    registroCheio: 'Já são 30 hipóteses, o máximo do registro.',
    // Arquivo e créditos.
    arquivoTitulo: 'Arquivo e créditos',
    ficha: {
      arquivo: 'Arquivo',
      formato: 'Formato',
      tamanho: 'Tamanho',
      mudou: 'Mudou',
      autoria: 'Autoria',
    },
    formatoValor: 'Pinta editável: camadas, grupos e quadros',
    autoriaValor: (apelido: string) => `${apelido} (o seu apelido)`,
    semApelido: 'Você (ainda sem apelido público)',
    baixarEditavel: 'Baixar o editável',
    exportarImagem: 'Exportar imagem',
    imagemNota: 'A imagem vai para o jogo ou para mostrar. A versão editável continua aqui.',
    trazerDeVolta: 'Trazer de volta um arquivo seu',
    trazerNota: 'O arquivo entra na galeria como um desenho novo.',
    creditosTitulo: 'Créditos e referências',
    tipoDoCredito: 'Tipo do crédito',
    tipos: { mim: 'Feito por mim', reuso: 'Reutilizado', ajuda: 'Ajuda recebida' },
    dicaDoCredito: { mim: 'O que você fez', reuso: 'De onde veio', ajuda: 'Quem ajudou e como' },
    creditoCampo: 'De onde veio ou quem ajudou',
    creditoVazio: (dica: string) => `Escreva ${dica.toLowerCase()}.`,
    creditoGuardado: 'Crédito guardado. Fica no arquivo e vai com o desenho para o Estúdio.',
    creditosCheios: 'Já são 20 créditos, o máximo do arquivo.',
    semCreditos: 'Nenhum crédito ainda.',
    baixado: (nome: string) =>
      `${nome}.pinta.json foi para Downloads. Ele abre de novo aqui, com tudo editável.`,
    imagemFeita: (nome: string, dimensao: string) =>
      `${nome}.png foi para Downloads: ${dimensao}, sem as camadas.`,
    // Apoios.
    apoio: {
      numeros: {
        nome: 'Números junto do desenho',
        nota: 'Posição, tamanho e giro da parte escolhida.',
      },
      graus: { nome: 'Giros em graus', nota: '45° no lugar de ⅛ de volta.' },
      original: {
        nome: 'Como era antes',
        nota: 'O contorno roxo tracejado da parte antes de mudar.',
      },
      atalhos: {
        nome: 'Atalhos na tela',
        nota: 'As letras das ferramentas no canto de cada botão.',
      },
      menosMovimento: { nome: 'Menos movimento', nota: 'Ver mexer passa um quadro por toque.' },
    },
    // A galeria: o crédito da foto trazida.
    fotoTitulo: 'De onde veio esta foto?',
    fotoTexto:
      'Escreva de onde veio a foto: quem tirou, o site ou o livro. O crédito fica guardado no desenho.',
    fotoCampo: 'De onde veio',
    fotoSeguir: 'Continuar',
    fotoVazio: 'Escreva de onde veio a foto para continuar.',
    fotoCancelar: 'Cancelar',
  },
  // Rótulos de acessibilidade (aria-label) + defaults do modelo que aparecem na
  // UI — centralizados aqui p/ i18n e p/ não repetir literais soltos nas telas.
  a11y: {
    drawArea: 'Área de desenho',
    tools: 'Ferramentas',
    close: 'Fechar',
    colorLabel: (index: number) => `Cor ${index}`,
    frameLabel: (number: number) => `Quadro ${number}`,
    sheetFrame: (name: string, number: number) => `${name}: quadro ${number}`,
    step: (current: number, total: number) => `Passo ${current} de ${total}`,
    openAsset: (label: string) => `Abrir ${label}`,
    defaultLayer: 'Chão',
    defaultAnimation: 'animação',
    /** Nome de fábrica de uma paleta personalizada que chegou sem nome. */
    customPaletteName: 'Minha paleta',
  },
} as const
