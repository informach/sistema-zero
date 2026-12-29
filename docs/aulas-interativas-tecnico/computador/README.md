# O computador das atividades: guia de quem escreve missões

O computador das atividades é uma mecânica só (`simulador`) com dezessete programas e sete jeitos de tela, um por faixa. Cada missão é um pedido, os passos, os dados e a conferência. A tela sai sozinha das peças do design system: quem escreve a missão não desenha nada.

A proposta visual está em `docs/propostas/computador-das-atividades-2026-12-28/`. O funcionamento por dentro está em `packages/member-shell/CLAUDE.md` e `packages/core/CLAUDE.md`.

## Os comandos

```sh
bun docs/aulas-interativas-tecnico/computador/gerar.ts explorador      # escreve as bibliotecas da faixa
bun docs/aulas-interativas-tecnico/computador/validar.ts explorador    # confere cada rodada
bun packages/member-shell/playground/computador.mjs                    # monta a página de testes (tem de ser com o bun)
node packages/member-shell/playground/computador-jogar.mjs 1280x800    # joga tudo tocando na tela
node packages/member-shell/playground/computador-medir.mjs 390x844     # procura corte, rolagem e alvo pequeno
```

`docs/aulas-interativas-tecnico/qa/computador-das-atividades.test.ts` roda no CI: valida todas as faixas e reprova arquivo gerado que ficou para trás.

## Onde ficam as missões

`docs/aulas-interativas/<faixa>/simuladores/missoes/computacao.ts`, `matematica.ts` e `financas.ts`, que exportam `COMPUTACAO`, `MATEMATICA` e `FINANCAS`: três paradas, cada uma com três níveis de três rodadas. A do Construtor é o exemplo a seguir. Quando a missão se repete com outros dados, escreva uma função (`carrinhos`, `pix`, `votar`) e chame-a com os números.

Do Inventor em diante, as formas que se repetem já estão em [moldes.ts](moldes.ts): `pesquisar`, `mandar`, `desenhar`, `apresentar` e `escrever` na Computação; `montar`, `testar`, `temperaturas`, `votacao` e `tabela` na Matemática; `carrinhos`, `pix`, `avancar`, `edicoes` e `momentos` na Educação financeira. O molde traz os passos e a conferência, com o nome real dos botões. A missão traz a história, os números, a pergunta e o recado de cada engano.

## Regras do texto

- Frases curtas, com o nome que está no botão. Um passo, uma ação.
- A dica diz o que olhar. Nunca diz a resposta, nem "a resposta é".
- Cada engano que uma criança comete de verdade tem o seu recado: o que ela fez e o que falta olhar. Nunca culpa.
- O `fim` conta o que se aprendeu, com os números da rodada.
- Sem travessão, sem "pais", sem "fictício" na fala (dizer "de treino" quando for preciso).
- Texto da Faísca é para ouvir: até duas frases, sem depender de ler. No Explorador, uma ação por vez.
- Na Faísca e no Explorador, o título do passo começa com o verbo ("Guardar o desenho"): a tela monta com ele o convite da mesa, "Vamos guardar o desenho. Toque na Caixa.".
- Tudo acontece na tela. A pessoa faz sozinha, sem papel e sem adulto.
- Pergunta com número tem `conta`: o validador refaz a conta pelos dados da missão.
- As três rodadas de um nível sobem um degrau cada, e o nível seguinte não repete a mesma conta com outros números.

## A missão

`Missao` em [missao.ts](missao.ts):

