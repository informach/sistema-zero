# Arquipélago Vagalume

Jogo 3D independente das comunidades Kids e adulta. A integração com a plataforma usa os contratos de `@sistemazero/arquipelago-contracts`; acesso, salvamento e tempo são atendidos por `@sistemazero/arquipelago-api`.

No Kids com faixa definida, a aventura carrega os módulos das ilhas em paralelo com o salvamento, depois da confirmação de acesso. O mundo anterior e o catálogo de móveis da Morada entram ao escolher **Mundo anterior**. Para adultos e perfis sem faixa, o mundo clássico abre diretamente. Para conferir a separação com o build local, execute `bun run build` e `ROTA=livre bun run test:aventura`. Esse ensaio usa perfis simulados e confere os módulos requisitados com os mapas de código do build.

A casa, o quarto e a construção usam a biblioteca Morada e uma única casa da plataforma, com revisão e recuperação de conflitos. Casa/Construir e os portais abrem a cena nativa em escala 1; as ilhas mantêm sua física atual durante a transição. Pinta/Molda, projetos, coleções, horta e progresso continuam no jogo. Detalhes e limites de projeção da autoria estão em [CLAUDE.md](./CLAUDE.md).

No Kids, o responsável define o limite diário de tempo livre. Os segundos ativos são guardados por perfil e enviados em eventos idempotentes. Uma falha de envio pausa o jogo para permitir a recuperação. Na comunidade adulta não há limite diário. O dia usa o relógio do aparelho; essa confiança deve ser avaliada na validação de produção.

Para executar: `bun run dev`. Para verificar: `bun test`, `bun run typecheck` e `bun run test:tempo-browser` (Chrome instalado). O teste `tests/tempo-api.integration.test.ts` também requer `ARQUIPELAGO_TEMPO_TEST_DATABASE_URL` para um Postgres local descartável com nome começando por `arquipelago_test` e migrações já aplicadas; ele é pulado sem essa variável.

A arquitetura e os comandos completos estão em [CLAUDE.md](./CLAUDE.md); os padrões do jogo estão em [PADROES.md](./PADROES.md).

O primeiro blockout da nova geografia fica em `/macro` no mesmo servidor: sete territórios, avatar nativo, setores de 80 m e ponte Faísca–Bosque reconstruível. No PowerShell, execute `$env:AVATAR_QA_DIR='C:/caminho/do/avatar-exportado'; bun run dev` e abra `http://127.0.0.1:4520/macro` (ou a porta definida em `PORTA`). A pasta deve conter os arquivos do catálogo aprovado, inclusive `base/animacoes-do-jogo.<digest>.glb`; sem o pack o servidor entrega uma cena sem avatar. O painel de medidas permite ir aos seis distritos e às cabeceiras. WASD, Shift, Espaço e os controles de toque usam o controlador real.

O marco técnico inicial, recuperável no checkpoint `4f73b5370`, usava a chave local `arquipelago:macro:ensaio`, terrenos e água provisórios, sem decoração dos packs nem progresso de campanha. A identidade visual das interfaces adulta e Kids será preservada; fluxos e componentes poderão ser adaptados ao novo jogo. Direção e limites desse marco estão em [geografia macro](../../docs/plans/2026-11-15-arquipelago-macro-design.md).

O marco seguinte da Faísca usa a mesma rota `/macro`, com seis distritos, caminhos, mapa local e região piloto. Prepare os modelos privados com `bun scripts/exportar-arte-faisca.ts 7816a7aca0ba6f7d93a90fe4c15f40638b01525f`: a exportação lê o Git da arte e grava a seleção em `output/faisca-arte`, fora do versionamento. O manifesto fixa origem/dimensões/digest. Reinicie o playground após atualizar o manifesto. `ARQUIPELAGO_ARTE_REPO` pode apontar para outra cópia do repositório privado.

O perfil padrão do ensaio agora é Exploração (1,5/3,4 m/s). `?ritmo=referencia` permite comparar a velocidade anterior; `?ritmo=agil`, um perfil mais rápido em estudo. A escala do personagem continua 1. O painel mede percursos reais; o mapa permite voltar a marcos descobertos. O ensaio deste layout usa `arquipelago:faisca:ensaio`, sem migração da chave anterior ou de contas. O lote da Morada está reservado e a coelha é um estudo da Íris, sem acessórios definitivos. A conversa usa o estilo existente dos moradores.

