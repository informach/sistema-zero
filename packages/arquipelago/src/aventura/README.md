# Primeira aventura do Arquipélago

O host Kids informa a faixa efetiva do perfil ao montar o cliente. Na versão 2 do contrato, a página sem faixa (como a Família) abre a aventura com a proposta Realizador. Na versão 1, a ausência de faixa mantém o mundo anterior. Quem já jogava também pode entrar nesse mundo pelo menu da aventura.

- `index.tsx` integra a tela ao contexto do jogo. Usa as mesmas permissões, revisão de salvamento, recuperação de conflitos, pausa e limite de tempo. O campo opcional `aventura` mantém os lotes da aventura independentes da Morada anterior. O diário grava os animais descobertos. As capturas de tela ficam na sessão.
- `fisica/corpo.ts` seleciona a escala macro e os parâmetros da cápsula. `motor.ts` mantém os atalhos de geografia, pontes, grade e construção para o restante da cena. `ilhas.ts` compõe a tela, a sessão e a carga. O AbortSignal encerra ouvintes, animação e recursos gráficos. A inicialização do WASM pode ser compartilhada. O mundo, a câmera, os comandos e os recursos do avatar pertencem a cada sessão.
- `faixas.ts` define a proposta de cada faixa. Uma mudança de faixa durante a trilha reinicia as placas sem apagar os lotes ou os baús. A ponte já liberada continua aberta.
- `avatar.ts` usa as peças do avatar da conta. Se a conexão com o catálogo falhar, continua disponível o personagem de partida.
- `modelos.json` contém os modelos otimizados da versão 3D aprovada, derivados dos pacotes de informach/artes-3d e dos personagens da plataforma. Cada chave identifica uma malha compactada em gzip, codificada em base64, com dimensões, posições, índices, normais e cores. O playground e a publicação separam o material comum e as duas ilhas, com hash e integridade por arquivo. Não há acesso ao GitHub durante o jogo. Os ícones em `icones.json` vêm do Lucide, com a licença nesta pasta.

## Conferência

Execute os testes do pacote e de arquipelago-contracts e compile o cliente. Em /arquipelago, confira a faixa indicada na barra, abra o livro e teste um erro antes de concluir a rota. Acenda o Farol, atravesse, abra Construir, altere o telhado da cabana e salve. Reabra o mesmo perfil e verifique a cabana, a Morada da Ilha Faísca e o diário. A interface deve continuar permitindo voltar à plataforma e respeitando o limite de tempo.

## Conferência do carregamento

Na primeira visita de um perfil Kids com faixa, confira no painel de rede se a aventura carregou os três pacotes de modelos e apenas as peças do avatar usado. A entrada não deve antecipar os oito modelos GLB da cena clássica. Abra o mundo anterior pelo menu e confira se os modelos passam a carregar e se o personagem continua animado. Repita com um perfil sem faixa, que começa no mundo clássico.

## Parque e Castelo do Sol

A Ilha Faísca oferece as mesmas nove atrações às sete faixas desde o início. O mapa leva à praça do parque. Para embarcar, aproxime-se da seta no chão ou escolha uma estação em Brinquedos e use Brincar. No carrossel, escolha a sela. A tecla E ativa a ação principal e sai do brinquedo. Menos movimento mantém a câmera fixa durante os passeios e abre o mirante sem a animação de subida.

No castelo, a porta central dá acesso ao salão. Entre pelas aberturas laterais ou use Salas para visitar o trono, a biblioteca e a escada. Na passarela, use os controles de caminhada ou toque no piso. A estante usa uma sequência por faixa, com dica opcional e tentativa sem perda dos símbolos corretos.

- A ordem de `atracoes` em `passeios.ts` identifica os selos já salvos. Preserve os índices. As chaves opcionais `brinquedos` e `castelo` ficam dentro de `aventura`. Castelo 1 indica a passagem aberta e 2 indica o tesouro encontrado.
- `brinquedos.ts` coordena as fábricas de `parque/`. A montagem agrupa as partes rígidas por pivô, separa as cestas do modelo de balões e calcula o ponto do passageiro na mesma curva do veículo. As posições salvas permanecem em terra firme.
- Rode `bun test tests/parque.test.ts tests/parque-cena.test.js` em packages/arquipelago para verificar as estações, as trajetórias, as duas câmeras, as pistas e a abertura da passagem. No navegador, confira também o desembarque antecipado, o retorno ao perfil, o movimento na torre e o acesso ao Bosque.

## Objetos da horta, dos percursos e do piquenique

Modelos de informach/artes-3d, árvore da biblioteca `727155d0182f4f3899ece1dddef8bb3e7a198c7f`. Os GLB foram convertidos para as mesmas malhas compactadas com cores por vértice de `modelos.json`.

- `rega` — `cidade/fazenda/glb/regador_grande_laranja.glb`
- `colmeia` — `cidade/fazenda/glb/colmeia_caixa_menta.glb`
- `aboboras` — `cidade/fazenda/glb/canteiro_abobora_rama.glb`
- `caixaAboboras` — `cidade/fazenda/glb/caixote_aboboras.glb`
- `horta` — `cidade/fazenda/glb/moldura_canteiro_vazia.glb`
- `carrinho` — `cidade/fazenda/glb/carrinho_mao_vermelho.glb`
- `gancho` — `cidade/fazenda/glb/poste_gancho_lampiao.glb`
- `setas` — `cidade/props_camping/glb/placa_trilha_setas.glb`
- `livro` — `moveis/livros/glb/livro_aberto.glb`
- `cesto` — `cidade/props_praia/glb/cesta_piquenique.glb`
- `toalha` — `cidade/props_praia/glb/toalha_praia_listras.glb`
- `lampiao` — `cidade/props_camping/glb/lampiao_camping_azul.glb`
- `mesaBosque` — `cidade/props_lazer/glb/mesa_piquenique_coberta.glb`
- `couve` — `cidade/fazenda/glb/canteiro_repolho.glb`
- `pedestal` — `cidade/parque_construcoes/glb/plataforma_baixa_quadrada.glb`
- `cenoura` — `moveis/comida/glb/cenoura.glb`
- `folhas` — `moveis/comida/glb/alface.glb`
- `suco` — `moveis/comida/glb/copo_suco_laranja.glb`
- `pao` — `moveis/comida/glb/baguete.glb`
- `banana` — `moveis/comida/glb/banana.glb`

Os retratos em `retratos.json` foram renderizados em fundo transparente a partir dessas malhas e dos seis animais da aventura. A escolha de sementes e os convites exibem o nome junto da figura.

