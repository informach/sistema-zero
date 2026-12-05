# Desempenho das aulas — entrega de 05/12/2026

## Escopo

Objetivos de Jeffrey e Gamerzinho já publicados. Esta candidata acelera a continuidade após
verificação, reduz o custo gráfico da verificação 3D e o custo das texturas do livro inline.
Não muda conteúdo, mídias, critérios publicados, permissões ou projetos das crianças. A investigação do salvamento
foi adiada por decisão da Helena. A lentidão relatada ocorreu em outra máquina; limpeza local não é a correção.

## Navegação

A resposta já continha `sectionProgress`, mas a tela aguardava refresh. O recibo é aplicado à
revisão e sequência de partes atuais. Uma leitura nova durante a requisição não o descarta;
revisão/perfil diferentes o recusam. Leitura posterior continua autoritativa. A professora
continua controlando as partes ao vivo; não é criada uma regra nova de conclusão final.

Provas: testemunha inicial `47555074202`; corrida de leitura `47558071413` com 55/56 e uma falha
esperada; correção `47558162588`, 56/56. Testes e browser somente no GitHub.

## Executor

Mesmos passos, relógios e viewport CSS; uma cena por vez no Jogo 3D. Só o clássico sem captura
rasteriza com menor densidade. Capturas, Pro e 2D conservam a densidade anterior. As tentativas
com dois/três mundos concorrentes foram recusadas por alterar veredictos.

