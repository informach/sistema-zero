# Empreendedorismo na Oficina de Ideias

Cada faixa tem um curso de nove aulas, três bibliotecas com três paradas cada e um desafio final. A Oficina tem três rodadas por prática. A edição 4 mantém os identificadores do mapa e alterna seleção, montagem, ordenação, entrega, troca e ajuste de quantidades. Cada desafio combina decisões em situações novas.

A partir do Construtor, as aulas 3, 6 e 9 têm um quarto momento obrigatório no Texto. O aluno escreve uma proposta, salva e toma uma decisão sobre um caso relacionado. Consulte a [progressão e a orientação de avaliação](../oficinas-aplicadas/README.md).

| Faixa | Projeto | O que observar |
| --- | --- | --- |
| Faísca | Feirinha | Reconhecer produtos, contar e conferir o pedido |
| Explorador | Quitanda | Comparar preços e respeitar preferências e limites de gasto |
| Construtor | Barraca de limonada | Ajustar preço e quantidade para vender sem sobras e com lucro |
| Inventor | Protótipos | Escutar a pessoa, combinar recursos e testar a solução |
| Arquiteto | Encomendas | Comparar material, produção diária, prazo e margem |
| Visionário | Copos reutilizáveis | Estimar demanda, impacto e retorno da divulgação |
| Realizador | Propostas de serviço | Negociar preço e entrada sem perder liquidez |

## Autoria e conferência

Edite os roteiros em `conteudo.ts`. Para gerar os arquivos e verificar os resultados, rode da raiz do repositório com Bun e o Chromium do Playwright disponíveis.

```sh
bun docs/aulas-interativas-tecnico/oficina/gerar.ts
bun docs/aulas-interativas-tecnico/oficina/cadernos.ts
bun test docs/aulas-interativas-tecnico/qa/{empreendedorismo,oficina,nomes-das-bibliotecas}.test.ts
(cd packages/community-kids && bun test tests/bibliotecas/{digitacao,etapa-com-mapa}.test.ts)
```

Se usar um Chromium instalado no sistema, defina `CHROMIUM` com o caminho do executável. Ao mudar o nome de uma parada, atualize também o catálogo em `packages/community-kids/src/components/kids/bibliotecas/catalogo-praticas.ts`. O mapa só é reconhecido pelo conjunto completo de três títulos da faixa e do nível.

No Meu Computador, a partida livre permanece com três rodadas. Na aula, a Oficina abre no cartão **Faça você**. Nas bibliotecas e no desafio, a atividade abre diretamente e tem um botão **Conferir** só. O pedido, o efeito de cada escolha e a resposta aparecem no balão do Zappy, e saem de `packages/core/src/activity-games/explorador/simulador/oficina/rodada.ts`. O campo opcional `workshop.scenario` distingue aulas (1 a 9), paradas adicionais (10 a 17) e desafio (18). A primeira parada não precisa de cenário. O campo `workshop.pratica` indica as rodadas guiadas. A função `praticaGuiada` determina quando a turma já conhece todas as decisões do simulador. No Faísca, as três tentativas usam figuras. No Construtor a simulação completa começa na aula 6, no Arquiteto na 7 e nas duas faixas finais na 8. No Explorador a quitanda começa com o preço de uma fruta. No Inventor os protótipos começam com a combinação de duas necessidades.

Antes de alterar uma missão, confira a cena em `oficinas-aplicadas/oficina.json`, o exemplo resolvido em `explicacoes.ts`, as três decisões do manifesto e o registro de autoria, quando houver. A explicação deve ensinar todas as operações cobradas usando valores diferentes. Varie o problema na biblioteca e reserve a combinação das habilidades para o desafio. A demonstração da abertura usa outro caso e não conta como tentativa.
 O servidor recalcula a decisão da criança, aceitando qualquer solução válida.

## Cadastro em staging

Depois da atualização do simulador nos serviços, siga [a publicação das bibliotecas](../../operations/publicar-bibliotecas.md) e [o cadastro dos cursos e das trilhas](../../operations/cursos-passo-a-passo.md). Para cada faixa, use os arquivos em `docs/aulas-interativas/<faixa>/`.

- Importe os três níveis em `bibliotecas/empreendedorismo/` e o desafio em `empreendedorismo/avaliacoes/`. A biblioteca básica mantém a chave existente.
- Cadastre o curso em `empreendedorismo/nativo/`, com as capas, o vídeo provisório de homologação e o PDF do projeto nos materiais da primeira aula. Os campos `plannedVideo` orientam a gravação definitiva.
- Confira a ordem em `empreendedorismo/trilha.json` e a apresentação das cinco etapas no Kids. Concluir o envio do código por Git não cadastra esses conteúdos no Admin.