## Duas ilhas e o Livro Dourado

- O caminho da Capi abre a ponte na primeira visita. Refazer a missão mantém a ponte, os lotes e o diário. A primeira tentativa completa e a rota que funcionou ficam no livro. Os perfis antigos começam a registrar as tentativas na próxima partida.
- O piquenique usa uma colheita e o registro de um bicho. O diário orienta cada etapa. Há três canteiros independentes, com escolha de cultura e estados de crescimento. O estágio da antiga horta é retomado no primeiro canteiro.
- O pomar mostra uma maçã de cada vez. Ande ou use a ajuda para chegar até ela. Ao sair, a cesta continua disponível, sem contagem regressiva.
- Cada pista tem seis saltos, com retomada no último pouso. O salto guiado usa a gravidade e as colisões do jogador. Os controles livres continuam disponíveis. Duas páginas vêm dos percursos e quatro podem ser encontradas seguindo as pistas do livro.
- Os registros novos ficam no campo opcional `aventura.livro` do salvamento existente. A mudança de faixa só invalida a ordem de convites ainda não concluída e o rascunho da missão em curso. Os convites podem ser refeitos sem desmontar a festa.

Para validar, rode os testes de jornada, parque e contratos, faça a travessia, complete as duas pistas, saia no meio da horta e reabra o mesmo perfil. Confira a cesta, a missão refeita, o acesso ao Bosque e a retomada das construções. Verifique teclado e toque, inclusive com menos movimento.

## Os sinais da Íris

Malhas de `informach/artes-3d`, árvore `727155d0182f4f3899ece1dddef8bb3e7a198c7f`.

- `siri` — `bichos/caranguejo.glb`
- `estrelaMar` — `bichos/estrela_do_mar.glb`
- `tartaruga` — `bichos/tartaruga_marinha.glb`
- `praieira` — `cidade/props_praia/glb/barraca_praia_mesa.glb`
- `aerostato` — `cidade/aeronaves/glb/dirigivel_arco_iris.glb`
- `fantasia` — `cidade/fantasia/glb/arvore_fabulosa_pacote.glb`
- `rodaVento` — `cidade/fazenda/glb/catavento_torre.glb`
- `girassois` — `cidade/fazenda/glb/talhao_girassol_florido.glb`
- `pipa` — `cidade/parque_objetos/glb/estatua_crianca_pipa.glb`
- `casaLilas` — `cidade/predios_magicos/glb/casa_cogumelo_lilas.glb`
- `lanterna` — `cidade/props_lazer/glb/lanterna_pedra.glb`
- `lanternas` — `cidade/props_lazer/glb/poste_lanternas_chinesas.glb`
- `varal` — `cidade/props_lazer/glb/varal_lanternas_7m.glb`
- `magenta` — `cidade/vegetacao/glb/cogumelo_conico_magenta.glb`
- `azul` — `cidade/vegetacao/glb/cogumelo_redondo_azul.glb`
- `sapo` — `bichos/sapo.glb`

### Como jogar e verificar

- Entre por **Diário → Os sinais da Íris**, pelo mapa ou a pé. Os locais 14 e 15 de cada ilha ficam ligados às trilhas. O acesso ao Bosque continua dependendo da ponte.
- Cada peça avança de 1 a 3 e retorna a 1. Use os controles por toque, clique ou as teclas 1, 2 e 3. Faísca tem indicação permanente e Explorador usa bolinhas. Construtor trabalha com quantidades, Inventor com o ciclo e Arquiteto com o modelo invertido. Visionário liga peças vizinhas e Realizador fecha o ciclo. Em uma nova tentativa, a ordem do desenho muda.
- O rascunho em `livro.sinais` mantém a regra da faixa em que começou. O próximo desenho usa a faixa atual. `sinais.test.ts` percorre todos os estados dos quatro lugares nas três variações para cada faixa.
- Depois de resolver, siga a pista até o animal e guarde a lembrança. As quatro lembranças, a bandeira e as seis páginas liberam a carta. A colheita, a missão da Capi e o piquenique continuam independentes.
- Com os quatro sinais, escolha o desenho e a cor no Farol. Confira a bandeira no Farol, na entrada dos dois lotes e no dirigível. No passeio, experimente as quatro vistas, o pouso, o modo de movimento reduzido e a reabertura do perfil. A posição no ar nunca é gravada.

## Água nas duas primeiras ilhas

No mapa, abra **Porto do Nico**, **Rio das Estrelas** ou **Lago da Lua**. Teste **Nadar**, **Voltar à margem**, a canoa, o controle por toque e as setas. Quem entra a pé pode voltar ao último ponto seguro em terra. No passeio, **Sair** retorna ao ponto de embarque. A opção **Menos movimento** inicia a canoa no modo manual, mantém a orientação da câmera e suspende ondas, balanço, espuma animada e respingos. O percurso guiado segue disponível.

- A origem das artes é a árvore `3c2ccd1583104aab88e0710615388f9b9b666a4a` de `biblioteca_aventura` em `informach/artes-3d`. As texturas `agua_caustica`, `agua_espuma` e `agua_ondas_normal` foram convertidas de PNG para WebP. O casco e o remo vêm de `templo/objetos/glb/canoa.glb` e `templo/objetos/glb/remo_canoa.glb`, com o remo separado para a animação.
- O avatar usa os clipes do perfil. O nível da água e o leito em `aguas.ts` orientam a flutuação, as cores da superfície, as colisões com o relevo e o calado da canoa. A travessia entre as ilhas continua vinculada à missão da Capi e ao Farol.
- Rode `bun test tests/aguas.test.ts` no pacote. Verifique também a travessia a pé pela passarela do rio nos dois sentidos, a passagem da canoa sob ela, a saída do lago pela margem e a reabertura do jogo após fechar na água.

## Quintal e câmera

- A casa inicial tem o quarto mobiliado e o terreno livre. Os objetos salvos são do jogador. Em Jardim, Guardar plantas mostra uma prévia e só altera a cópia em edição quando confirmado. Use Desfazer ou saia sem salvar para cancelar.
- A câmera fica em Câmera. Escolha Mover ou Girar e inclinar e arraste, ou use os botões. Q e E giram 45°, as setas deslocam a vista, + e − mudam o zoom e 0 enquadra a grade. Há zoom de pinça. O segundo dedo cancela o toque de construção até que todos saiam da tela.
- Passear usa os colisores do rascunho. Voltar a construir mantém a câmera e o histórico da edição. A posição de teste e as alterações só afetam o lote salvo após Salvar.
- Validar nas duas ilhas com perfil novo e antigo, inclusive uma planta colocada pela criança, troca de faixa, cancelamento da prévia e reabertura após salvar.