Qualificação final: [47565222167](https://github.com/informach/sistema-zero/actions/runs/47565222167),
fonte `a7c1e20a4049f88c7b7f0e81f9d181afb0dca104`. Imagem aprovada nos contratos Linux/Three,
20 programas corretos, três com variável renomeada e nove controles negativos. A ordem dos
primeiros quatro pares foi alternada; os demais casos corretos são repetições da candidata.

- Quatro pares, mesma máquina remota: mediana anterior **48.028 ms**, candidata **44.851 ms**.
- Vinte candidatas corretas: mediana **44.654,5 ms**, p95 por posto **45.619 ms**, máximo **45.655 ms**.
- O caso `sem-guarda` passa também no executor anterior: limitação prévia do critério `uma-vez`,
  não uma regressão atribuída à otimização. Não alterar silenciosamente a régua.

## Livro

Densidade inline 1024 px, até 1536 em retina; a alta resolução da leitura em tela cheia permanece.
Estimativa geométrica: 56% menos pixels base em tela comum e 44% em retina. Não equivale a essa
mesma redução de memória total ou de tempo da página.

[47565736087](https://github.com/informach/sistema-zero/actions/runs/47565736087): 18 leituras
completas, seis por cenário (três por política), com ordem intercalada na mesma máquina remota.
Virada, leitor e tela cheia aprovados. A captura aguarda eventos novos das duas páginas visíveis
na largura exata de alta resolução; em retina são 3072 px. O orçamento global inclui capturas
na GPU por software; os limites de espera de primeira textura e alta resolução não foram ampliados.

| Cenário simulado | Mediana primeira textura anterior | Candidata |
| --- | ---: | ---: |
| 390 px / 1x | 6.397 ms | 5.892 ms |
| 1280 px / 1x | 6.299 ms | 5.788 ms |
| 1280 px / 2x | 10.388 ms | 9.449 ms |

As diferenças são desta amostra pequena; não estimam p95 nem comprovam o tempo de abertura em
aparelhos físicos ou na rede das famílias. A evidência principal de custo é a redução de pixels;
a leitura ampliada manteve sua resolução e foi inspecionada visualmente.

## Publicação e preservação operacional

O catálogo Python ativo foi lido antes da publicação: produção `c961f52c…`, staging `791b5c53…`.
Os valores declarados estavam antigos; a candidata alinha a fonte aos valores ativos, sem mudar
catálogo, release ou permissões. As versões e bindings anteriores ficam no recibo privado.

`Deploy runtime qualificado` exige main com PR/CI/plano aprovados, run de qualificação concluído,
fonte incluída em main, fingerprint da imagem igual ao da fonte e digest imutável. Carrega e envia
os bytes aprovados no GitHub, sem construir no computador local. Antes de mudar o Worker, confere
versão e variáveis ativas. Produção exige a versão de staging já observada e os dois aplicativos
com a mesma imagem qualificada. Confere rollout e preservação dos bindings após publicar.

Não repete automaticamente uma mutação cujo resultado seja desconhecido. Na falha, conferir
recibo/versões/imagens reais antes de retomar. Aquecer os executores 2D/3D e realizar ensaios
privilegiados sem gravação de progresso após cada ambiente; healthcheck sozinho não é aceite.
A credencial temporária de publicação é inserida somente para a operação e removida ao terminar.

## Publicação concluída e limites abertos

- [PR 331](https://github.com/informach/sistema-zero/pull/331), main
  `c2daf84abfe12b1d2a76958e01c0cf344b55c596`; CI completo do head final
  [47565720937](https://github.com/informach/sistema-zero/actions/runs/47565720937) e plano aprovados.
- Onda de produção [47571187667](https://github.com/informach/sistema-zero/actions/runs/47571187667):
  Members/Auth/Admin/Kids/Comunidade no mesmo SHA; predecessores retirados pelo controlador.
- Executor staging [47571208371](https://github.com/informach/sistema-zero/actions/runs/47571208371),
  versão `ff652ccd-33a5-46de-8ee2-cfb80636fe50`; produção
  [47572211744](https://github.com/informach/sistema-zero/actions/runs/47572211744), versão
  `1de71143-7c11-49ae-bca9-9b457274abd5`. Rollout verificado nas duas classes dos dois ambientes,
  configurações/bindings preservados; mesma imagem imutável `sha256:ae2920e65e0308b6e58d37371fab4b337186cdaaba6e9fb0718da58ded0205c7`.
- Credencial temporária do GitHub removida e ausência conferida. Recibos completos permanecem privados.
- Gamerzinho: rota normal publicada, com ator administrativo sem persistência, **6/6** nas duas
  chamadas. Jeffrey: mesma rota normal, **9/9**, 29.214 ms. Nenhum progresso/recompensa foi gravado
  pelos ensaios; projetos preservados não foram substituídos.
- Código integrado às stagings local e remota, preservando outras frentes. O backend de aplicativos
  ativo em staging ainda é `61c448e4…`: o ensaio privilegiado pela rota da aula respondeu 500
  (`ZodError`, string ausente) antes de executar. Conferência separada do componente, com o projeto
  preservado e as regras nativas publicadas de staging: **5/5**, 72.579 ms. Isso não equivale a aceite
  integral do novo leitor/frontend naquele ambiente; seu avanço depende do CI da staging.

A primeira verificação 3D publicada ainda levou **50.705 ms**, acima da meta de 15 s. Abertura do
Estúdio, timings de interação reais e desempenho em aparelhos das famílias continuam pendentes.
Esta entrega resolve a repetição indevida e publica reduções de custo; não declara toda a lentidão
resolvida. A investigação da perda de edições permanece adiada, sem causa atribuída à lentidão.

## Verificações repetidas do mesmo programa

O cache original incluía a data do salvamento. O teste `47560652532` mostrou documento de execução
idêntico com duas chamadas ao executor depois de mudar somente essa data. A candidata prepara e
valida o documento antes da consulta ao cache e usa esse executável, os objetivos e o perfil para
a identidade. A impressão é calculada antes da instrumentação do leitor, pelo mesmo compilador
e com os mesmos recursos e opções. A execução recebe a mesma cópia capturada e seu escopo
imprevisível próprio. Nenhum módulo codificado é alterado para o hash; não há lista de campos
de projeto ignorados.

O cache continua com TTL de dez minutos, teto de 200 entradas e sem capturas. Falhas continuam
fora do cache. Alteração de executável/regra, estado inválido ou outro perfil não recebem o
resultado anterior; verificações equivalentes em voo compartilham apenas a execução. Critérios
estáticos, autorização, revisão e persistência de evidência são conferidos para cada pedido.
A suíte cobre equivalência exata dos documentos simples e 3D oficiais, invalidação por código/regra,
recusa de estado inválido e identidade/execução da mesma cópia mesmo se o chamador editar durante
o preparo. A prova compara o documento com o compilador real e o escopo recebido pelo executor,
sem procurar texto dentro de módulos codificados. A suíte específica [47563923507](https://github.com/informach/sistema-zero/actions/runs/47563923507)
passou **25/25**; o CI completo aprovou novamente a fonte final.

Baseline de produção às 20:01 UTC: o mesmo projeto preservado, alterando somente `updatedAt`,
levou **55.811 ms** e **50.242 ms**, com 6/6 objetivos nas duas chamadas. Rota normal publicada com
ator administrativo privilegiado: sem gravação de progresso, recompensas ou projeto da criança.

Após a publicação, às 21:46 UTC, o mesmo projeto e as mesmas regras deram **6/6** em **50.705 ms**
e **185 ms**, alterando apenas `updatedAt` na segunda chamada. Antes: **55.811 ms** e **50.242 ms**.
São duas medições privilegiadas sem escrita de progresso, não percentis de alunos nem SLA de aparelhos.
O cache conserva TTL de dez minutos, teto de 200 resultados, isolamento por perfil e invalidação
por executável/regras; uma edição real ainda exige nova execução. A navegação usa a confirmação
persistida sem aguardar uma segunda leitura da página.

A repetição equivalente do projeto do Jeffrey também foi conferida às 21:51 UTC: **328 ms**, **9/9**,
com a mesma evidência e alteração apenas de `updatedAt`. A primeira chamada 2D foi **29.214 ms**;
esta primeira execução também continua cara. O ganho de reaproveitamento foi medido nas duas
crianças, sem equivaler a um limite universal de resposta da plataforma.