| Campo | O que é |
| --- | --- |
| `nome`, `fala`, `dica`, `fim` | Título, pedido inteiro, dica geral e o que se aprendeu. Até 220 letras. |
| `apps` | Os programas, separados por vírgula: Arquivos, Navegador, Mensagens, Texto, Desenho, Slides, Planilha, Calculadora, Banco, Mercado, Jornal, Investimentos, Laboratório, Ajustes, Lixeira, Digitação, Oficina de Ideias. |
| `arquivos`, `paginas` | O que já está no computador e no acervo da busca (`arquivo()`, `pasta()`, `pagina()`, `dados()`). |
| `painel` | O que o Laboratório, o Banco, o Mercado, o Jornal, a Planilha, os Slides ou os Investimentos mostram. |
| `palavras`, `nomes` | Faísca e Explorador: buscas e nomes de arquivo prontos para tocar. |
| `semInternet` | A missão já começa sem internet. No Explorador, os Ajustes ganham a chave para ligar. |
| `desenho`, `escrever`, `slides`, `recado` | O que cada editor pede. |
| `passos` | `[título até 40, programa ou '', fala, dica, feito]`. `feito` junta chaves com ` + `; `chave=valor` pede um valor. |
| `faz` | O caminho que resolve, ação por ação: `'copiar mapa'`, `'colar pc'`. |
| `confere` | `[chave, valor ou valores, dica, enganos]`. A primeira que falta dá o recado. O valor `nao` pede que aquilo não tenha acontecido: `['em:senhas:nuvem', 'nao', '…']`. |
| `perguntas` | `{texto, opcoes, certa, dica, enganos, conta}`. `dentro: true` = responde no próprio desenho, na loja ou na página (sem painel, as páginas do Navegador aparecem lado a lado, uma por resposta); `desenhos` = respostas por figura. |

O passo de responder é `['Responder', '', '…', dica, 'respondeu']`. As respostas das perguntas entram sozinhas no fim de `faz`.

Para conferir um nome que a criança escreve, use `~`: `nome:<arquivo>` com `~passarinho|ave` aceita qualquer nome que tenha uma dessas palavras, mesmo com uma letra trocada. Para o desenho, `folha()` escreve a figura linha por linha e `pintar()` monta os toques do começo até ela.

### Digitação

O menu Programas oferece treino livre, sem registrar ações na missão aberta. O histórico de treino guarda no navegador os resultados por perfil e faixa. A conferência da atividade independe desse histórico.

Para pedir uma rodada específica em uma aula ou biblioteca, inclua Digitação em `apps` e preencha `digitacao` (campo `typing` da configuração). Os níveis 1 a 4 são Básico, Intermediário, Avançado e Desafio final. Cada nível tem três rodadas. O texto vem de [treinos](../../../packages/core/src/activity-games/explorador/simulador/digitacao.ts) pela faixa, nível e rodada.

Exemplo de campos para o Construtor

```ts
apps: 'Digitação',
digitacao: { level: 1, round: 1 },
passos: [['Digitar a frase', 'Digitação', 'Digite a frase da horta.', 'Observe o dedo indicado.', 'digitou']],
faz: ['digitar fui ver a horta'],
confere: [['digitou', 'sim', 'Complete a frase e volte à atividade.']],
```

Ao voltar à atividade, o programa envia uma ação `digitar` com a frase concluída. O motor compara o texto exato da rodada e registra `digitou=sim`. Erros, ritmo e teclas individuais ficam fora da tentativa.

### Ações (`faz`)

Arquivos: `abrir id`, `copiar id`, `recortar id`, `colar pasta`, `trocar pasta`, `mover:<pasta> id`, `nova:<pasta> nome`, `renomear:<id> nome`, `excluir id`, `restaurar id`, `versao:<id> qual`, `acesso:<id> Leitura` (só na nuvem). Os lugares são `pc`, `nuvem`, `lixo` ou o id de uma pasta. Arquivo novo ganha o id `novo-1`, `novo-2`…

Navegador: `busca texto`, `pagina id`, `citar id`, `favorito id`, `baixar id`. Ajustes: `net off`, `saida Caixas`. Mensagens: `anexo id`, `enviar recado`.

Editores: `rascunho:Texto …`, `nome Texto|nome`, `formato forte`, `bloco i`, `quadro:<n> i`, `traco HHc` (a posição do quadradinho, linha × lado + coluna, em dois dígitos hexadecimais; depois a cor, com 0 para apagar), `salvar:<pasta> tipo|nome|conteúdo` (slides separados por `~`), `apresentar conteúdo`.