## O segundo mapa da Íris

- O Diário abre o acervo, as doze expedições, seis observações de fauna e cinco segredos. A sugestão do dia é opcional. A travessia segue a história da Capi e do Farol. A vista aérea, os atalhos e a retomada também respeitam a ponte.
- Os IDs em expedicoes.ts são persistentes. Não reordenar a lista. As versões, os rascunhos e os recordes ficam em aventura.mapa. Fotografias não entram no salvamento. A primeira versão recuperável da casa é a que já existia antes da primeira edição com esse recurso. Restaurar só altera o rascunho até Salvar.
- cenariosMapa.js reúne as praças, as trilhas e os modelos otimizados de informach/artes-3d (biblioteca e biblioteca_aventura). Ao mover uma plataforma, atualizar também o colisor e sincronizar o mundo físico antes de consultar o piso.
- Rodar bun test tests/segundo-mapa.test.ts. Em cada faixa, retomar uma página, estrear, experimentar outra composição e rever a estreia. Conferir também as duas pistas, o álbum, a irrigação e o retorno da câmera ao sair do mapa.

### Oficinas e continuidade

- `oficinas.ts` distribui as ações, ajudas e condições para estrear entre os módulos de oficinas. O painel e os toques no cenário chamam as mesmas ações. `palcos.ts` desenha o resultado e `caminhosIris.ts` associa os lugares a pistas da história.
- `autoria.ts` reabre as assinaturas de três símbolos dos saves antigos. Ao editar, a página guarda também o desenho detalhado. Preservar a assinatura de estreia mesmo quando ela ainda não tem desenho. A visita em dupla usa uma cópia no mesmo aparelho.
- No parque, `expositor.ts` solicita à plataforma as criações compatíveis com a tela do fliperama. Guardar só o identificador da obra. Testar também sem galeria, com a obra excluída e com a conexão interrompida. O efeito opcional Bolha em `bolha.json` é uma amostra mono de 8 bits a 11.025 Hz do banco de efeitos do Sonora.
- Rodar `bun test tests/oficinas-iris.test.js`. No jogo, completar as duas rotas de cada pista, testar uma lacuna impossível, reabrir o rascunho e conferir a melhor marca após estrear. Voltar à estreia do rio depois de abrir o Lago da Lua e alternar os pontos de vista do ensaio.

## Responsabilidades e unidades

A entrada pública continua em `montarIlhas`. O host fornece `PerfilAventura`. A sessão mantém o avatar, o sinal de cancelamento, as permissões e o controle de revisão do host. O mundo usa metros, radianos e segundos com eixo Y para cima.

| Módulo | Responsabilidade |
| --- | --- |
| `simulacao.ts`, `fisica/comandos.ts`, `interacoes.ts` | Passo fixo de 1/60 s, bordas de entrada, modo de deslocamento, progresso da torre e selos. Uma pausa invalida o saldo. A conta continua a cargo do host. |
| `fisica/mundo.ts`, `contato.ts`, `fisica/locomocao.ts`, `fisica/navegacao.ts` | Formas e filtros, cápsula, degraus, apoio móvel, trajeto livre. Atualizar o índice de estáticos em tempo zero somente depois de mudar os colisores. Corpos dinâmicos da bancada ficam em outro mundo. |
| `ilhas/` | Coordenadas, montagem e sementes por região. Preservar a ordem de inserção dentro de cada região. As sementes correspondem ao estado antes de cada região no cenário original. |
| `construcao/`, `oficinas/`, `palcos/` | Catálogo, casa, validação, registros de projetos, regras por família e representação de cada palco. Uma recusa ao guardar precisa restaurar a página anterior. |
| `apresentacao/`, `interface/` | Câmera, pose interpolada, setores de instâncias e resolução. Diálogos, painel, diário, mapa e missão. Preservar o foco ao atualizar o conteúdo. |
| `aguas.ts`, `canoa.ts`, `lagoParque.ts` | Altura por bacia, normal e fluxo. Lago do parque em coordenadas locais. Margens usam nível médio com histerese. A corrente afeta respingos. |
| `recursos/`, `scripts/arte-da-aventura.ts` | Manifesto de arte, validação de integridade no fetch, preparação limitada e transferência dos buffers. Sem Worker, a página usa o mesmo decodificador. O local do save tem preferência e a entrada aguarda as duas ilhas prontas. |

## Reproduzir as verificações

Dentro de `packages/arquipelago`, use a versão do Bun da CI e instale o Chromium do Playwright. O script aceita CHROME_PATH quando necessário. Todos os dados de conta são sintéticos e a página é servida em memória.

```sh
bun run typecheck
bun test tests/contexto-aventura.test.js tests/migracao-aventura.test.ts tests/arquitetura-aventura.test.ts tests/corpos-rapier.test.ts tests/apoios-do-parque.test.js tests/laboratorio-ilhas.test.ts tests/aguas.test.ts
bun run build
node node_modules/playwright-core/cli.js install chromium
ROTA=parque bun run test:aventura
ROTA=canoa bun run test:aventura
ROTA=canoa ANIMAR=1 bun run test:aventura
ROTA=projetos MOBILE=1 bun run test:aventura
ROTA=controles bun run test:aventura
ROTA=viagens VIS=1 LIST=construtor bun run test:aventura
```

Omitir LIST executa as sete faixas. VIS=1 mantém as chamadas de desenho e permite inspecionar capturas. Os ensaios sem VIS verificam ações e estado e não servem para medir fluidez. ANIMAR=1 permite movimento normal. SEM_WORKER=1 exercita o caminho local. DIST aponta para um cliente compilado alternativo. Sem AVATAR_QA_DIR, o ensaio usa o personagem substituto. Para o avatar sintético, a pasta deve conter esqueleto.glb, animacoes-do-jogo.glb, textura.webp e as peças pelo nome sem o sufixo de versão.

A rota de viagens compara os contadores da mesma margem, alterna trinta vezes e força perda e recuperação WebGL. O painel ?depurarIlhas=1, em localhost ou staging, exporta dados locais. Valores ausentes de GPU ficam nulos. Separar as esperas de repouso de quadros lentos. Não transferir informações de contas para o ensaio. Para reverter no staging, restaurar o pacote completo pelo deploy anterior do serviço do jogo. O formato do salvamento não mudou.

