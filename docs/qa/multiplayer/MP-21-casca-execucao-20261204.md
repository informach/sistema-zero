# MP-21: canal pela casca clássica

Estado: canal implementado, revisado e qualificado no escopo da bancada. A MP-21 e as MP-30 à MP-38 continuam abertas. Nenhum deploy ou ativação comercial.

## Caminho implementado

A prévia clássica tem duas fronteiras: aplicação, casca canônica e documento opaco da criança. A casca existente agora anuncia a versão do canal. Uma carga Multiplayer leva uma sequência de documento e um nonce de execução. O aviso de documento carregado devolve esse vínculo.

O aplicativo conserva a ponta privilegiada. A outra ponta atravessa somente o relay reservado `sz-shell:multiplayer`, durante a oferta do handshake. A casca valida emissor, origem, nonce, sequência, versão, fase e número de portas. Não há transferência genérica de portas. Mensagens de outra janela, do documento anterior ou de uma fase diferente são recusadas. Portas recusadas são fechadas.

`bindLoadedClassicShellMultiplayerFrame` exige o evento nativo de carregamento, a janela e a origem exatas da casca, o caminho canônico e a confirmação desse nonce. Uma casca antiga sem o contrato é recusada. O vínculo direto e o vínculo pela casca reutilizam a mesma implementação de cancelamento, limite, entrega e encerramento da porta.

O anfitrião deve abortar a execução antes da próxima carga. Além disso, uma navegação interna revoga o vínculo na própria casca e avisa o aplicativo; o listener permanece ativo depois do handshake para essa finalidade. Uma navegação externa também encerra a capacidade. O bootstrap do documento opaco continua interceptando a porta antes do programa autoral. O CSP do jogo conserva `connect-src 'none'`.

## Evidência disponível

A [primeira rodada 47273511129](https://github.com/informach/sistema-zero/actions/runs/47273511129), na árvore isolada `c17646cf657db69db8b15da20a32bfd7abc9ff38`, passou em 27 casos: nove em cada um de Chromium, Firefox e WebKit. Inclui o caminho direto, o caminho pela casca real do Core em outro site, estado privado da própria vaga, navegação interna e cem trocas em cada caminho. O estado usado veio do kernel qualificado; a ponta do aplicativo apenas conta intenções, sem representar um servidor remoto.

Conferências locais:

- Core, página e contrato da casca: 18 testes, 58 asserções, zero falhas.
- Rota real do Worker: quatro testes, 12 asserções, zero falhas.
- Componente existente `PreviewIframe`: 50 testes, 395 asserções, zero falhas. O Happy DOM emite avisos de scripts desativados nessa suíte; isso não é prova de execução de JavaScript no navegador.
- Tipos do vínculo, fixture e spec: zero erros no projeto restrito ao trecho. Não equivale aos tipos globais.
- Perfil de validação regenerado pelo gerador oficial e conferido sem diferença pendente.

A rodada ampliada [47274078763](https://github.com/informach/sistema-zero/actions/runs/47274078763), na árvore isolada `8774c07a1aaa8b2e85eb751f256114feb1545b57`, passou em **36 casos**, em 2,6 minutos: 12 em cada navegador. Acrescenta recusa de casca antiga, irmão com sequência e nonce conhecidos e alteração de objetos globais/eventos fabricados no caminho com casca. Os seis arquivos de implementação, testes e perfil de validação foram comparados ao conteúdo qualificado: nenhuma diferença. O contrato Core, os tipos do trecho e a geração também passaram nessa execução remota. O workflow temporário permanece exclusivo da branch de QA.

### Isolamento real do Firefox e pixels do WebKit

O CI completo revelou que a configuração isolada acima usava o padrão do Playwright para Firefox, enquanto a plataforma usa `fission.webContentIsolationStrategy = 1`. Essa diferença foi corrigida na configuração da bancada. Com o isolamento real, Juggler devolve o quadro interno vazio para os seletores, mesmo com o jogo funcionando, uma limitação já registrada em `preview-shell.spec.ts`. A [reprodução 47277222327](https://github.com/informach/sistema-zero/actions/runs/47277222327) mostrou `state: ready`, um input e uma ação entregues, sem fechamento; a falha era a inspeção do DOM do quadro.

A observação passou a usar os pixels efetivamente compostos, como os testes existentes da casca, juntamente com os contadores da porta real. Três marcadores distintos comprovam leitura da projeção privada correta, ausência de captura da porta e retorno do encaminhamento. Navegação interna é acionada por uma mensagem até o documento real. Nenhum navegador foi excluído. A leitura considera a razão entre pixels físicos e CSS, necessária no WebKit de alta densidade; usar cores distintas também impede confundir a posição dos marcadores.

A [rodada final 47280375216](https://github.com/informach/sistema-zero/actions/runs/47280375216), sobre `d77819ba898471c55f64e4cbef52a957d40296ff`, passou em **36 casos em 1,7 minuto**, com o isolamento correto do Firefox e a escala correta do WebKit. Os quatro arquivos de bancada foram comparados aos bytes qualificados, sem diferenças. O contrato, os tipos do trecho e a geração também passaram. Essa rodada substitui as anteriores para o aceite da bancada nos três navegadores; as primeiras ficam como histórico.

## Revisão e limites

A revisão local encontrou um cuidado do gerador: a página escapa todo caractere `<` da string. Uma comparação JavaScript com esse operador tornava o script final inválido. A comparação foi escrita sem esse operador; o teste de sintaxe passou a conferir os bytes reais, sem desfazer o escape antes da análise.

Também foram fechadas portas recebidas por emissores ou namespaces não autorizados e recusadas portas anexadas à carga de um documento. O relay não amplia a autorização: nonce e sequência identificam a execução, sem provar assinatura, publicação ou direito de hospedagem.

O componente de prévia real ainda não chama esse vínculo. O SDK autoral, o bootstrap aprovado, a sessão de rede, os direitos e a publicação retida continuam dependências reais. As provas usam a casca de produção e os endpoints de porta reais em uma bancada isolada, com kernel real para os dados; não comprovam admissão, renovação, servidor, integração do editor completo ou execução online. O novo perfil exige reconstrução da imagem de `studio-runtime` antes de uma publicação futura.