Verificação local com o servidor e os arquivos preparados: `node playground/verificar-faisca-browser.mjs` (ritmo), `node playground/verificar-faisca-mundo-browser.mjs` (modelos, conversa, ponte e descarga) e `node playground/verificar-faisca-toque-browser.mjs` (toque e falha de arte). Defina `ARQUIPELAGO_QA_URL` para a porta em uso; o padrão desses verificadores é `http://127.0.0.1:4530`. Eles usam Chrome instalado e controles reais. Toque emulado não certifica aparelhos físicos.

A primeira passada do M3 compõe praça, início da Costa, Campos/ponte, Pátio e Farol. O chão é pintado no material do terreno, sem faixas 3D sobrepostas; três patamares locais e as bases usam a mesma malha física. Quadro, descanso, balcão e lacre são referências de implantação. A Íris e os equipamentos ainda têm entregas próprias, descritas no [complemento de qualidade](../../docs/plans/2026-11-15-faisca-patins-mochila-qualidade.md).

Fotografia de revisão: `/macro?vista=farol`, com oito vistas nomeadas em `playground/faisca-vistas.tsx`; `&noite=1` repete à noite. Essas câmeras ocultam ferramentas e não gravam sua posição no ensaio. `node playground/verificar-faisca-gate2-browser.mjs depois` captura os enquadramentos. O registro `antes` foi produzido antes da composição, com as mesmas câmeras. `node playground/verificar-faisca-m3-movimento.mjs` grava os três perfis, a ponte, o retorno da encosta e uma conversa; requer FFmpeg no PATH para os MP4. Também aceita `ritmos`, `ponte`, `cobre` ou `iris` como argumento para repetir só um caso. Os vídeos não aprovam automaticamente IK ou direção de arte.

Curadoria 01: `/macro?curadoria=a` e `/macro?curadoria=b` abrem uma bancada de 26,5 m no campo, com a mesma seleção Adventure Land e comparação entre chão provisório e módulos reais do Reino. Não mudam as âncoras da praça/horta nem salvam a posição nessa chave. O manifesto reúne 31 GLBs; o padrão continua carregando só os 23 originais. Os oito adicionais são exclusivos desse ensaio aprovado. `&vista=curadoria` usa a mesma câmera nos dois casos. Verificação: `node playground/verificar-faisca-curadoria-browser.mjs`; vídeo: `node playground/verificar-faisca-m3-movimento.mjs curadoria`. O argumento `descida` registra separadamente a volta do Farol. A alternativa final do lago não foi selecionada.

## Aventura das Ilhas · medição e recuperação

A Aventura monta Faísca e Bosque na mesma sessão. Os dois terrenos, pisos, obstáculos, destinos e a ponte continuam disponíveis durante a travessia. O clássico mantém sua própria política de silhuetas e ilha completa. A divisão da montagem preserva a ordem da geração e dos colisores. Depois de 8 ms de trabalho, a próxima divisão devolve o controle ao navegador. Ao voltar, a montagem confere o cancelamento e o contexto WebGL. Uma operação indivisível ainda pode ultrapassar o orçamento.

Para reproduzir no cliente compilado, defina `CHROME_PATH` com o executável local do Chromium. Os cenários usam perfis sintéticos. A ausência de `AVATAR_QA_DIR` aciona o avatar reserva.

```sh
bun run build
ROTA=repetir LIST=construtor EVIDENCIAS=.cache/replay bun run test:aventura
bun playground/medir-residencia.ts dist/cliente .cache/replay/construtor-0-0.json
VIS=1 ANIMAR=1 FIXA=1 ROTA=medir LIST=explorador ILHA=0 EVIDENCIAS=.cache/medicao bun run test:aventura
VIS=1 MEMORIA=1 ROTA=viagens LIST=construtor bun run test:aventura
bun playground/medir-progresso.ts
```