Ao perder o contexto WebGL, a aventura libera os recursos da geração anterior, inclusive as texturas de ossos, os mapas de água e os recursos internos do renderizador. A cena, o avatar e o estado da simulação permanecem na memória. O mesmo canvas recebe outro renderizador na restauração. O painel passa a medir essa nova instância. Na saída normal, cada adaptador continua responsável pelas suas peças.

Para testar a saída após a restauração, rode `ROTA=viagens VIS=1 MEMORIA=1 bun run test:aventura` sem filtrar as faixas. Execute com e sem a pasta do avatar. A bateria força a perda do contexto, confere a retomada de movimento e desmonta inclusive a última sessão. Uma operação WebGL inválida reprova a execução. Use esperas de locators para evitar que o próprio teste retenha elementos de perfis anteriores.

### Conferência por versão

- `ROTA=repetir LIST=construtor bun run test:aventura` compara 44 passos duas vezes em cada ilha. O erro máximo permitido é 0,1 mm por coordenada e a primeira divergência interrompe o ensaio. A referência de cenário usa os IDs, ordem de inserção, posição e tamanho em milímetros dos modelos em lote e os volumes estáticos da revisão 8b63300. Para alterações de arte deliberadas, exporte com EVIDENCIAS, compare a seção referencia e confira as âncoras antes de atualizar o hash.
- `ROTA=viagens VIS=1 MINUTOS=45 LIST=construtor bun run test:aventura` mede por 45 minutos. Compare a mesma margem e observe a memória JS após a coleta de lixo. Registre navegador, GPU e dispositivo separadamente.
- `node playground/relatorio-aventura.mjs` lista os 34 casos técnicos e os 32 critérios de aceite. A CI anexa ao resumo do job o resultado real de cada bateria. O checklist de hardware continua manual.
- A opção local `?depurarIlhas=1&registrarCena&seguirModelo=tree:0` inclui o manifesto de posições e monitora o primeiro modelo tree, mesmo quando a posição dele muda no buffer. O tempo de envio de shaders mede chamadas síncronas na CPU, separado da consulta de GPU.
- A sessão do parque usa `parque/visita.ts`, as telas usam `parque/paineis.ts` e a pose usa `parque/apresentar.ts`. O editor fica em `construcao/editor.ts`. O salvamento é confirmado em `construcao/confirmar.ts` e a operação local restaura o lote e o diário se o host recusar.
- `fisica/indice.ts` acelera consultas por setores de 16 m. Um apoio deslocado troca de setor. A substituição de um lote retira apenas seus próprios registros. A consulta final ainda usa as dimensões e o estado de ativação de cada colisor.
- O arquivo do personagem substituto é baixado apenas quando o avatar da conta ainda não está disponível ao terminar a preparação dos modelos. A animação de partida continua completa quando o catálogo não responde.
- `ROTA=recuperar LIST=faisca bun run test:aventura` interrompe uma transferência, confirma a tela de erro, tenta novamente e registra um passeio sem duplicar a tela.
- `ROTA=reversao DIST_ANTERIOR=/caminho/do/cliente/anterior bun run test:aventura` alterna duas compilações locais no mesmo perfil sintético e confere os lotes e os selos. O utilitário não chama serviços de publicação.

### Distritos e deslocamentos

Os índices do mapa pertencem às missões. Manter a ordem de `ilhas/geografia.ts`. A posição de chegada usa coordenadas locais da ilha e só recebe o deslocamento do mundo ao consultar `ilhas/distritos.ts`. Uma vista sem distrito ou duas âncoras com o mesmo nome na mesma ilha invalidam a montagem. O mapa, os habitats e os atalhos da jornada usam o mesmo catálogo.

1. Validar o botão antes de sair do passeio. Preservar os argumentos das ações de extensão do editor e dos projetos.
2. Consultar o índice de navegação com os colisores atuais. Validar a ilha em cada tentativa. Para a foto, limitar a busca à vizinhança do animal.
3. Só depois mover, mudar o enquadramento e gravar. A visita solicitada não usa o ponto de emergência de outra região. A rotina de recuperação automática pode recorrer à posição segura anterior.

### Decisão 24 — encerramento da migração

A entrada React e o Worker de decodificação são as raízes do grafo de módulos. O teste de arquitetura verifica módulos desconectados, ciclos e importações da ferramenta de build, de testes, do Estúdio ou do acervo bruto. Alterações no acervo exigem reiniciar o servidor do playground.

O desenvolvimento ainda carregava o cenário inteiro em um único arquivo e mantinha um personagem de nove quadros. A publicação precisava substituir esse carregador e excluir o personagem. Agora ambos usam `scripts/arte-da-aventura.ts`. O contrato em `recursos/manifesto.ts` valida setores, dependências e IDs antes de iniciar as transferências. O teste de migração compara os modelos descompactáveis com a fonte e verifica o esqueleto e os clipes da reserva. A vida útil dos dois avatares é controlada em `recursos/vida-avatar.ts`, inclusive quando chegam texturas após o cancelamento.

Continuam disponíveis o mundo clássico do menu, a animação completa sem catálogo e a decodificação na página quando o navegador bloqueia o Worker. Cada caso atende a uma função permanente. Não há seletor de migração. Para comparar versões, use `ROTA=repetir` com pastas de evidências separadas, verifique posição, velocidade e contatos nos 44 passos de cada repetição e execute `ROTA=reversao` com os dois pacotes completos. Em caso de regressão, restaure o deploy anterior inteiro no serviço de staging. Nunca misture entradas, arquivos e manifesto de versões diferentes em uma publicação. O teste em aparelhos continua registrado separadamente.

### Componentes para futura avaliação pelo Estúdio

| Módulo | Finalidade | Limite de reutilização |
| --- | --- | --- |
| `simulacao.ts` | Relógio de passo fixo | O cliente fornece o tempo e define quando pausar. |
| `fisica/indice.ts` | Consulta espacial de volumes | Quem move ou retira um objeto atualiza o índice. |
| `apresentacao/setores.ts` | Agrupamento por limites espaciais | O renderizador decide a visibilidade de cada grupo. |
| `diagnostico/medidas.ts` | Amostragem e distribuição de custos | O cliente define métricas, unidades e origem dos tempos. |

Manter narrativa, destinos, regras de faixa e salvamento dentro da aventura. Não há importação entre os dois clientes.

### Geometria, fauna e entradas