Programas de conta: `lado n`, `altura n`, `teste sim`, `planta i`, `marca i`, `moeda n`, `nota i`, `voto i`, `porcento sim`, `linha i`, `produto i`, `quantidade n`, `contato i`, `pago n`, `pix n`, `outroPix`, `periodos n`, `mes i`, `cel:<linha> n`, `grafico 1`, `ordem sim`, `filtro sim`, `soma sim`, `media sim`, `campo:<id> resposta`.

### Chaves (`feito` e `confere`)

As chaves são as de `fatos`, em `packages/core/src/activity-games/explorador/simulador/conferencia.ts`. As mais usadas:

- Arquivos: `em:<arquivo>:<lugar>`, `tem:<nome>:<lugar>`, `copiou:<arquivo>`, `pegou:<arquivo>`, `moveu:<arquivo>`, `abriu:<arquivo>`, `voltou:<arquivo>`, `versao:<arquivo>`, `acesso:<arquivo>`, `criou:pasta`, `net`, `semRede:<arquivo>`.
- Navegador e recado: `viu:<página>`, `citar`, `fontes`, `independentes`, `anexoDe`, `enviadoDe`.
- Editores: `escreveu`, `escreveu:<linha>`, `texto:<nome>`, `rabiscou`, `coloriu`, `cores`, `igual`, `pintou`, `exportou`, `frase`, `slide:<n>`, `apresentar`.
- Conta: `area`, `volta`, `formato`, `testou:6x4` (o lado maior primeiro), `testes`, `plantou`, `marcou`, `guardou`, `separou`, `total`, `contou`, `votos:<i>`, `somou:<loja>`, `quantidade`, `contato`, `pago`, `pix`, `recebeu`, `periodos`, `mes:<n>`, `tabela`, `soma:usou`, `ordem:usou`, `filtro:usou`, `media:usou`, `linha:<n>`.

Não existe chave para "abriu o programa": o passo se prova pelo que a pessoa fez nele.

Quando a missão pede um texto por partes (`escrever.lines`), abrir outro texto não troca o que a pessoa está escrevendo: ele aparece em uma ficha ao lado, só para ler. O texto (`body`) de uma tabela aparece na Planilha, com cada frase numa linha, e o de um som aparece embaixo do nome. Cada programa lembra o arquivo que abriu: a pessoa compara um texto com uma tabela sem perder nenhum dos dois. Os botões de citar fonte só aparecem quando algum passo pede (`citar`, `fontes` ou `independentes`).

No `carrinhos`, a porcentagem conta sempre sobre a primeira linha. Para um desconto em cima do outro, escreva o segundo em reais.

### Painéis

`canteiro` (plantar ou medir), `clima` (figuras, semana ou faixas), `votos` (figuras ou barras), `compra`, `lojas`, `carrinhos`, `cofre`, `notas`, `pix`, `faltam`, `semanas`, `periodos`, `jornal`, `momentos`, `tabela` e `historia`. Os campos e os limites estão em `packages/core/src/activity-games/explorador/simulador/contrato.ts`.

## O que muda de faixa para faixa

| Faixa | A tela | O que a missão precisa dar |
| --- | --- | --- |
| Faísca | Um programa por vez, tudo por figura e voz | `palavras` com figura, respostas com `desenhos`, `dentro` quando a resposta é no desenho |
| Explorador | Um programa por vez, dois comandos | `palavras` e `nomes` prontos, `recado.notes` prontas, `escrever.blocks`, `slides.choices` |
| Construtor | Mesa com janelas, pastas e lixeira | Passos à vista, dica por passo |
| Inventor | O mesmo, com detalhes do arquivo e o Diário no pé da tela | `info` e `mark` quando a decisão depende deles |
| Arquiteto | Lista com colunas e teclas à vista | `info` com tamanho e data; pedido com critério |
| Visionário | Versões, quem mudou e tamanho | `versions`, fontes com `facts`, dados para interpretar |
| Realizador | O mesmo, com situações do dia a dia. O Diário só aparece na Matemática e na Educação financeira | Pedido direto, com o prazo e o motivo |

