# Referência do Pátio do Sol v4

O ensaio parte de `informach/sistema-zero` em `5567c9198` e foi atualizado para `38f40384b` sem alteração no Arquipélago. A planta em `../arquipelago-contracts/src/patio/planta-v4.json` conserva o conteúdo do estudo v4, incluindo os roteiros de teste. As coordenadas da simulação são locais, com +X a leste, +Z ao sul e 2,10 m por casa. O piso dos dois recintos de teste fica em Y = 9,25 m. O sol é a peça s, o losango é a e o triângulo é b. Somente a peça indicada, em repouso, aciona sua placa.

| Sala | Grade | Empurrões mínimos | Passos até a saída | Estados | Com solução |
|---|---|---|---|---|---|
| 1 · O primeiro sol | 3 × 3 | 1 | 2 | 72 | 16 |
| 2 · A curva | 4 × 3 | 2 | 5 | 100 | 40 |
| 3 · O desvio | 4 × 4 | 3 | 10 | 196 | 56 |
| 4 · A chave dourada | 5 × 4 | 5 | 17 | 117 | 78 |
| 5 · A placa que lembra | 5 × 5 | 6 | 16 | 157 | 108 |
| 6 · Um peso para a porta | 6 × 5 | 7 | 17 | 536 | 209 |
| 7 · A volta da coluna | 6 × 6 | 8 | 25 | 339 | 182 |
| 8 · A volta do sol | 7 × 6 | 10 | 35 | 546 | 258 |
| 9 · O segredo do mirante | 7 × 7 | 11 | 34 | 1081 | 431 |

A busca enumera as transições e minimiza primeiro empurrões e depois passos. O empacotador prepara a tabela de custos das salas de ensaio. O teste de atalhos permite que o jogador alcance toda face livre no setor mesmo que precise transpor blocos. Ele continua obrigado a respeitar muros e grades. A simulação usa o controlador das ilhas e o relógio de 60 Hz. A grade tem altura útil de 2,40 m. A peça avança sozinha após o comando, sob varredura, e confirma após seis passos em repouso. Uma restauração insegura usa o último apoio livre.

## Arte de QA

Usar `informach/artes-3d`, revisão `3f9f28ce47ad8220c1f233e22b8c01e6605fac54`, sob `biblioteca_aventura`. Colocar os arquivos diretamente na raiz de `PATIO_QA_DIR` preservando os nomes. As cinco origens são

- `templo/templo/glb/plataforma_friso_7x7.glb`
- `templo/templo/glb/muro_friso_7m.glb`
- `construcao/glb/bloco_01_pacote.glb`
- `doce/interacao/glb/placa_pressao.glb`
- `templo/objetos/glb/cerca_bambu_3_5m.glb`

## Medição e regressão

1. Conservar o mesmo navegador, perfil Construtor, avatar, versão das dependências e parâmetros nas duas revisões. Rodar `bun run build` e comparar os quatro tamanhos do orçamento de entrada.
2. Em cada revisão rodar `ROTA=repetir LIST=construtor EVIDENCIAS=<diretório> bun run test:aventura`. Comparar o objeto `referencia` dos quatro arquivos. Medir o tempo separadamente dos dados determinísticos.
3. Rodar `ROTA=controles LIST=construtor bun run test:aventura` para controles, câmera no castelo e regressão de R10. Repetir `bun run test:patio` com o servidor de QA ativo. Registrar navegador, GPU, resolução, arte, capturas de entrada, dica, ativação e conclusão. Os testes com relógio dirigido verificam lógica e controles. Medição de FPS exige o relógio normal e hardware representativo.
4. Repetir com paleta alternativa e texto ampliado. Conferir câmera em repouso, falha de modelo, recuperação do contexto WebGL e retorno pela saída nos dois recintos. Este ensaio isolado continua útil para variar os controles sem percorrer a ilha inteira.

## Integração na Ilha Faísca · etapas 04 a 09

A entrada fica ao norte do Pomar. Siga o corredor entre as fileiras em X −92 até Z −101 e a estrada de areia até o arco. A saída do escorregador volta pela lateral do Pátio. Os dois trechos usam as curvas, as bordas e a textura do terreno da Faísca, com sorteio independente para preservar a vegetação da ilha. O patamar da ilha usa a mesma altura para terreno e colisão. A reserva é aplicada depois do sorteio, antes das sombras. A cota é 9,25 m. A área plana mede 48 × 54 m e a transição mede 7 m. As nove salas compartilham 239 casas, sem um segundo piso de colisão.

O botão do HUD, E e a ação do controle pedem um único empurrão. Dica marca no chão a face de apoio. Desfazer recupera os mecanismos e conserva os pés quando há espaço. Recomeçar afeta só a sala atual. Jogar de novo é um treino local com saída aberta. Depois da sala 9, a escada leva ao pedestal no mirante. A coleta é opcional. A capa e o retorno ao arco ficam no diário.