- As passagens de montagem em `ilhas/faisca.ts` e `ilhas/bosque.ts` seguem a ordem histórica de consumo das sementes. Um distrito pode ter mais de uma passagem. Os pontos de visita ficam em `ilhas/geografia.ts`. As coordenadas do Bosque são locais até a conversão para o mundo.
- Um animal usa os limites da sua espécie. `fisica/fauna.ts` varre o segmento entre posições, preserva o piso do habitat e tenta deslizar pela face livre do obstáculo. Inserir, remover ou mover um volume invalida a consulta das células atingidas. A decisão de animar cada bicho permanece com o roteiro.
- Os encaixes do parque são locais à raiz. Rotação e translação do conjunto devem transformar o avatar, a câmera e os obstáculos juntos. O quadril sentado se apoia na altura do móvel. O pivô da malha e a sola têm funções distintas.
- Registre as extensões de comando em `interface/catalogo.ts`. Para alterar uma opção sem fechar o diálogo, inclua a ação na lista de opções que o mantêm aberto e teste o foco. Os argumentos após o primeiro separador pertencem à extensão.

### Perfil e reserva animada

A montagem solicita a reserva somente se o avatar ainda não ficou pronto. O pacote de reserva comprimido inclui o personagem de referência do Sistema Zero com cores nos vértices, oito peças, um esqueleto e os 20 movimentos de `apresentacao/clipes.json`. O adaptador do perfil e a reserva compartilham a mistura de animações, o alinhamento dos pés e o apoio do quadril. Se o perfil chegar depois, ele assume a vez e a reserva libera seus recursos.

Para regenerar a reserva, execute `node scripts/gerar-reserva.mjs <pasta>` com as oito peças GLB do avatar de referência e o arquivo `animacoes-do-jogo.glb` do catálogo na mesma pasta. O script usa Sharp apenas durante a preparação da arte. Rode `bun test tests/avatar-reserva.test.ts` e confira as poses antes de atualizar o pacote.

### Reprodução no cliente compilado

- Execute `bun run build` e instale o Chromium do Playwright. Em `ROTA=destinos bun run test:aventura`, mantenha a lista de faixas completa para percorrer 217 chegadas. O teste compara cada desembarque com o arquivo de referência, verifica o foco usando Enter, mede os alvos de toque e simula o controle analógico em duas orientações. A rotação cobre os dois lotes, as duas margens da ponte, o castelo e setores do Bosque. Alterar os destinos requer revisar a referência.
- Use `VIS=1 ANIMAR=1 ROTA=poses LIST=construtor PICS=<pasta> bun run test:aventura` com e sem `AVATAR_QA_DIR`. As respostas 404 do catálogo são deliberadas na segunda execução. O modo de diagnóstico com `?depurarIlhas=1&poses` registra frente, perfil e costas do mesmo instante. A ação de captura faz desenhos adicionais. Exclua esses quadros das medições de desempenho.
- A verificação com dados de ensaio prepara a ponte aberta para alcançar o Bosque. Os resultados de navegador não atestam fluidez de GPU física, conforto ou compreensão por uma criança.

### Remada

Em `fisica/remar.ts`, o passo manual e a volta guiada retornam a próxima pose sem consumir o estado recebido. A simulação aplica essa pose uma vez por passo. `fisica/casco.ts` verifica o trecho navegável e amostra a altura nos quatro extremos. `canoa.ts` aplica a pose visual, a remada e a câmera. O módulo `apresentacao/remada.ts` orienta a pá e posiciona os braços nos encaixes da haste usando os comprimentos reais do esqueleto. A correção é visual e é retirada antes de cada atualização da animação. O modo de movimento reduzido mantém a pegada em repouso. Se a arte do remo mudar, rever o eixo, o centro, a folga no casco e os alcances em `tests/remada.test.ts`. O ensaio `ROTA=canoa` mede a mudança da posição do avatar no modo manual e na retomada do passeio guiado nos três pontos de embarque.

### Conferência antes da homologação em aparelhos

- A unidade de altura do personagem na aventura é o metro. Use `ALTURA_AVATAR` para os dois modelos e para a cápsula. A distância do pé ao centro inclui a semiesfera. `RECUO_OBSTACULO` é quanto a base do obstáculo entra no solo. Compense o recuo nos objetos que começam acima da cabeça. O construtor usa o diâmetro com a folga de contato ao conferir passagem entre móveis. Verifique os vãos e os quatro giros em `tests/medidas-das-ilhas.test.js`.
- A câmera pode girar até o limite de atualização do descarte de instâncias. A margem de segurança depende da distância ao objeto e do arco desse giro. Mudança de projeção exige atualização imediata. `tests/visibilidade-camera.test.js` cobre a borda distante, a inclinação lateral e a orientação da tela.
- `ROTA=nado bun run test:aventura` confere a passagem para água profunda e a volta a pé em cada margem, no modo inicial e após alternar a redução de movimento. Em `ROTA=controles`, cada combinação precisa produzir deslocamento próprio. A última entrada válida de uma combinação anterior não serve de prova.
- `ROTA=recuperar` cancela uma sessão durante duas leituras em paralelo e simula um arquivo ausente na tentativa seguinte. Confira a retomada e a gravação de um único passeio. A mensagem de erro de integridade é esperada na simulação da resposta 404.
- Para medir retenção, use `ROTA=viagens MEMORIA=1 VIS=1 MINUTOS=45 LIST=explorador bun run test:aventura`. A cada cinco viagens, o navegador força coleta e registra memória, nós, documentos e ouvintes. Compare a mesma ilha nas viagens 5/15/25 ou 10/20/30. Exclua esse ensaio da avaliação de FPS.
- Preserve o pacote anterior até concluir a comparação em aparelhos e o teste de progresso entre dispositivos. Use o perfil de homologação autorizado. Registre compilação, faixa, aparelho, navegador, roteiro, resultado e evidências sem dados pessoais.

### Verificação dos módulos e atualização dos controles

