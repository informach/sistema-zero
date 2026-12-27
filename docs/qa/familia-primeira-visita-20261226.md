# Primeira visita ao Família em staging

Em 26/12, após a troca da réplica de `cc42c18a7f`, a primeira navegação para
`/minha-familia/criancas` levou 6,82 s. O serviço registrou 5.111 ms para
responder. As consultas observadas no Gateway nesse intervalo demoraram no
máximo 233 ms cada. As primeiras quatro respostas seguintes do servidor levaram
de 332 a 426 ms. Oito navegações com a aplicação já carregada tiveram mediana
de 1,18 s até o primeiro conteúdo. São medições diferentes.

## Mudança e limites

- A visão geral e o Início usam as mesmas leituras das rotas de responsável por
  meio de `parent-reads`. O diretório do Auth já lido durante a renderização
  serve às estatísticas dentro da mesma requisição. O Members continua decidindo
  o acesso atual ao progresso de cada criança. A sessão do documento continua
  obrigatória onde já era exigida.
- A lista de convites do Multiplayer usa a mesma verificação da conta adulta.
  Ler pedidos não exige carregar a publicação de jogos, os editores ou a sala.
- Só na imagem de staging, a primeira sonda de saúde aguarda a renderização
  local de `/login` em IPv6, sem credenciais. As sondas concorrentes compartilham
  a tentativa. O limite é de dez segundos. Se falhar, a saúde continua seguindo
  o contrato anterior. O evento `familia.login_warmup` informa resultado e tempo.
  Nenhum HTML, cookie ou dado de perfil é armazenado para outra visita.

## Conferência a cada implantação

1. Verificar o evento no log do serviço community. Medir a primeira abertura
   autenticada de Minha família após a troca de réplica antes de rodar a bateria.
   Conferir a duração da resposta HTTP e o tempo do navegador separadamente.
2. Repetir em oito contextos novos, alternando 390 e 1440 px. Reportar mediana e
   máximo do primeiro conteúdo. Não incluir o acesso inicial nessa mediana.
3. Conferir a conta sem crianças, a guarda antiga, a guarda atual com permissões
   parciais, o suporte e a troca de sessão. Verificar que uma falha parcial não
   aparece como zero e que uma aprovação continua exigindo o responsável.
4. Executar os testes do Família, os testes de responsáveis e Multiplayer em
   member-shell e a verificação de tipos. Ao promover, decidir o uso da sonda
   na infraestrutura de produção depois de medir o custo de inicialização.

## Medições em staging em 26 de dezembro

A mesma conta fictícia com dois perfis abriu a lista em uma janela de 390 px.
O tempo da resposta vem do Railway. O primeiro conteúdo é a primeira pintura
com conteúdo (FCP) no Chromium. A lista está pronta quando um link de criança
está visível no conteúdo principal.

| Versão | Resposta do serviço | Primeiro conteúdo | Lista visível |
| --- | ---: | ---: | ---: |
| c550b4631b, antes da mudança | 4,55 s | 6,19 s | 6,59 s |
| 4189d7ea67 | 0,67 s | 2,49 s | 2,66 s |
| a82ff57af4 | 0,85 s | 2,69 s | 3,24 s |
| d93759cd80 | 1,59 s | 3,36 s | 3,82 s |

Na mediana das três trocas de instância após a correção, a lista apareceu em
3,24 s. O tempo até a lista caiu 51% em relação a c550b4631b. O custo residual
varia e a primeira abertura ainda é mais lenta que as seguintes. A sonda local
terminou com sucesso nas três versões, em 181, 206 e 195 ms, respectivamente.

Em d93759cd80, **fora a primeira visita**, houve oito navegações em contextos
novos, alternando celular e computador. A mediana do primeiro conteúdo foi
1,11 s e o máximo foi 1,15 s. A lista apareceu em 1,42 s na mediana e em até
1,45 s. Na página inicial autenticada, em quatro navegações adicionais, a
mediana do primeiro conteúdo foi 1,15 s. Não houve erros de página, respostas
HTTP de erro nem rolagem lateral na série de oito visitas.

Para repetir, filtre os links visíveis antes de selecionar o primeiro. No
computador há também um link móvel oculto. Uma espera no ensaio preliminar
expirou ao escolher essa cópia. Depois da correção do seletor foram conferidos
o detalhe do perfil, o painel de permissões, o fechamento das janelas e a
busca de cursos. Os tempos acima descrevem estes ensaios, sem extrapolação
para o tráfego de produção.

## Kids e Família em staging em 27 de dezembro

A preparação do primeiro acesso fica em `member-shell/src/server/warm-login.ts`.
O Kids e o Família chamam a mesma função na primeira sonda de cada processo.
Cada serviço acessa somente seu próprio endereço local de login. A função
retorna imediatamente em desenvolvimento e fora de staging. Os eventos
`kids.login_warmup` e `familia.login_warmup` registram o resultado e a duração.

Medições do navegador em segundos. O primeiro acesso observado em cada
implantação usou 390 px. A mediana exclui a primeira visita e considera
oito contextos novos alternando 390 e 1440 px. A tela está pronta quando
aparece um link visível para a criança ou para a trilha, conforme a área.

