# Ligação nativa do Jogo 2D à fachada autoral

A composição nativa local foi qualificada em 04/12/2026, na árvore congelada `4a499db5a77e08d39f41e5cfc12dcc2fff22003f`, [execução 47396068036](https://github.com/informach/sistema-zero/actions/runs/47396068036). As MP-30 à MP-38 continuam abertas; este aceite não encerra a prévia do produto.

## Implementação

- `prepareGame2dAuthoringSession` compõe o SDK, a ponte real, o adaptador comum e a porta nativa. Só `api` pode ser entregue ao programa. A entrada contínua, a atualização, o início, a pausa e o descarte ficam com quem executa.
- A vista canônica do SDK confere sala, hashes, vaga, época, geração do processo, ordem e conteúdo antes de atualizar a apresentação. Ela recebe uma cópia e é chamada antes de qualquer evento autoral. Uma falha encerra a execução e não entrega o evento ao programa.
- O vínculo procura exatamente uma entidade com `playerBinding` para o jogador. Guarda definição, id e geração. A associação só substitui a réplica correspondente; o desenho nativo continua sendo o desenho do programa. A pose usa unidades do adaptador e a aparência aprovada, sem física paralela.
- Controles e câmera exigem vínculo vivo da própria vaga. Destruição, troca de dono, remoção, reinício e encerramento retiram o vínculo. O motor avisa o fechamento depois de liberar a pose e a câmera. O reinício explícito da capacidade nativa invalida referências antigas mesmo sem `Ao iniciar` no programa.
- O adaptador ganhou preparação síncrona e uma entrada tipada que usa os mesmos parsers da entrada binária. Isso evita serializar a confirmação através de protótipos alterados pelo programa. A entrada binária e o contrato público anterior continuam funcionando.

## Revisão

1. O primeiro teste de reinício recusou o comportamento anterior: sem `Ao iniciar`, `restart()` do motor não reiniciava seu domínio. A porta privada agora oferece `reset()`; o motor individual conserva sua semântica anterior.
2. Uma preparação recusada também precisa liberar a porta que ainda está abrindo. A composição assume essa propriedade até a preparação do SDK assumir, inclusive quando regras ou motor forem recusados antes dela.
3. A ponte captura seus métodos oficiais antes do programa. A prova altera os métodos públicos e faz o kernel criar um projétil; o programa não intercepta a criação ou a atualização confirmada.
4. A revisão encontrou uma fuga real de capacidade pelas coleções da apresentação. O primeiro controle negativo registrou seis capturas do vínculo nativo ao alterar os protótipos. A correção captura operações de `Map`, `WeakMap` e assinaturas, percorre as associações com `forEach` capturado e consulta a lista de entidades por índices. A prova foi ampliada para criação, leitura e iteração, e passa com zero capturas. O controle negativo contra `de46dd57b7779dd70d3e3ca698d490e6fa743078` voltou a reproduzir a fuga; as fontes finais foram restauradas byte a byte antes das provas positivas.
5. A pose nativa é validada e aplicada antes de retirar uma réplica sintética que já estava funcionando.

## Verificações

- SDK: 80 testes em 11 arquivos, com kernel e MessageChannel reais. Tipos completos do SDK aprovados no candidato anterior, com fontes idênticas às finais; os tipos completos do Estúdio passaram novamente no candidato final. Oito verificações oficiais de arquivos gerados e Biome passaram.
- Motor: 2.093 testes em 71 arquivos; os 26 focados estão incluídos nesse total. Nove casos de Canvas em Chromium, Firefox e WebKit, com cem reinícios por navegador. O hash do motor individual continua exatamente `8a9bccb260de8ffc03200e48c182cd2060c0540fcfbd0df5826d4df1e4162987`, sem aumento do orçamento. Fonte do motor inalterada desde `de46dd57b...`; a revisão seguinte modifica a ligação ao SDK, sem repetir esse grupo.
- Ligação e regressões comuns: 74 testes em 11 arquivos no candidato final, sem falha. Entre eles há oito casos da ligação nativa, com 46 asserções. Compilador, kernel qualificado, SDK e motor reais. Incluem entrada, pose, outro jogador, cópia, destruição, reinício, recusa da preparação, métodos alterados, fuga por protótipos e troca de dono/remoção confirmadas pelo kernel.
- Candidato inicial `888274c...`, execução `47393032162`: tipos do Estúdio apontaram o campo `native` ausente na fixture individual. Corrigido para `null` explicitamente.
- Candidato `de46dd57b...`, execução `47394313706`: SDK, motor, regressões e navegadores passaram; tipos do Estúdio falharam porque a cópia de QA omitiu os diretórios de cursos que eles importam. A execução `47395163774`, SHA `684ef36aa...`, recompôs esses diretórios e aprovou os tipos completos. Isso antecede a correção da fuga de capacidade.
- Geração oficial: patch `2139ad67735ca872dab153b49616efa74154a848fb1fec1299e2ade134a65497`, somente `runtimeDeclarations.generated.json`. Contrato e escopo comparados antes da aplicação. O artefato final repetiu o mesmo hash. Os 17 caminhos alterados de fonte e saída gerada foram comparados aos blobs do candidato e ao patch oficial, sem diferença.

## Limites e próxima integração

São provas da composição local. Os testes ainda não executam o projeto pela fábrica do documento salvo dentro de `PreviewIframe`; as provas de Canvas qualificam a porta do motor. Não atestam uma sala online, admissão, cobrança ou hospedagem.

O próximo lote deve usar a fábrica real `buildJavaScriptClassicDocument`, com bootstrap oficial antes das extensões e de qualquer HTML autoral. Precisa selecionar a variante nativa do Jogo 2D e substituir o runtime indisponível do complemento somente nessa execução preparada. O registrador deve sair antes dos scripts; `mp` deve existir sincronamente e os globais clássicos devem ser preservados. A prévia deve ligar pausa, retomada, reinício e descarte, revogando a execução antes de trocar documento ou projeto. A casca canônica e o quadro opaco usam a ponte de janela já conferida. O início aguarda tanto o registro dos handlers autorais quanto a porta ficar pronta, sem entregar a porta física ao programa.

As MP-30 à MP-38 continuam abertas para esse percurso, o módulo Python, publicação/servidor, reconexão, fim do direito, alvos e homologação correspondentes. Nenhum deploy ou banco compartilhado neste lote.
