# MP-34: ciclo de vida nativo do Jogo 2D, 04/12/2026

Estado: complemento da capacidade privada qualificado em 04/12/2026. Sem aceite da MP-34 inteira.

## Comportamento

O executor pode retirar um personagem compartilhado do desenho da partida sem destruir o objeto da criança. A pose deixa de ser protegida nesse encerramento, mas o personagem retirado continua oculto até uma nova ligação explícita ou o descarte do executor. Os métodos antigos de uma ligação não afetam uma nova ligação do mesmo objeto. O limite continua sendo 128 ligações ativas.

A câmera da participação lê o centro da pose confirmada do vínculo nativo selecionado. A câmera local do projeto conserva sua intenção, inclusive alterações feitas enquanto o anfitrião acompanha o personagem. Ao soltar a câmera, destruir ou retirar o alvo, reiniciar ou descartar a execução, o motor encerra o acompanhamento correspondente. Soltar uma seleção antiga não encerra uma seleção mais recente. O reinício continua aplicando o reset de câmera previsto pelo próprio motor.

A câmera e a retirada do desenho são implementadas dentro do motor. Não se chama a câmera a cada quadro para sobrescrever o projeto, não se corrige a pose depois da física e não se transforma o script autoral. A retirada é conferida no ponto comum que pinta sprites, alcançando os grupos e o redesenho de imagens assíncronas. A API pública SZGame2D continua igual: retire e follow pertencem somente à porta privada do executor. A definição, a entidade, a geração e o jogador ainda precisam da ligação ao SDK, fora deste lote.

## Revisão

A primeira conferência tinha 23 provas focadas, tipos completos e nove casos reais de navegador aprovados. A revisão posterior encontrou uma falha: o reinício liberava a pose e a conferência de desenho tratava uma geração antiga como objeto comum. Um código autoral que conservasse a referência conseguia desenhar os dois personagens antigos de novo.

A prova nova reproduziu o defeito contra o candidato já qualificado: 23 casos aprovados e somente o novo caso reprovado, pintando três personagens em vez de um. Depois do descarte, a comparação era quatro em vez de dois. A correção retira os vínculos no reset e conserva a ocultação, sem reclassificar uma geração antiga como desenho local. Uma nova ligação continua exigindo o objeto criado na geração vigente. O caso de navegador repete essa conferência durante os cem reinícios de cada motor.

## Provas anteriores à correção da revisão

- O primeiro controle negativo passou antes da implementação: o motor anterior aprovava quinze casos e reprovava os seis novos, sem erro de importação.
- A árvore 3e4cbed37dacaf10c10458a96bffe5e078c924d2, run 47361213705, aprovou os 21 casos focados, 2.088 testes em 71 arquivos do Jogo 2D, os tipos completos do Estúdio e os oito geradores. Nove casos de navegador passaram nos três motores. O foco repetido não é somado como cobertura adicional.
- A conferência 252fed0e1258d5bd7436b9bb72f3a49d1a4fbfd3, run 47362301244, acrescentou as provas de destruição, grupos e acompanhamento nos reinícios: 23 casos focados e nove no navegador passaram. A comparação com os arquivos históricos reais comprovou o SHA-256 individual preservado: 8a9bccb260de8ffc03200e48c182cd2060c0540fcfbd0df5826d4df1e4162987.
- O controle da revisão b14e74cbac72a3c89aeedf0f16acef558043e781, run 47363238116, reproduziu a única falha nova antes de corrigir suas duas causas.

Esses resultados anteriores não são apresentados como qualificação da correção posterior.

## Prova do candidato revisado

A árvore `109311183a49606b5aa925eeb20d326c024579eb`, [run 47363681174](https://github.com/informach/sistema-zero/actions/runs/47363681174), passou integralmente:

- 24 provas focadas, incluindo o reinício com referências autorais conservadas.
- 2.091 testes do Jogo 2D em 71 arquivos, um processo por arquivo. O total inclui as 24 provas; o foco repetido não é somado.
- Tipos completos do Estúdio e oito conferências oficiais de arquivos gerados, sem aumento de orçamento.
- Nove casos reais de Canvas em Chromium, Firefox e WebKit, em 14,2 segundos. A câmera é conferida pelos pixels. Os cem reinícios de cada navegador tentam pintar a referência antiga e conferem que o acompanhamento foi solto. A ligação e a pose antigas são recusadas a cada ciclo.
- Controle contra os arquivos históricos reais: quinze casos aprovados e nove novos reprovados. Contra o candidato anterior já qualificado, o caso isolado do reinício reprova com o resultado antigo `[3,4]`. Cada troca é seguida da restauração e da comparação exata dos arquivos.
- Os digests do motor individual histórico e do candidato são iguais: `8a9bccb260de8ffc03200e48c182cd2060c0540fcfbd0df5826d4df1e4162987`.

As fontes de pacotes e scripts foram comparadas com o candidato qualificado antes do commit. O patch final é vazio, conferido pelo SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`; não foi aplicado um patch vazio. A declaração Pro foi regenerada oficialmente e importada no ensaio anterior: somente `runtimeDeclarations.generated.json`, patch SHA-256 `8e7fe024aef4570cd276ddc88bbbb4cb6b1e3b0bf57e99c0d09c01747d2cd651`. O candidato final já contém esses bytes e os geradores os conferem sem nova diferença.

O motor individual conserva seus bytes anteriores. A variante Multiplayer continua separada; nenhum método privado foi incluído no inventário da API da criança.

## Continuidade

Este lote não associa o sprite ao playerBinding do kernel, não instala o SDK na prévia, não implementa o módulo Python e não abre uma sala online. As seções 2 e 3 do plano dos vínculos nativos continuam abertas, assim como MP-30 à MP-38.

A conferência de pixels prova o desenho nativo do Canvas, não a integração com o editor, o kernel ou o servidor. Os cem reinícios conferem revogação, desenho e uma única tela; não qualificam memória. Não houve mudança comercial, catálogo, banco compartilhado ou deploy.