- Execute `bun run typecheck` no pacote. A Aventura inteira usa `strict` e `noUncheckedIndexedAccess`. O contrato do perfil vem de `sessao.ts`. O verificador impede que arquivos saiam do programa ou voltem a usar as exceções da migração.
- `sessao/execucao.ts` conecta os sistemas da sessão. `sessao/progresso.ts` restaura uma cópia dos dados e deduplica apenas gravações aceitas. A fila compartilhada mantém a ordem das revisões e trata conflitos. O escritor não persiste quando o perfil pausa, cancela ou tem acesso de leitura.
- Ações passam por `acaoLocal`, `encaminhar` e `criarDespacho`. O receptor só permite que o próximo seja chamado quando retorna `continuar`. Uma recusa também consome o comando. Preserve o identificador completo do botão, inclusive o argumento. O teste de controles pressiona Enter e verifica foco, identidade do elemento e área de toque após a mudança de qualidade.
- Durante o movimento, partículas, sombras e resolução usam tempos distintos de queda e de recuperação. A escolha de perfil continua definindo o teto. Os controles gráficos não alteram o relógio da física, a sequência das sementes, os destinos ou os objetivos das sete faixas.


### Verificação da sessão

#### Montagem e encerramento

`ilhas.ts` abre um escopo por perfil. Cada aquisição registra sua liberação em `recursos/escopo.ts`. Falha de montagem e saída cancelam o sinal local antes de percorrer a pilha na ordem inversa. Uma segunda saída é inofensiva. A inicialização do Rapier é compartilhada entre sessões. Cada sessão cria e libera seu próprio mundo.

| Recursos | Responsável e momento da liberação |
| --- | --- |
| Nós da tela, ouvintes, áudio, avatar e transferências | O sinal local desliga os adaptadores. `recursos/acervo.ts` encerra o Worker e rejeita a operação interrompida. O avatar que chega tarde é liberado sem substituir o atual. |
| Animação, captura e temporizador da interface | `sessao/montar.ts` cancela o último RAF e remove a captura. `sessao/execucao.ts` limpa o temporizador e fecha o diálogo. |
| Mundo WASM e sombra | `sessao/escala-e-cena.ts` registra ambos durante a criação. O mundo só admite sincronização das consultas com zero corpos rígidos. |
| Água, malhas, materiais, texturas e renderizador | `sessao/trilha.ts` registra a liberação dos mapas dos uniformes. `recursosDaCena.ts` deduplica os recursos da cena, dos quadros e das fontes dos Lumis. O renderizador ativo é liberado por último. |

`sessao/canvas.ts` acompanha a geração WebGL desde a criação da cena. Ao perder o contexto, a montagem espera a restauração antes de avançar. Os dados de CPU continuam disponíveis. O cancelamento libera também a espera. Para exercitar essa passagem no Chromium, compile o cliente e rode `ROTA=contexto LIST=construtor VIS=1 bun run test:aventura`.

Use `node scripts/medir-sessao.mjs` ao revisar os contratos. O relatório conta pares de arquivo e módulo externo à sessão, membros diretos e os campos públicos do primeiro nível de objetos. Tipos da plataforma também entram nessa última soma. Revise contratos acima de 12 membros e considere todos os participantes da operação ao comparar uma extração.

#### Passo e apresentação

`sessao/quadro.ts` agenda a leitura, o avanço, os efeitos e a apresentação. `sessao/exibicao.ts` separa a proximidade de projetos das decisões de redesenho, resolução e câmera. A proximidade continua ativa com o desenho desligado.

O navegador lê os dispositivos, acumula o intervalo e chama `sessao/passo.ts` a 60 Hz. Cada passo consome as entradas, atualiza os cuidados, trata a canoa, prepara os pisos, integra o personagem e resolve projetos, missão e viagem. As regras de conclusão ficam em `regras/atividades.ts`. Somente depois disso `apresentacao/quadro.ts` decide se o desenho pode dormir. A opção local de diagnóstico `semCena` permite testar esse limite.

Em `sessao/quadro.ts`, um toque do controle fica na fila até o primeiro passo disponível. Os eixos valem para todos os passos do quadro. No mesmo toque, a ação ou a saída da atração precede o pulo. Mudar de modo, pausar ou encerrar a sessão invalida as intenções antigas. Uma interação sem alvo preserva o tempo. O diagnóstico separa pausas, passos perdidos por sobrecarga e segundos cortados.

Depois da viagem, `regras/entorno.ts` avalia a posição física, os pontos de interesse e os pousos. A sessão aplica os efeitos antes de decidir se vai desenhar. A chegada por mapa e a restauração do perfil usam a mesma reavaliação após acertar a posição. O salvamento periódico conserva os filtros de `sessao/retomada.ts`. Os rótulos mudam quando muda a interação disponível ou há atualização explícita.

Na referência `90fa739`, uma ação sem alvo durante um segundo deixava 58, 59 e 59 passos a 30, 60 e 120 Hz, respectivamente. Sem desenho, a consulta de proximidade e a tentativa periódica de guardar a posição não aconteciam. Os testes de regressão exigem 600 passos em dez segundos ativos a 30, 60, 120 e 144 Hz e com intervalos irregulares. O teste da ponte compara a fase e o salvamento com desenho contínuo, intermitente, em repouso e sem cena.

A composição do terreno usa os patamares de `ilhas/relevo.ts`. A instalação das malhas e dos volumes usa `ilhas/objetos.ts`. Preserve a ordem das chamadas e das sementes. O editor tem prioridade na cadeia de comandos e os gestos de câmera e de edição entram por `interface/ponteiros.ts`.

```sh
bun run build
bun test tests/sessao-ilhas.test.ts tests/arquitetura-aventura.test.ts tests/quadro-da-aventura.test.ts
ROTA=progresso LIST=construtor bun run test:aventura
ROTA=progresso LIST=construtor SEM_CENA=1 bun run test:aventura
ROTA=travessia LIST=faisca bun run test:aventura
DIST="$BASE" ROTA=repetir LIST=construtor EVIDENCIAS=.cache/referencia bun run test:aventura
ROTA=repetir LIST=construtor EVIDENCIAS=.cache/candidato bun run test:aventura
node playground/comparar-aventura.mjs .cache/referencia .cache/candidato
DIST_ANTERIOR="$BASE" ROTA=reversao LIST=faisca bun run test:aventura
```

Defina `BASE` com o diretório completo do cliente anterior. O teste de entrada inspeciona as dependências estáticas do pacote publicado. O relatório de diagnóstico só é carregado sob demanda. Compare trajetórias no mesmo navegador. Guarde separadamente os tempos de CPU e de GPU, o tempo descartado pelo relógio e os passos perdidos. Um teste em GPU por software cobre comportamento e recuperação de contexto. Para medir o desempenho do aparelho, use hardware real com os modelos do catálogo.

### Responsabilidades e contratos da Aventura

