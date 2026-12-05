# Desempenho das aulas — entrega de 05/12/2026

## Escopo

Objetivos de Jeffrey e Gamerzinho já publicados. Esta candidata acelera a continuidade após
verificação, reduz o custo gráfico da verificação 3D e o custo das texturas do livro inline.
Não muda conteúdo, mídias, critérios publicados, permissões ou projetos das crianças. Salvamento
foi adiado pela dona. A lentidão relatada ocorreu em outra máquina; limpeza local não é a correção.

## Navegação

A resposta já continha `sectionProgress`, mas a tela aguardava refresh. O recibo é aplicado à
revisão e sequência de partes atuais. Uma leitura nova durante a requisição não o descarta;
revisão/perfil diferentes o recusam. Leitura posterior continua autoritativa. A professora
continua controlando as partes ao vivo; não é criada uma regra nova de conclusão final.

Provas: testemunha inicial `47555074202`; corrida de leitura `47558071413` com 55/56 e uma falha
esperada; correção `47558162588`, 56/56. Testes e browser somente no GitHub.

## Executor

Mesmos passos, relógios e viewport CSS, uma cena por vez. Só o Jogo 3D clássico sem captura
rasteriza com menor densidade. Capturas, Pro e 2D conservam a densidade anterior. A tentativa de
concorrência foi recusada por alterar veredictos. Perfil inicial: ~54 s antes, ~46 s depois;
qualificação definitiva usa as duas imagens intercaladas no mesmo executor Linux.

Imagem e cenários: `47557821430`, fonte `7d9ffdaff7579d23ae6e58f0bd59876664cb2b04`.
O run foi aprovado: contratos reais Linux/Three, 20 execuções corretas, três com variável
renomeada e nove controles negativos. Mediana na mesma máquina: **53.123 → 49.327 ms**;
p95 das 20 candidatas: 49.844 ms. Os valores preliminares acima não são o resultado final da imagem. O caso `sem-guarda` mostrou uma limitação prévia do critério
`uma-vez` e não foi tratado como regressão introduzida pela otimização.

## Livro

Densidade inline 1024 px, até 1536 em retina; a alta resolução da leitura em tela cheia permanece.
Estimativa geométrica: 56% menos pixels base em tela comum e 44% em retina. Não equivale a essa
mesma redução de memória total ou de tempo da página.

`47557903093`: 18 leituras completas ao todo: seis por cenário, intercalando baseline e candidata
no mesmo computador remoto. Virada, páginas e tela cheia aprovadas nas três larguras/densidades simuladas.

| Cenário simulado | Mediana primeira textura anterior | Candidata |
| --- | ---: | ---: |
| 390 px / 1x | 6.318 ms | 5.828 ms |
| 1280 px / 1x | 9.553 ms | 9.592 ms |
| 1280 px / 2x | 6.155 ms | 6.178 ms |

Melhora observada no cenário estreito; desktop e retina sem ganho significativo de abertura.
Não são testes em aparelhos físicos, de rede das famílias ou percentis de toda a população.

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

## Pendências explícitas

CI completo da candidata final, integração do runtime/livro nas duas stagings, publicação,
recibos dos artefatos ativos e ensaios posteriores ainda precisam ser concluídos. Mesmo a redução
observada não atinge a meta de 15 s para verificação completa. Abertura do Estúdio e desempenho
em hardware real continuam sob medição; não declarar toda a lentidão resolvida por esta entrega.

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
sem procurar texto dentro de módulos codificados. A rodada final e a latência após publicar ainda
precisam ser confirmadas.

Baseline de produção às 20:01 UTC: o mesmo projeto preservado, alterando somente `updatedAt`,
levou **55.811 ms** e **50.242 ms**, com 6/6 objetivos nas duas chamadas. Rota normal publicada com
ator administrativo privilegiado: sem gravação de progresso, recompensas ou projeto da criança.
