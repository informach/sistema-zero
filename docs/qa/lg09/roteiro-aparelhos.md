# LG09 — roteiro nos aparelhos reais

Estado: **não executado em aparelhos físicos**. Preparação autorizada em29/11/2026. Não executar estas medições na estação de trabalho compartilhada; testes pesados nela permanecem proibidos.

## Aparelhos necessários para o aceite

| Aparelho | Conferência | Estado |
| --- | --- | --- |
| Notebook comum,8GB e GPU integrada | Editor,2D,3D e continuidade da conta | Não executado |
| Tablet representativo do público (iPad de entrada ou Android com4GB) | Toque, editor,2D/3D e continuidade | Não executado |
| Celular representativo | Abrir, jogar, toque e salvar; smoke complementar | Não executado |

Não é preciso comprar aparelhos nem testar todas as marcas. Registrar os modelos que forem emprestados, da equipe ou de serviço remoto de dispositivos reais. Emulação de resolução, CPU ou GPU não preenche nenhuma linha física. Se iOS e Android forem plataformas atendidas, incluir um aparelho real de cada sistema no conjunto escolhido.

## Primeiro ensaio: mundo JavaScript de2km

1. No aparelho de teste, conectar o notebook à tomada, manter o navegador em primeiro plano e fechar outros programas. Registrar modo de energia, temperatura inicial aproximada e se há economia de bateria.
2. Entrar com uma conta da **equipe** no ambiente escolhido. Não conceder acesso nem mudar o perfil para fazer o teste. Abrir [medição em produção](https://comunidade.sistemazero.com.br/estudio/medida-mundos) ou [medição em staging](https://community-staging-66f2.up.railway.app/estudio/medida-mundos). A página é restrita à equipe e depende dos arquivos do ambiente;404 sem permissão não é falha do jogo.
3. Conferir o título **Medida dos mundos grandes**. No campo **Qual computador é este?**, informar modelo, RAM, GPU e sistema/navegador em até80 caracteres; guardar os detalhes completos na ficha abaixo.
4. Clicar em **Começar a medida**. Na primeira vez, o projeto tem cerca de13MiB para baixar. Depois o herói anda por90s, além da preparação; manter a página visível e não mexer. **Parar** interrompe o ensaio.
5. Ao terminar, fotografar ou capturar a tabela e o renderer mostrado. Se houver aviso de placa emulada, o resultado não homologa o aparelho. A mensagem Passou no aceite dessa tela usa a régua existente de notebook e só cobre esse mundo JavaScript. Ela não homologa automaticamente o tablet, Python, outros jogos ou editores.
6. Clicar em **Baixar o resultado**, mesmo que a página confirme salvamento no servidor. O download conserva o corpo da medida; o registro do servidor também inclui commit e navegador. Guardar arquivo, data, ambiente e fonte. Não publicar o JSON com identidade da conta.
7. Clicar em **Medir de novo** para a rodada aquecida. Fazer três rodadas no mesmo aparelho: primeira carga, repetição aquecida e repetição após uso normal para observar aquecimento. Manter a mesma resolução, energia e rede.
8. Se não baixar, se a página falhar ou se faltar uma métrica, registrar a falha e guardar o arquivo que existir. Não substituir o número por zero e não declarar aprovado.

A página existente mede **JavaScript** e o mundo2km indicado no manifest. Ainda não possui seletor dos sete jogos da auditoria nem medição física automática do Python. Esses itens usam o roteiro manual e continuam separados no relatório. A existência do arquivo no servidor será confirmada com a sessão da equipe no aparelho; inventário de metadados por si só não prova disponibilidade remota.

## Referências e percurso manual

Usar somente projetos próprios da equipe, cópias dos exemplos e materiais de QA. Manter os originais. Não enviar aulas, concluir cursos ou publicar no Mural de produção neste roteiro.

1. No Estúdio, abrir o exemplo escolhido e anotar nome, linguagem, materiais e tamanho real. Para arte2D usar o Pinta; para modelos e cenário3D, Molda/Cenários. Medir abertura até a tela ficar utilizável.
2. Fazer uma edição pequena identificável; guardar, fechar e reabrir. Conferir a edição e os materiais. Abrir a mesma criação em outro aparelho com a mesma conta/perfil autorizado, sem copiar armazenamento local.
3. Executar, usar teclado e toque, Parar e reiniciar. Conferir áudio, proporção, câmera e controles em orientação retrato e paisagem quando disponíveis. Em jogos com progresso próprio, salvar, fechar e confirmar o mesmo estado ao voltar.
4. Repetir abrir/fechar e executar/Parar dez vezes. Conferir se memória e recursos continuam crescendo nas últimas quatro repetições; se houver crescimento contínuo, registrar e não homologar.
5. Medir a interação do editor com as ferramentas de desempenho do navegador remoto ou captura externa. Não usar os FPS do runner como substitutos. Anotar limitação quando o aparelho não expuser heap/renderer; sem dado não significa consumo zero.
6. Importar/exportar a cópia de QA e conferir que animações, regiões, objetos e referências permanecem inteiros. Publicar/entregar/Verificar só em ambiente e conteúdo de QA autorizados; esses passos não foram executados nesta preparação e não devem ser inferidos dos testes de renderização.

## Metas de referência

Copiadas da auditoria, sem ampliar tetos do produto. Os tamanhos-alvo da proposta e os exemplos existentes devem constar separadamente.

| Medida | Notebook8GB/GPU integrada | Tablet |
| --- | --- | --- |
| Jogo2D | Mediana≥55fps; p95 de quadro≤25ms; nenhum quadro>100ms em porta/fase | Mediana≥50fps |
| Jogo3D | Mediana≥30fps; p95≤45ms; por entrada até3 quadros>100ms e nenhum>200ms | Mediana≥24fps |
| Recursos3D | Até100 desenhos,400mil triângulos/quadro,96MiB de texturas e350MB de heap | Registrar; decisão pelo aparelho |
| Abrir no Estúdio | Até10s; gesto p95≤100ms; Rodar até primeiro quadro≤5s | Até20s para abrir |
| Pinta | Abrir≤3s; traço p95≤50ms; guardar≤1s | Traço p95≤80ms |
| Molda | Abrir≤5s; vista≥30fps; gesto p95≤100ms | Vista≥24fps |
| Cenários | Abrir≤10s; vista≥30fps; pincel p95≤100ms | Vista≥24fps |
| Conta e jogo publicado | Projeto20MB guardado≤2min e jogo começa≤20s em10Mbps, quando houver projeto e destino autorizados | Mesma régua |

A proposta dos mundos também admite25fps como mínimo específico do ensaio Python. Registrar30fps como meta e25fps como mínimo desse ensaio, sem aplicar essa exceção ao3D JavaScript.

## Ficha de cada rodada

Preencher com o resultado observado; campos não medidos ficam **não medido**. Nenhuma ficha já preenchida representa um aparelho real nesta preparação.

| Campo | O que registrar |
| --- | --- |
| Identificação | Data/hora, ambiente, fonte do aplicativo, nome/hash do projeto e linguagem |
| Aparelho | Fabricante/modelo, CPU, RAM, GPU/renderer, sistema e versão |
| Navegador/tela | Nome/versão, resolução, viewport, DPR, orientação e toque/teclado |
| Condições | Energia, bateria, rede, cache frio/quente, duração e aquecimento |
| Métricas | Abertura, primeiro quadro, FPS mediano, p95/p99/máximo, quadros lentos em transição |
| Recursos | Desenhos, triângulos, texturas, heap quando disponível e últimas quatro repetições |
| Continuidade | Editou, guardou, fechou, reabriu em outro aparelho, progresso retornou |
| Evidência | JSON baixado, captura, vídeo opcional e falhas observadas |
| Veredito | Aprovado para esse exemplo/aparelho, reprovado ou não executado, com motivo |

O resultado deve citar o aparelho e o exemplo que passaram. Não prometer suporte geral a mundos2km ou a todos os celulares a partir de uma única medição.