A entrada em `ilhas.ts` cria a sessão. Cada chamada a `sessao/execucao.ts` instancia o estado do jogador e da cena e conecta os serviços. Os adaptadores recebem os tipos específicos de que precisam. Nenhuma sessão reaproveita controles, câmera, mundo Rapier ou relógio de outra. Mudanças de perfil devem cancelar a montagem anterior antes de instalar ouvintes. Os receptores de `sessao/acao-*.ts` mantêm a ordem do despacho. Mantenha a recusa de uma ação como resposta terminal.

`sessao/quadro.ts` lê o tempo e agenda a simulação e a apresentação. `sessao/passo.ts` não lê o DOM ou o relógio do navegador. A pose visual, a câmera, a iluminação, as ilhas e a submissão do quadro têm adaptadores distintos. Um ajuste de qualidade atua só sobre a apresentação. O passo compartilhado fica em `engine/tempo.ts`. A escala e o movimento macro permanecem em `mundo/medidas.ts`. Ao alterar valores em `aventura/parametros.ts`, atualize a revisão e confira a trajetória. Essa revisão identifica a configuração de ensaio e independe da versão do salvamento.

### Montagem por região

A montagem cede a execução ao navegador entre etapas se já consumiu pelo menos 8 ms. Uma etapa indivisível pode levar mais tempo. A troca de perfil interrompe a próxima etapa e o sinal de cancelamento é conferido também após a espera. A ordem de criação dos volumes faz parte da referência espacial.

Para conferir as dependências reais dos lotes, use o replay do **mesmo build**. O inventário verifica a integridade dos arquivos e conta as instâncias de cada setor na Faísca e no Bosque, nessa ordem.

```sh
node playground/auditar-regioes.mjs dist/cliente .cache/candidato/construtor-0-0.json
```

Há elementos do Bosque na Faísca e vice-versa. O descarte integral de um pacote por distância removeria modelos usados pela outra região. Personagens e objetos fora dos lotes também podem compartilhar recursos. Por isso o jogo antecipa a leitura da margem inicial, preserva ambas as ilhas e só libera a interação com os pisos, a ponte e os volumes instalados. Reavaliar o descarte após separar os recursos compartilhados e comparar memória e tempo de retorno.

### Comparação de desempenho no Chromium

Use diretórios distintos para as versões e para as evidências. O comando abaixo alterna a ordem de cinco pares, com 15 s de aquecimento e 90 s de movimento por execução. A montagem inicial e a reabertura com progresso sintético medem do início da sessão à retirada da tela de carga. A página e o módulo de entrada já foram carregados. A interceptação local não mede o cache HTTP da plataforma.

```sh
W=1120 H=790 LIST=explorador ILHA=0 node playground/comparar-desempenho.mjs "$BASE" dist/cliente .cache/comparacao
VIS=1 ANIMAR=1 FIXA=1 ROTA=medir LIST=explorador ILHA=1 EVIDENCIAS=.cache/fixa bun run test:aventura
```

Use `ILHA=1` para medir movimento no Bosque, `REDUZIR=1` para movimento reduzido e `FIXA=1` para impedir a adaptação de qualidade apenas no diagnóstico local. Para comparar com a qualidade fixa, os dois clientes precisam oferecer essa opção. Use `GPU_NATIVA=1` em máquinas com aceleração e confira o renderizador registrado. O modo padrão aceita SwiftShader. Registre à parte dispositivo, SO, alimentação, taxa de atualização e aquecimento. O teste usa o avatar reserva quando não recebe os recursos de QA.

Cada `medida.json` registra intervalos entre callbacks de animação, custos dos quadros do jogo, métricas do DOM, tarefas longas, recursos e passos descartados. O indicador `custosLimitados` informa quando a janela dos custos internos atingiu 1.800 amostras. Os intervalos do navegador cobrem toda a medição e não garantem apresentação física na tela. GPU sem consulta válida fica sem amostras. A coleta de lixo forçada pertence ao ensaio separado de viagens.

Em `comparacao.json`, a variação é a mediana das diferenças relativas de cada par. Investigue quando superar tanto 5% quanto o desvio absoluto mediano relativo da base. Confira também o pior valor e os limites em milissegundos. A ausência de regressão relativa não comprova que o aparelho alcançou a meta. Reduza `PARES`, `AQUECER` e `MEDIR` apenas para conferir a instrumentação.

## Registro de aceite

O parque separa primitivas, montagem dos volumes, câmera e fábricas por atração. As duas atrações sobre trilhos compartilham a fábrica. Em `oficinas/`, `abrir.ts` valida o projeto antes de trocar a cena, `acoes.ts` encaminha comandos, `quadro.ts` simula a atividade e `proximidade.ts` produz pistas. O editor de lote usa `construcao/comandos.ts` e `alteracao.ts` para validar a proposta antes de gravar o histórico.

Em localhost ou nos hosts de staging autorizados em `diagnostico/ativacao.ts`, use `?depurarIlhas=1` e o botão **Formas**. A linha laranja mede uma consulta vertical independente da decisão de apoio. O segmento verde marca o apoio registrado, o vermelho mostra a normal, o branco projeta 250 ms de velocidade e a cruz rosa identifica um sensor. As amostras azuis comparam o leito com o nível de nado. Massa e forças externas em unidades SI ficam nos testes da bancada Rapier. Os registros de diagnóstico não devem conter identificação ou dados de contas.

`node playground/relatorio-aventura.mjs` produz 66 linhas. Para anexar decisões, forneça uma lista JSON em `ACEITE`. Use os IDs F01 a F20, R01 a R14 e C01 a C32, estes últimos na ordem dos critérios do catálogo. Exemplo de entrada para uma verificação em aberto:

```json
[{"id":"R13","resultado":"pendente","teste":"Sessão de 45 minutos","dispositivo":"Chromium local","versao":"local","evidencia":"viagens.log","justificativa":"Falta medir a sessão inteira no aparelho de referência"}]
```

Aceitam-se `aprovado`, `falhou`, `pendente` e `inaplicável`. Justifique todas as decisões exceto aprovações. A CI exige que a versão informada coincida com `GITHUB_SHA`. Ausência de registro deixa o item pendente. O resumo de baterias é independente da tabela individual.

```sh
ROTA=progresso LIST=construtor SEM_CENA=1 bun run test:aventura
ROTA=reversao DIST_ANTERIOR="$BASE" LIST=faisca bun run test:aventura
ACEITE=.cache/aceite.json node playground/relatorio-aventura.mjs > .cache/relatorio.md
```

## HUD de exploração, cuidados e missões · etapas 01 a 03

