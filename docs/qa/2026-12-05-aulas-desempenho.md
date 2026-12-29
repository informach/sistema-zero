# Desempenho das aulas — entrega de 05/12/2026

## Segunda entrega — fonte e execução atuais

[PR 333](https://github.com/informach/sistema-zero/pull/333), fonte de main
`1425773742b0b7d21ace6f3e4cbb95f06803ac14`. A árvore é idêntica à candidata
`8f64ea6e841155f4d9b8e4576c91c82f5923920e`, aprovada no CI completo
[47582687355](https://github.com/informach/sistema-zero/actions/runs/47582687355) e no plano
[47582687363](https://github.com/informach/sistema-zero/actions/runs/47582687363).

### Primeira verificação 3D

Dois processos Chromium isolados somente no clássico sem captura com navegação 3D, que já
usa a máquina de quatro núcleos. Cada objetivo mantém contexto novo, passos, relógios, viewport
e resultados na ordem original. O 3D sem navegação continua sequencial no executor menor;
capturas, Pro e 2D mantêm sua política. Inicializações sequenciais e `finally` fecham processos
e contextos pertencentes ao pedido. Não há implementação antiga paralela nem flag de público.

[47580191294](https://github.com/informach/sistema-zero/actions/runs/47580191294): imagem exata
da fonte `022d9ad5176310d3c4c6afeb21731a65276312fd`, 20 programas corretos, três renomeados e
nove controles negativos, sem erros genéricos. Quatro pares intercalados: mediana
**45.198 → 29.887,5 ms**. Vinte candidatas: mediana **30.033,5 ms**, p95 por posto **30.353 ms**,
máximo **30.364 ms**, pico **548.077.568 bytes** sob limite de 3 GiB. O contrato de 3D sem captura
com um núcleo também passou, junto com segurança, imagem e Three.

[47586937002](https://github.com/informach/sistema-zero/actions/runs/47586937002): outras doze
execuções da mesma imagem, seis por política, com os projetos oficiais de Moedas 3D e Ilha normal
e personalizada. Todos os objetivos nativos aprovados: Ilha 7/7, Ilha personalizada 7/7 e Moedas
3D 3/3 em ambas as repetições de cada política. As primeiras verificações do Jeffrey são 2D;
não confundir o resultado sintético de Moedas 3D com o tempo de sua aula.

### Livro parado e interação

O livro passa a desenhar sob demanda. A dobra e a centralização pedem quadros até o repouso;
a flutuação fica limitada à abertura e às viradas. Texturas novas invalidam o canvas, e os
controles do Drei fazem isso no arraste. O primeiro quadro da mudança limita o delta para não
saltar a animação após inatividade; os seguintes conservam o tempo real do damping. A resolução,
a janela de páginas, a marca d'água e as opções de leitura continuam vigentes.

[47582682205](https://github.com/informach/sistema-zero/actions/runs/47582682205), Edge/Windows
158, duas escalas, três pares intercalados por escala: **6/6 leituras completas da candidata**,
com **zero quadros do livro em repouso**, virada, leitor e tela cheia nas resoluções exatas.
Cinco testemunhas antigas concluíram; uma reproduziu lentidão na virada e ficou registrada como
falha, sem dispensar falhas da candidata ou ampliar limites. O manifesto separa as políticas.

| Escala Windows simulada | Mediana da janela inicial anterior | Candidata |
| --- | ---: | ---: |
| 1 | 8.157 ms | 7.849 ms |
| 1,5 | 11.196 ms | 8.683 ms |

As fases iniciais concluídas foram medidas inclusive na testemunha que falhou mais tarde.
A primeira textura ficou praticamente igual; o ganho principal comprovado é retirar trabalho
contínuo da leitura parada. Não converter contagem de quadros em percentual de CPU nem estes
tempos em promessa sobre os aparelhos e redes das famílias.

[47584295043](https://github.com/informach/sistema-zero/actions/runs/47584295043): dois componentes
conferidos byte a byte contra a candidata antes da instrumentação remota. A câmera mudou no
arraste, o brilho mudou as duas luzes reais e a virada voltou a alterar os bones depois de
retornar do leitor. Imagens inline e em tela cheia também foram inspecionadas. Instrumentação
de textura, câmera, luzes e quadros permanece apenas no teste remoto.

### Runtime publicado e aceite real

- Staging: [47587767486](https://github.com/informach/sistema-zero/actions/runs/47587767486),
  Worker `8e78da5d-f517-4e36-a778-504443445814`, 100% do tráfego.
- Produção: [47588590129](https://github.com/informach/sistema-zero/actions/runs/47588590129),
  Worker `19ab5cd7-d050-47c7-8026-8f2cbdc013fc`, 100% do tráfego.
- Mesma imagem imutável nas duas classes dos dois ambientes, rollout concluído, variáveis e
  bindings preservados: `sha256:69eeb5f8ff10b2219bf96c3fa008240a638bd258c555d63d5dd1dda4ff347847`.
  Image ID: `sha256:b75855ee73310d50a49cbe5914e91df7ed448b9339f22c8226eab4f5bb7f48bf`;
  fingerprint `230fbe2930a60b58b2e484be4dfe3088833a1e1b7d11123f3f977b9bda6bc449`.
- Credencial temporária removida e ausência conferida após cada ambiente. Refresh token não foi
  enviado ao GitHub; a renovação local foi feita pelo Wrangler oficial.
- Staging: projeto preservado e critérios nativos publicados, **5/5**, **35.260 ms**; antes,
  **72.579 ms** no mesmo ensaio de componente. Não equivale a aceite integral do aplicativo
  antigo de staging, que ainda depende da implantação da outra frente.

| Ensaio privilegiado pela rota normal de produção | Primeira entrega | Segunda entrega |
| --- | ---: | ---: |
| Jardim, primeira verificação, 6/6 | 50.705 ms | 31.637 ms |
| Jardim, repetição equivalente, 6/6 | 185 ms | 181 ms |
| Moedas 2D, primeira verificação, 9/9 | 29.214 ms | 29.304 ms |
| Moedas 2D, repetição equivalente, 9/9 | 328 ms | 231 ms |

Jardim às 00:43 UTC e Moedas às 00:43/00:47 UTC de 06/12 (ainda 05/12 em São Paulo). Mesma
criação preservada do Jardim; a repetição muda apenas a data de salvamento. Os testes não
substituíram projetos, não concederam progresso e não deram recompensas. São medições pontuais,
não percentis de alunos. O cache conserva a validação por pedido, os limites e o isolamento da
primeira entrega; uma mudança real do executável ainda exige nova execução.

### Aplicativos e integração

Onda [47589631694](https://github.com/informach/sistema-zero/actions/runs/47589631694),
**concluída**, Admin/Kids/Comunidade na fonte `1425773742…`. Conferência posterior no Railway:

| Aplicativo | Implantação ativa, SUCCESS | Predecessor, REMOVED |
| --- | --- | --- |
| Admin | `37edf99b-b8ed-46ba-bfa8-5ae360080fc1` | `99b87bd6-e8c0-4442-af8d-72c88db4ded7` |
| Kids | `892e9cd9-f59e-45b8-ae72-60288afb9f8b` | `de07f29e-f897-402f-af73-00270b269bdf` |
| Comunidade | `971ee0fe-2bb8-4236-8406-1cbb65c5baba` | `92fa3fc8-53c4-4b12-b2ad-df71546fd2fa` |

Manifesto `PRODUCTION_WAVE_PASSED`, CI/plano da mesma candidata e barreira de backend aprovados.
Members/Auth conservam a fonte `c2daf84abfe12b1d2a76958e01c0cf344b55c596` da primeira entrega;
não houve mudança de backend nesta onda. Os três aplicativos e o runtime foram atualizados;
não declarar que todos os serviços compartilham o mesmo SHA.

Código integrado às stagings local e remota, preservando outras frentes. Main é ancestral da
staging remota após `51b87d8aba`. Não copiar o fingerprint de main sobre a árvore combinada de
staging: ela contém mudanças de outras frentes e mantém sua própria impressão. O runtime
qualificado desta entrega é o de main; uma futura imagem com outras mudanças deve qualificar
a árvore correspondente antes de ser publicada.

### Limites e diagnóstico do CI

As primeiras verificações de **31,6 s (3D)** e **29,3 s (2D)** continuam caras. A meta de 15 s
permanece aberta, assim como p95 real, rede do aluno e abertura utilizável no aparelho relatado.
Não declarar toda a lentidão resolvida. Salvamento e perda de edições continuam adiados por
decisão da Helena; lentidão contribuir para sair antes de salvar permanece hipótese.

A candidata isolada da PR 332 não foi promovida: seu CI encontrou `KIDS_JOURNEY_CATALOG_BUSY`
no teste SQL de retenção de direitos. A PR 333 reúne a fonte final e aprovou novamente todos os
testes, inclusive essa prova SQL, na mesma tentativa do seu próprio CI. Não houve dispensa de
check, redução de asserção nem alteração da proteção NOWAIT. O diagnóstico separado
[47585855072](https://github.com/informach/sistema-zero/actions/runs/47585855072) executou
40 casos isolados sem reproduzir a falha; registrou manutenção automática no catálogo de um
banco descartável, mas não identificou o dono do lock da execução original. Se voltar a ocorrer,
investigar a posse do bloqueio; não desligar a proteção em produção para deixar o CI verde.


## Primeira entrega — histórico e evidências

As seções seguintes registram a primeira publicação. A política e as versões atuais são as
da segunda entrega acima; os tempos e versões antigos ficam preservados como comparação.

### Escopo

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
rasteriza com menor densidade. Capturas, Pro e 2D conservam a densidade anterior. As primeiras tentativas
de concorrência foram recusadas por alterar veredictos. A segunda entrega acima qualifica dois
processos isolados em uma faixa específica; não reabilita as variantes recusadas.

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