## Publicar

Cada parada vira uma atividade com o título `Laboratório <número> · <nome>`. O número é o lugar dela na ilha: o acervo chega sem ordem, e o mapa arruma as três por ele. A criança só lê o nome. Mudou o texto ou a regra de uma missão já publicada? Suba `VERSAO_DO_CONTEUDO` em [bibliotecas.ts](bibliotecas.ts).

O conteúdo mora no banco. Depois de gerar, siga `docs/operations/publicar-bibliotecas.md`. Confira a prévia de cada missão alterada. O Admin compara o conteúdo mesmo com a mesma versão. Preserve a chave para manter o progresso e publique apenas as revisões esperadas.

## As missões no Admin

O gerador grava também o catálogo que a professora usa para montar a aula: `packages/admin/src/lib/missoes-do-computador/<faixa>.json`, com as missões das bibliotecas e as das aulas do Construtor, do Inventor, do [Arquiteto](../../aulas-interativas/arquiteto/simuladores/README.md), do Visionário e do [Realizador](../../aulas-interativas/realizador/simuladores/README.md). Não edite esses arquivos à mão.

No editor da aula, "Ver missões" abre a página **Missões do computador**: escolher por faixa, matéria e programa, testar na tela da criança, conferir as regras e copiar a missão. As regras e o caminho do exemplo aparecem em frases, montadas por `em-palavras.ts`. Chave nova em `confere`, ação nova em `faz` ou programa novo precisa ganhar a frase ali: `packages/admin/tests/missoes-do-computador.test.ts` lê todas as missões e reprova a que ficar sem frase, repetida ou sem exemplo que cumpra as regras.

## Prática direta e uso livre

Na biblioteca ou na aula, uma rodada com apenas Digitação e `typing` ou apenas Oficina de Ideias e `workshop` abre a prática diretamente. Voltar sai sem registrar uma solução. A Digitação confere sozinha na última letra certa. Na Oficina, a pessoa escolhe e toca em Conferir, e pode mudar as escolhas até acertar. A máquina valida a frase ou recalcula o resultado das escolhas no servidor.

No Kids, `/meu-computador` usa a faixa do perfil ativo. A mesa traz os ícones da faixa (`naMesa` em `simulador/livre.ts`) mais Digitação e Oficina de Ideias, como na prancha PcMesa da proposta de 29/12/2026. O computador fica na página, com o menu da plataforma do lado e o alto (Voltar, título, frase, Ouvir e Apoios); quem põe na tela inteira é o botão da barra. No Família, o alto é o cabeçalho das ferramentas. O menu reúne os programas que aparecem nas missões da faixa, mais Digitação e Oficina de Ideias. O X fecha a janela. As práticas livres e os arquivos ficam separados por perfil e faixa neste navegador. A busca, as mensagens e a nuvem são simuladas. O uso livre não dá crédito nas atividades.

Ao mudar os exemplos das missões, rode `bun docs/aulas-interativas-tecnico/computador/uso-livre.ts` para atualizar o acervo inicial. Confira a compatibilidade dos arquivos já salvos antes de trocar identificadores. As atividades da Oficina são geradas por `bun docs/aulas-interativas-tecnico/oficina/gerar.ts`. Confira os manifestos com `bun test docs/aulas-interativas-tecnico/qa/oficina.test.ts`. O cadastro das bibliotecas no Admin é separado do deploy.

O acervo inicial de uso livre é selecionado na página de servidor de **Meu Computador**. Apenas a configuração da faixa ativa segue para o cliente, e cada programa prepara seu painel quando é aberto. Preserve essa separação ao editar o simulador incorporado às aulas e bibliotecas. O bloco **Faça você** abre as tarefas de Digitação e Oficina de Ideias diretamente. As outras missões do computador continuam com a área de trabalho.