O retrato abre **Minha aventura**. Mapa e Diário também continuam acessíveis pela bússola e pelos contadores. Missões reúne os roteiros existentes, Construir entra no editor e Apoios guarda a preferência de controle no aparelho. A pausa mantém as ações de saída. O cartão de acompanhamento abaixo dos cuidados leva à missão ativa.

| Referência | O que verificar |
| --- | --- |
| Praça vista da Morada | Retrato do personagem, três cuidados, localização, luz, baús, pista e ação da Capi |
| Pomar e Pátio do Sol | Ações locais, chegada pelo mapa e espaço para o toque |
| Água e editor | Comando de saída visível e cuidados indisponíveis durante a atividade |
| Pausa | Volta à ilha, saída e foco de teclado |
| Bosque e retomada | Mesma posição após abrir o progresso salvo, sem migração |

O jogo usa os tokens Kids gerados por `bun scripts/regua-patio.ts`. O retrato reutiliza o renderizador da ilha, apenas na montagem e na troca do visual. Os medidores consultam as necessidades da sessão e atualizam o DOM quando muda o valor exibido. O alerta usa o valor real até 20 inclusive. A preferência de toque é local ao navegador e a de ritmo segue no progresso do jogo.

Em `packages/arquipelago`, use Chromium em `CHROME_PATH` e, para a aparência personalizada, os arquivos autorizados em `AVATAR_QA_DIR`. Cada ensaio monta perfis sintéticos. O modo visual preserva o desenho WebGL.

```sh
bun run build
bun test tests/hud-aventura.test.ts
ROTA=hud bun run test:aventura
MOBILE=1 ROTA=hud LIST=construtor bun run test:aventura
VIS=1 ROTA=hud LIST=construtor bun run test:aventura
VIS=1 ROTA=hud-cenas LIST=faisca bun run test:aventura
```

Para comparar versões, rode a última linha com `DIST` apontando para cada pacote compilado e um diretório `PICS` diferente, terminado por barra. O modo sem desenho valida comandos e geometria de tela. Ele não mede desempenho gráfico.

## Missões, Mapa e Diário · etapas 04 a 06

O catálogo de `missoes/catalogo.ts` consulta os registros da aventura, do Livro, dos sinais e do Pátio. Reconstrói o próximo passo ao abrir a partida e compartilha a mesma condição de conclusão entre cartão, Mapa, Missões e Diário. Abrir uma área ou receber uma dica não concede crédito. A escolha do objetivo e os filtros duram só na sessão. Uma coleta de baú não altera a missão. A bússola dos baús pode interromper a seta até a criança retomar a orientação.

**Mostrar caminho** indica um trecho da estrada enquanto o personagem continua sob controle do jogador. **Ir até lá** usa a viagem do mapa. As oficinas têm uma entrada própria e a viagem leva à região. A projeção consulta a navegação local quando o jogador se desloca e não escreve na câmera. A miniatura da Capi usa o renderizador da sessão, guarda até doze ângulos sob demanda e aceita arraste, setas, Home e End. O texto das pistas também pode ser ouvido quando há suporte do navegador.

Após compilar o cliente, verifique as regras e o percurso nos sete perfis. Para conferir o layout, rode também os cenários de HUD da seção anterior.

```sh
bun test tests/missoes-ilhas.test.ts
ROTA=missoes bun run test:aventura
VIS=1 MOBILE=1 ROTA=missoes LIST=faisca bun run test:aventura
VIS=1 ROTA=missoes LIST=construtor bun run test:aventura
```

O roteiro aceita o pedido, procura um baú, muda para o Pátio e retoma a história, resolve a trilha da faixa, verifica a confirmação no Farol e repete a missão com a ponte aberta. A verificação de voz compara o texto entregue ao sintetizador em português com a legenda. A qualidade das vozes depende do aparelho.

## Correio do Vento e Sinais do Cais · etapas 07 a 09

As entradas ficam no Moinho e no Porto da Faísca. Passe pela bancada ou use o botão da estação nas ações locais. As placas 3D podem ser tocadas de perto e têm os mesmos comandos no painel. Os testes animam o envelope e o barco no cenário. Em movimento reduzido, cada objeto aparece na posição final. A embarcação de demonstração usa a marina fora da área navegável da canoa.

`arquipelago-contracts/src/correspondencia.ts` valida os resultados, o rascunho e a versão da regra. O serviço e o cliente usam o mesmo contrato. A primeira tentativa e a entrega ficam no Diário. O rascunho da faixa ativa retoma na mesma condição de teste. Mudar de faixa começa um novo exercício e preserva a conquista anterior. Em visitas de leitura, a experiência vale só na sessão.

```sh
bun run build
ROTA=correspondencia bun run test:aventura
VIS=1 ANIMAR=1 LIST=construtor ROTA=correspondencia bun run test:aventura
MOBILE=1 VIS=1 W=390 H=844 LIST=faisca ROTA=correspondencia bun run test:aventura
```

Para reverter a interface, preserve a revisão que adiciona o leitor do registro versionado antes da ativação das estações. Compile essa revisão, aponte `DIST_ANTERIOR` para o pacote compatível e rode `ROTA=correspondencia`. O ensaio grava as duas entregas, abre o leitor da revisão anterior, visita o Pomar e confirma que os registros permanecem. Uma versão publicada antes do leitor rejeita o campo novo no contrato estrito.

### Medição e layout no Porto

As placas da margem compartilham geometria e material instanciados. Os alvos de interação e os colisores permanecem nos postes. O mar usa setores com os mesmos vértices, profundidades e triângulos da malha original. A visibilidade usa limites que incluem o deslocamento das ondas. O shader avalia a espuma nos fragmentos em que os efeitos de costa, esteira, queda ou ondulação podem aparecer.

Para comparar dois pacotes compilados, alterne a ordem dos ensaios e registre o tempo de quadro, a resolução efetiva e os triângulos enviados. Este comando repete o roteiro do Porto com a mesma faixa, câmera de chegada e comandos.

```sh
ROTA=medir LIST=construtor VIS=1 ANIMAR=1 W=780 H=560 DISTRITO=5 AQUECER=2 MEDIR=9 DIST=<cliente> EVIDENCIAS=<pasta> bun run test:aventura
ROTA=porto LIST=faisca,realizador MOBILE=1 VIS=1 PICS=<pasta>/ bun run test:aventura
```

O teste de layout percorre seis combinações de tela e tamanho de toque. Verifica texto e ícones dentro dos botões e a margem entre o grupo de placas e o botão de teste.
