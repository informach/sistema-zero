# MP-22/30: namespace Python e backend comum

Em 05/12/2026 foram aceitas as etapas A e B do [plano do SDK Python](../../superpowers/plans/2026-12-05-multiplayer-sdk-python.md). A MP-30 e as demais MP-30 a MP-38 continuam abertas. Não houve liberação do complemento, instalação no Pyodide, merge em staging, deploy ou uso de banco compartilhado neste lote.

## Implementação

O executor passa a ter uma fábrica Python completa para os 31 conceitos: consultas, regras, pedidos, iteração e cinco decoradores. Os callbacks permanecem no Python e são coletados em pontos seguros, sem reentrância. O namespace não instala `sz` em `builtins` nem em `sys.modules`; o programa não recebe o objeto que inicia ou descarta a execução. Dados atravessam a fronteira como JSON e primitivas, com limites, números finitos e recipientes próprios. Objetos arbitrários, ciclos e inteiros inexatos são recusados.

O backend JavaScript compõe `prepareAuthoringSession`, as regras aprovadas e a vista confirmada existentes. Não implementa outra regra de turno, equipe, visibilidade ou vencedor. O pedido aguarda apenas seu encaminhamento pela porta real, retorna `None` e só produz mudança/evento quando chega a confirmação. Identidade divergente, consulta privada e referência ausente ou antiga são recusadas.

O limite de 64 handlers agora tem uma única definição, compartilhada com a vista JavaScript. A fila limitada falha só a execução afetada quando transborda; não perde notificações silenciosamente. Abortar, fechar a porta ou descartar remove inscrições e recusa respostas antigas. O teste do transbordamento usa comandos e confirmações do kernel na cadência real da sala, respeitando o limite de pacotes da ponte.

A revisão corrigiu o encaminhamento dos vínculos nativos: a apresentação pode confirmar de modo síncrono ou assíncrono, e o backend aguarda essa confirmação. Um cancelamento durante a espera recusa a resposta tardia. Os motores JavaScript síncronos preservam o comportamento anterior. A prova negativa sem o `await` falha; restaurá-lo faz a prova passar. A fixture antiga que devolvia `array.push` foi corrigida para devolver `void`, preservando o contrato estrito.

O bootstrap foi regenerado oficialmente no runner e importado por patch, com conferência prévia. São 448.601 caracteres, sob o mesmo teto de 450.000. O motor individual, o kernel e os contratos persistidos não mudaram.

## Evidências e limites

- [Primeira qualificação](https://github.com/informach/sistema-zero/actions/runs/47478151848), `c0091d45e`: tipos completos de Core, simulador, cliente e Estúdio; Biome global; 21 arquivos isolados, 207 testes e 6.727 asserções, sem falha ou pulo. Corresponde à etapa A e ao backend anterior à confirmação assíncrona. Não substitui a conferência final.
- [Tipos e regressões finais](https://github.com/informach/sistema-zero/actions/runs/47479195376), `0cd7eed26`: os quatro tipos completos, Biome global em 21.495 arquivos, quatro conferências oficiais de geração, 24 arquivos isolados, 223 testes e 6.811 asserções, sem falha ou pulo.
- CPython 3.14.2 real executa 19 provas do namespace. Há também uma composição entre um programa CPython, o SDK, a porta e o kernel reais, com declarações aprovadas, encaminhamento e callbacks em fila. O broker de teste entre processos não é o transporte do produto nem prova Pyodide.
- [Navegadores](https://github.com/informach/sistema-zero/actions/runs/47478759495), `295055508`: Chromium 25, Firefox 20 e WebKit 21 casos aprovados, sem retry. Um caso antigo de toque do simulador permanece pulado no Firefox; ele não é contado como aprovação. Incluem cem recomeços, dez encerramentos, palco nativo, pausa, privado, teclado/toque e os projetos JavaScript salvos. São provas de preservação do caminho JavaScript, não execução do namespace Python no navegador.
- Essa rodada de navegadores tem resultado global **failure**, pois seu job de tipos detectou o retorno numérico da fixture. A rodada final corrige isso e passa. Entre as duas árvores, só mudaram workflow, documento, fixture de teste e o bootstrap gerado oficialmente. Os navegadores executaram exatamente esse bootstrap, exportado pelo runner; nenhum código de runtime mudou depois deles.
- Os 16 blobs de código, testes e bootstrap do lote foram comparados com a árvore final antes do commit. Dois são os ajustes de expectativas nativas da frente principal, registrados separadamente. O [recibo estruturado](MP-30-sdk-python-20261205.json) conserva hashes e resultados.

Ainda faltam a admissão e a instalação no Worker/interpretador protegidos, os checkpoints reais, os resolvedores de personagens e a apresentação dos cinco motores Python, a distribuição aprovada e as provas com Pyodide. Os testes de backend usam uma apresentação de teste explicitamente identificada para provar delegação e geração; não homologam um motor Python. A guarda atual do interpretador permanece fechada até essa composição concreta existir.

O CI geral `47474445831`, da fonte anterior `343f97f7b`, não é um aceite deste lote: apresentou duas expectativas antigas de navegador e a suíte geral ainda rodava durante este registro. As expectativas foram corrigidas e passaram na rodada específica dos três navegadores. O conjunto integrado ainda precisa do CI normal; as falhas SQL Auth/P1-02 do CI anterior continuam uma frente de revisão própria.
