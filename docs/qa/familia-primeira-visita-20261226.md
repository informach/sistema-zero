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
