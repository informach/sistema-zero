# Validação do pacote integral sem Jornada

F49. A prova SQL da renovação familiar em97a99d8262/48757962983/job149890182930 não alcançou
o store: a cotação de todos os seis cenários novos foi recusada com «Plano familiar exige a
Jornada». Os19 casos anuais existentes passaram. Esse resultado não qualifica o store novo.

A validação central FamilyOfferBenefitsSchema ainda exigia journey=true para capacidade
familiar, mesmo com digitalCatalog=true. Isso contradizia o catálogo integral já reconhecido
pela entrega e a substituição da Jornada pelas faixas. A correção aceita a cobertura digital
atual ou a histórica, mantendo as demais exigências do pacote completo.

Regressão dirigida antes da correção:1 falha/1 asserção em632ms, cinco casos filtrados.
A fixture tinha capacidade2, catálogo digital, comunidade, ferramentas e jogo; jornada=false.
A mesma prova confere que capacidade sem cobertura permanece inválida e o documento histórico
continua aceito. A alteração não reintroduz recursos, não reescreve snapshots nem muda preços.

Não ativar as ofertas ou as flags comerciais durante a implantação. Os leitores que validam
benefícios precisam receber a correção antes de aceitar novos registros sem Jornada. A revisão
editorial das ofertas continua obrigatória; nenhum aceite foi fabricado. Sem migration.
