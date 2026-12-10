# MP-40: revisão da integração local em 04/12/2026

## Alcance

Entrega recebida em `58e9ee246` (13 commits), integrada sobre `0ee9bb3bb` na worktree isolada da frente principal. Nenhum deploy, catálogo ativado ou banco compartilhado. Este lote qualifica a apresentação local com Python real, não o jogo online nem a prévia do produto.

A MP-40 permanece aberta. As MP-30 à MP-38 também conservam seus aceites pendentes. A entrega não substitui MP-22, servidor, autorização, publicação ou reconexão.

## Revisão e correções

A leitura cobriu a camada do renderizador, validação e limites do protocolo, separação por motor no quadro, sessão e encerramento, ponte, adaptador comum e as provas do kernel, CPython e navegador. O Pygame-ce não recebe a camada por compartilhar o renderizador; a escolha é pelo identificador do motor. O Python da criança, sua leitura de pixel, sua captura e a contagem de quadros continuam separados da apresentação da partida.

1. O typecheck completo recusou os helpers de lote em dois arquivos de teste: o literal `version` era inferido como `number`. Os retornos agora usam o contrato canônico `PgzeroPresentationBatch`, sem relaxar o tipo do produto ou acrescentar casts.
2. O placar privado tratava qualquer número como índice de uma escolha e somava 1. Um teste novo reproduziu `Saldo: 9` aparecendo como `Saldo: 10`. A ponte agora preserva números, mostra booleanos como “sim”/“não” e consulta `SimulatorControls.choiceLabel`, que já lê os rótulos das regras. A prova antiga da ficha e a prova do kernel passaram a exigir o rótulo aprovado. A confirmação privada continua sendo somente da própria pessoa.
3. A primeira execução do spec de pixels media uma estrela sob o fundo translúcido do placar. Três casos já passavam, inclusive os cem ciclos. O teste mede agora outra estrela do mesmo estado confirmado, fora do HUD, sem mudar o renderizador ou enfraquecer a comparação da cor. Ele também continua conferindo a ausência da partida na tela e na captura da criança.

Prova local do achado 2: 20 testes anteriores passam e o novo falha com `Saldo: 10`; depois da correção, 21 testes e 119 asserções passam. Logs em `.cache/mp40-private-red.log` e `.cache/mp40-private-green.log`.

## Verificação congelada

Árvore de QA: `deb620cd968ae242e6fe5d87a7d0c6b7af3c97ff`. [Execução 47331267461](https://github.com/informach/sistema-zero/actions/runs/47331267461).

- Bun: 172 testes, 79.247 asserções, zero falhas, 19 processos de arquivo. Inclui todos os testes do diretório do renderizador Pygame Zero, mensagens, sessão, o Turtle que recebeu a correção de teclado, ponte, adaptador, 16 cenários do kernel qualificado, dois casos com CPython real e os cem ciclos depois das correções.
- Cem ciclos Bun: cinco instâncias do kernel, oito réplicas/atores por tela e um ouvinte por tela; heap final médio 8,96 MiB menor. O teste também encerra as telas e exige ausência de elementos retidos.
- Chromium com Pyodide real: quatro casos aprovados, 1,2 minuto. Quatro quadros isolados; teclado, ponteiro, turbo, câmera pessoal, erro e nova execução; pixels e captura; Axe nos dois temas sem violações sérias/críticas; cem ciclos.
- Cem ciclos Chromium: heap de 16.798.164 para 20.107.300 bytes, cinco instâncias do kernel e oito réplicas por tela nas amostras; ao encerrar, zero quadros retidos.
- Seis conferências oficiais de geração aprovadas: fontes Python, exemplos visuais Python, cópias Pro, declarações Pro, contexto de execução e validation-profile. Não houve regeneração manual.
- Tipos completos do Estúdio: aprovados, saída 0. Os três jobs desta rodada terminaram com sucesso.

As evidências são [pixels](MP-40-integracao-20261204-pixels.json), [ciclos](MP-40-integracao-20261204-ciclos.json) e as capturas [clara](MP-40-integracao-20261204-painel-claro.png) e [escura](MP-40-integracao-20261204-painel-escuro.png). As duas capturas foram inspecionadas pela frente principal. O placar mostra rótulos privados próprios, nomes legíveis e controle por botão; a tela é bancada de QA, não uma tela final liberada à criança.

## Pendências preservadas

- A porta de apresentação fecha com a sessão, mas não possui uma notificação própria de fechamento. O executor da prévia deve encerrar a ponte ao parar, falhar ou descartar a execução. A bancada faz isso explicitamente; não presumir que `open` substitui o ciclo de vida.
- Instalar a ponte no executor real, com botões de turbo/câmera. O vínculo do módulo `sz` e a liberação do complemento pertencem à MP-22.
- Registrar o motor no harness/runner comum e acrescentar o spec à qualificação permanente do CI. Esta rodada é um workflow temporário só de QA, sem alterar o workflow do produto.
- Publicar uma versão real do runtime Python. O quadro desta prova foi construído das fontes congeladas; nenhum runtime compartilhado foi publicado.
- Firefox/WebKit, servidor, direitos, reconexão, distribuição e aceite online continuam abertos; execução nativa é MP-49.
- Na UI definitiva, usar a mesma identidade por vaga na borda da janela e no personagem. A bancada reutiliza `PlayerBadge` com tokens Kids e fornece outra paleta às réplicas; nomes e padrões distinguem as vagas, mas as cores não estão alinhadas entre essas duas superfícies. A bancada não representa aceite da UI de produto.

O achado da tecla “ç” no Turtle foi corrigido e qualificado separadamente em `7e0bdc3d6`; ver [prova nativa](MP-39-teclas-portugues-20261204.md). Nenhuma dependência foi contornada com implementação provisória.

## Regressão posterior: execução individual sem partida

O CI principal no `1cd50f637` (execução 47339784024, job 145070287257) reprovou a prova real de objetivos Python: o foco estrito encontrava dois canvases no jogo Pygame Zero individual. A camada vazia da partida era criada antes de haver estado de partida. Os testes focados anteriores não cobriam esse fluxo do produto.

Foi antecipada somente a correção de criação tardia do renderizador entregue na MP-41, conservando a ponte, o valor privado corrigido e o escopo atual da MP-40. A camada, o status e o ResizeObserver surgem quando há estado da partida; não se enfraqueceu o seletor do teste para esconder o segundo canvas.

Prova local nova: o caso individual falhou antes (dois canvases) e passou depois. Os nove casos completos do renderizador passam, com 35 asserções. A execução isolada no CI 47344445617, candidato `f4f53642627bf5b3a82a7a569c6529af9ca6250b`, terminou com sucesso nos dois jobs: missões e playtest Python na imagem real sem rede, além dos quatro casos de navegador Multiplayer da MP-40, incluindo os cem ciclos. Foram preservados 33 recibos de missão e quatro de playtest, com casos positivos e negativos conferidos pelos próprios scripts. Os nove testes do renderizador passaram novamente no CI. O gerador oficial do perfil não produziu diferença; o patch vazio foi verificado por SHA-256. As duas fontes foram comparadas, byte a byte, com o candidato qualificado. Essa prova não substitui o CI principal completo, que também registrou uma falha distinta na inicialização do player Pro e está em diagnóstico separado. Esse ajuste não aceita nem integra a MP-41 completa.