| Versão observada | Rota | Resposta do Railway na primeira visita | Primeira pintura de conteúdo | Tela pronta | Mediana da tela pronta nas demais |
| --- | --- | ---: | ---: | ---: | ---: |
| Família `a67baacd93` | `/minha-familia/criancas` | 2,02 | 3,65 | 4,05 | 1,54 |
| Kids `1dc793fa64`, antes da preparação | `/trilhas` | 7,74 | 9,54 | 9,85 | 1,56 |

O tempo do Railway e os marcos do navegador se sobrepõem. Em uma nova
visita sem cache ao Família, o navegador informou 233 KiB transferidos
para a maior folha de estilos que bloqueia a pintura. Ao avaliar uma
separação dos estilos, conferir também as telas com Estúdio, Pinta e Molda
incorporados. O CSS atual gera utilitários usados pelos três editores.

## Preparação das telas iniciais e medição após a troca de réplica

No Kids em `a2f6ded0dc`, a primeira navegação autenticada para Trilhas
levou 5,49 s. Desses, 3,46 s foram registrados no serviço. A consulta das
chaves públicas chegou perto do final desse intervalo e levou 2 ms no
Gateway. A mediana das oito navegações seguintes foi 1,45 s.

O primeiro pedido de saúde do Kids e do Família em staging prepara o login,
o conjunto público de chaves de verificação já usado pela sessão, o Início e
a tela de Trilhas ou Minha família. A tentativa tem um limite de 10 segundos.
A preparação não valida nenhuma pessoa e não executa os componentes protegidos.
As leituras dos perfis só começam com a sessão real. Em Trilhas, apenas os
pedidos dependentes da faixa esperam pela identificação dela.

No log de cada réplica, confira os campos de `kids.login_warmup` ou
`familia.login_warmup`. As durações `pagesMs`, `loginMs` e `keysMs` se
sobrepõem. Um valor negativo indica falha, e `pagesMs` nulo indica que o
adaptador do standalone está ausente. Com `ready=false` a aplicação ainda
funciona pelo carregamento normal. Ao trocar o Next, confira se as entradas
do App Router continuam em `.next/server/app/(app)` e se o carregador de
layouts e páginas continua compatível com `boot-check.mjs`. Confirme em
uma réplica recém-publicada. O teste do launcher cobre o contrato simulado.

Para reverter a preparação, alterar apenas o código da sonda e o adaptador.
Não desabilitar os controles de sessão, a rotação de chaves ou o proxy.

## Atualização de 27/12 — entrada na aula

Na página Minha família, o menu e o resumo reaproveitam a leitura de faixas na
mesma requisição para a mesma lista de perfis. Uma nova requisição volta a
verificar a sessão e a permissão de progresso.

No Kids, conferir o caminho Aprender → Matemática Olímpica da Faísca → aula 2.
O curso e a aula iniciam as leituras independentes junto com a moldura.
O player importa as atividades interativas sob demanda. Em uma parte que exige
assistir primeiro, o início do vídeo já pode carregar a prática sob o aviso.
Pausar e retomar conserva o que está montado. A exigência de vídeo e a
conferência das respostas continuam no servidor. Na primeira prática há quatro
pedras no lago e duas no carrinho. Todas têm o mesmo cinza, inclusive ao mudar
de lugar. A dica distingue o grupo pelo contorno.

Para homologar uma família antiga, usar uma vaga de assinatura realmente
atribuída ao perfil, com catálogo digital familiar vigente. Conferir lista,
curso e aula, inclusive curso exclusivo do Kids. Jornada sem catálogo cobre
somente o curso compartilhado. Cortesia de curso continua individual. Verificar
a recusa para outro perfil, outra família, fonte revogada e vaga vencida ou
encerrada. A assinatura familiar não abre o destino Escola. O ajuste não
requer nova licença, alteração de preço ou migração.

### Abertura e recuperação da prática na aula 2

Medir em contexto novo o toque em Continuar até os controles habilitados da
aula, separando a retomada, o vídeo e a prática. Verificar na rede que entrar
na aula de vídeo não baixa os editores do Estúdio, Pinta e Molda. Abrir também
uma parte de cada ferramenta, conferir o conteúdo do professor e reabrir o
rascunho. A leitura atual do progresso da conta continua obrigatória.

Em QA, durante o último movimento das pedras, devolver duas respostas HTTP 503
com código `LEARNING_IDENTITY_UNAVAILABLE` apenas no navegador de teste. Esperar
uma única repetição automática. Recarregar a página, voltar à prática e usar
**Tentar salvar novamente**. A mesma jogada deve receber a confirmação real do
servidor com o mesmo ID e permitir o próximo caso. Negativas 401 e 403 não
devem disparar repetição automática. Alterar a jogada inicia outra tentativa.
Em uma jogada que já pede conferência, sem rascunho anterior em voo, deve
haver apenas o envio da tentativa, sem gravar o mesmo toque em separado.