- Use `GPU_NATIVA=1` em equipamento de referência e confira o adaptador informado. Repita por ilha e perfil. O padrão usa SwiftShader. Compare janelas ativas de 90 s após 15 s de aquecimento, com a mesma resolução, câmera, qualidade e opção de movimento. Faça uma execução separada com `ALOCACOES=1` para amostragem de heap via CDP.
- Os tempos estão em ms. Pisos, atualização das consultas espaciais e projetos são recortes da lógica e podem se sobrepor à física. O culling inclui a preparação das matrizes. Desenho mede submissão pela CPU. O tempo de GPU depende da extensão de temporização. Uma série vazia não representa custo zero.
- `cena` acumula itens examinados e visíveis por centro de setor e o motivo prioritário de cada pedido de sombra. A atualização é contabilizada quando o Three consome o pedido. `matrizesNaJanela` conta posições nos intervalos marcados para atualização, inclusive lacunas. O driver pode transferir outra quantidade. `carga.fatias` separa trabalho de espera e mostra os máximos por unidade.
- `registrarCena` inclui um manifesto de uso por modelo. Editor, animações, colisões, atores avulsos e recursos sem uso comprovado ficam protegidos. O laboratório mede bytes dos atributos, compara blocos binários e JSON e testa reservas de decoração exclusiva com cancelamento. O avatar reserva é temporário. Nenhuma descarga regional ou mudança de formato ocorre no cliente.
- `sistemas/salvar.ts` coordena o diário, a agenda, o transporte, a reconciliação de revisões e as operações econômicas. A saída interrompe a espera de rede e drena o diário. Só a reabertura do mesmo perfil espera o fechamento. Em uma confirmação incerta, o serviço decide o estado na retomada. A deduplicação da Aventura só avança após aceite. O ensaio de progresso mede a serialização isolada em Bun.

## Manutenção do clássico, da Aventura e da interface

No clássico, procure o passo em `personagem/personagem.tsx`, a integração em `integracao-cinematica.ts` e a pose em `pose-classica.ts`. A câmera normal coordena os gestos em `entrada-da-camera.ts` e as transições de chegada, farol e luneta em `camera-especial.ts`. O tutorial delega a leitura, o fluxo, os cartões e o menu a `interface/passos-*`. O editor da Morada isola a bandeja, os ajustes, a colocação e o ciclo de gestos e gravação em `interface/morada-*`.

Execute `bun run typecheck`, `bun run check`, `bun test tests` e `bun run build`. Confira os limites de importação antes de mover uma dependência. Para reproduzir os roteiros de navegador e registrar o aceite individual, consulte o [guia das ilhas](src/aventura/README.md#registro-de-aceite). As decisões sobre autoridade física e ciclo da sessão ficam nos [padrões do jogo](PADROES.md).

## Pátio do Sol · ensaio v4 das etapas 01 a 03

Com `bun run dev`, abra `/patio-do-sol?sala=4` ou `/patio-do-sol?sala=8` no playground. O ensaio fica fora da distribuição das ilhas. A tentativa validada é local à aba e não concede progresso na conta. A escolha livre entre essas duas salas serve para QA.

- WASD ou setas para andar, Shift para correr, espaço para pular, E para empurrar e Z para desfazer. Clique no chão para caminhar, arraste para olhar, use a roda para aproximar ou Q e R para girar. No toque, use o direcional e os botões. No controle padrão, os analógicos andam e giram, A pula, B empurra e X desfaz.
- Na 4, só o sol memoriza a abertura. Dê a volta pelo sul e procure o apoio tracejado. Na 8, encaixe o losango azul, depois o triângulo roxo. Traga o sol pelo vão roxo. A dica usa a busca reversa, inclusive depois de uma solução alternativa.
- `faixa=faisca|explorador|construtor|inventor|arquiteto|visionario|realizador`, `paleta=teal`, `ampliar` e `noite` permitem conferir a régua Kids. O padrão é Construtor. O parâmetro `ensaio` reserva o relógio para o teste automatizado.
- Para a prova com arte, forneça `AVATAR_QA_DIR` do playground e `PATIO_QA_DIR` com os cinco GLB descritos em [patio-v4.md](playground/patio/patio-v4.md). Sem as pastas, use o avatar de reserva e volumes de referência. Não adicione os pacotes binários ao Git.
- No servidor ativo rode `CHROME_PATH=/usr/bin/chromium bun run test:patio`. Ajuste a localização do Chromium, `PORTA` e `EVIDENCIAS` se preciso. Rode `bun test tests/patio` para as provas de regras e do controlador sem navegador.
