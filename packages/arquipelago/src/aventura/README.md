# Primeira aventura do Arquipélago

O host Kids informa a faixa efetiva do perfil ao montar o cliente. O jogo usa o mundo anterior quando a página não fornece essa informação. Quem já jogava também pode entrar nesse mundo pelo menu da aventura.

- `index.tsx` integra a tela ao contexto do jogo. Usa as mesmas permissões, revisão de salvamento, recuperação de conflitos, pausa e limite de tempo. O campo opcional `aventura` mantém os lotes da aventura independentes da Morada anterior. O diário grava os animais descobertos. As capturas de tela ficam na sessão.
- `motor.ts` seleciona a escala macro e reutiliza os módulos de movimento, geografia, pontes, grade e construção. `ilhas.js` mantém a cena, os controles e o editor no escopo de cada montagem. O AbortSignal encerra os ouvintes, a animação e os recursos gráficos.
- `faixas.ts` define a proposta de cada faixa. Uma mudança de faixa durante a trilha reinicia as placas sem apagar os lotes ou os baús. A ponte já liberada continua aberta.
- `avatar.ts` usa as peças do avatar da conta. Se a conexão com o catálogo falhar, continua disponível o personagem de partida.
- `modelos.json` contém os modelos otimizados da versão 3D aprovada, derivados dos pacotes de informach/artes-3d e dos personagens da plataforma. Cada chave identifica uma malha compactada em gzip, codificada em base64, com dimensões, posições, índices, normais e cores. O build publica esse arquivo com hash. Não há acesso ao GitHub durante o jogo. Os ícones em `icones.json` vêm do Lucide, com a licença nesta pasta.

## Conferência

Execute os testes do pacote e de arquipelago-contracts e compile o cliente. Em /arquipelago, confira a faixa indicada na barra, abra o livro e teste um erro antes de concluir a rota. Acenda o Farol, atravesse, abra Construir, altere o telhado da cabana e salve. Reabra o mesmo perfil e verifique a cabana, a Morada da Ilha Faísca e o diário. A interface deve continuar permitindo voltar à plataforma e respeitando o limite de tempo.

## Conferência do carregamento

Na primeira visita de um perfil Kids com faixa, confira no painel de rede se a aventura carregou o JSON dos modelos e apenas as peças do avatar usado. A entrada não deve antecipar os oito modelos GLB da cena clássica. Abra o mundo anterior pelo menu e confira se os modelos passam a carregar e se o personagem continua animado. Repita com um perfil sem faixa, que começa no mundo clássico.

## Parque e Castelo do Sol

A Ilha Faísca oferece as mesmas nove atrações às sete faixas desde o início. O mapa leva à praça do parque. Para embarcar, aproxime-se da seta no chão ou escolha uma estação em Brinquedos e use Brincar. No carrossel, escolha a sela. A tecla E ativa a ação principal e sai do brinquedo. Menos movimento mantém a câmera fixa durante os passeios e abre o mirante sem a animação de subida.

No castelo, a porta central dá acesso ao salão. Entre pelas aberturas laterais ou use Salas para visitar o trono, a biblioteca e a escada. Na passarela, use os controles de caminhada ou toque no piso. A estante usa uma sequência por faixa, com dica opcional e tentativa sem perda dos símbolos corretos.

- A ordem de `atracoes` em `passeios.ts` identifica os selos já salvos. Preserve os índices. As chaves opcionais `brinquedos` e `castelo` ficam dentro de `aventura`. Castelo 1 indica a passagem aberta e 2 indica o tesouro encontrado.
- `brinquedos.js` agrupa as partes rígidas por pivô, separa as cestas do modelo de balões e calcula o ponto do passageiro na mesma curva do veículo. As posições salvas permanecem em terra firme.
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