### Dados e reversão

A migração 0033 é aditiva. O GET de `/arquipelago/patio` devolve o registro do perfil autorizado ou uma resposta vazia. Só a resposta com registro carrega o módulo de cena. O PUT envia uma operação por revisão, com identificador para repetição. A API confere a transição. O V22 continua guardando a posição contínua do personagem. A retomada verifica o setor e usa a âncora lógica em caso de obstrução.

A fila serial conserva pedidos pendentes na sessão da aba por perfil. A interface informa queda de conexão e permite tentar de novo. Se o navegador bloquear armazenamento, a fila existe apenas na memória. Num conflito, prevalece a revisão confirmada do servidor. A autorização é conferida ao abrir, ao retornar à aba e na gravação. Remover o perfil da lista e aplicar a configuração da API impede novas entradas. Quando recebe a revogação, o cliente retira o jogador do recinto, fecha a entrada e mantém o avanço gravado. A remontagem seguinte usa o terreno original.

### Reproduzir

- Em `packages/arquipelago`, rode `bun run build`, `bun run typecheck`, `bun run check` e `bun test`. Para os ensaios com banco, use as bases descartáveis da CI. O pacote da API tem testes de concorrência em `tests/db/patio.test.ts`.
- Rode `ROTA=patio LIST=construtor bun run test:aventura`. O navegador usa um perfil sintético, controle simulado, teclado e ações de tela. O serviço local aplica as regras do contrato. A travessia parte do Pomar, confere as vinte árvores, testa a régua Kids das sete faixas, refaz a sala 1 sem premiar e termina com insígnia, capa e retorno. Indique `CHROME_PATH`, `AVATAR_QA_DIR` e `EVIDENCIAS` conforme o ambiente.
- Para conferir a cena desenhada, acrescente `VIS=1 FOTO_PATIO=8`. Use `MOBILE=1 FOTO_PATIO=4 VIS=1` para retrato. Essas capturas usam um salvamento sintético com as salas anteriores concluídas. Os ensaios sem desenho não medem o desempenho de uma GPU.
- Para regenerar a adaptação das peças Kids ao Shadow DOM, rode `bun scripts/regua-patio.ts`. A faixa numérica da aventura permanece na raiz. O painel recebe a faixa nominal e segue o controle ampliado do host.
- Para regenerar a arte, rode `python scripts/converter-patio.py CAMINHO_DA_BIBLIOTECA_AVENTURA` com NumPy e Pillow. O manifesto `scripts/patio-origens.json` fixa as nove fontes, revisão e hashes. Use o acervo autorizado de desenvolvimento. O conversor centraliza a malha em XZ, posiciona o pivô na base e amostra a cor por vértice. O cliente carrega o módulo com hash sem baixar GLBs do repositório.

### Mirante, desempenho e operação

A plataforma está a 3 m do chão, com centro em (−76,55, −182,50). O recuo para o norte deixa um corredor entre a escada e a última sala. A escadaria de pedra cobre a rampa contínua. O corrimão e as travas laterais evitam entrada pelo escorregador. O medalhão usa o total de vitórias. Descer e retornar pelo diário independe da coleta.

O percurso sentado e as seções do escorregador compartilham a mesma curva do parque. A descida começa por comando ao lado do banco e verifica o pouso duas vezes. Movimento reduzido oferece a transição curta. A perda do contexto devolve o avatar ao patamar. A posição no meio do trajeto não substitui a última posição segura da aventura.

- Rode `ROTA=patio-mirante LIST=construtor bun run test:aventura` para validar escada, saída lateral, recusa, resgate, capa, duas descidas, desativação e reabertura. Com `VIS=1` o roteiro captura a vista do pedestal.
- A montagem separa colisores, malhas, acabamentos, salas, lotes e preparação de materiais. Só os ladrilhos planos descartam triângulos enterrados. Os quatro setores alternam o detalhe dos frisos com histerese, sem tocar na física ou nos sinais de jogo.
- Para comparar dois clientes com a chave ligada, rode `MEDIR_PATIO=1 LIST=construtor PARES=5 AQUECER=15 MEDIR=90 node playground/comparar-desempenho.mjs "$BASE" dist/cliente .cache/pares-patio`. Repita com `FIXA=1` em pasta separada. O diário posiciona os dois clientes na entrada. Registre o renderizador e a janela de medição.
- Em staging, o Pátio faz parte da ilha para todo jogador autorizado no Arquipélago. O destino 17 e a trilha a partir do Pomar aparecem antes da descoberta. A entrada não libera salas adiantadas. Teste com `ROTA=patio-mapa`. Em caso de reversão, preserve a migração 0033 e os registros. Produção continua fora do escopo.
