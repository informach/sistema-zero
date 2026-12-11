# F53/F54: controles acessíveis nas telas estreitas

F53 foi reproduzido em b22b419c29, execução48786547226/job149989317219:
Apoios320 apresentou scrollWidth381/clientWidth282. As larguras fixas do ícone, legenda e
interruptor não cabiam na mesma linha. A grade responsiva preserva o interruptor e a legenda,
com duas linhas no celular; não esconde o excedente nem reduz a escala da interface.

690fc163d9/48789335824 passou navegador e os dois tipos. Entretanto, a inspeção das capturas
revelou F54: Meu personagem era recortado e os adesivos se sobrepunham. O scrollWidth do
documento não detectava o problema porque fx-hero esconde o excedente. A prova foi ampliada
para conferir os retângulos dos controles contra ancestrais com recorte e a interseção dos
adesivos. A execução7e00c28e00/48790341194/job150001458552 reprovou já em inicio-retomar/375:
Ouvir ocupava315–395px, além do herói16–359px. Conservar esse resultado negativo.

52ca844f5f corrige a origem: balões e ações permitem quebra de linha, conteúdo textual tem
largura mínima zero, botões respeitam o espaço disponível e a grade de adesivos calcula quantas
colunas de112px cabem com o espaçamento. O avatar também respeita a largura do contêiner.
Não foram removidas ações, ocultados controles nem usados zoom ou clipping para passar a prova.

Execução48791413995: browser150005169405 e tipos150005168673/150005169156 concluídos com
sucesso. Inclui a matriz anterior84 estados+21 trilhas, navegação real do player, foco/Escape da
celebração, contador compartilhado, Apoios320 e50 capturas Faísca em1440/1180/820/375/320.
Capturas de Meu espaço320, retomada375 e celebração320 foram inspecionadas; a imagem real do
mascote foi decodificada. O transporte dessa prova é controlado: não declara login, autorização
SQL nem funcionamento da candidata em staging. Essas verificações permanecem na entrega.

O CI oficial passou a executar também a matriz Faísca no passo existente da plataforma Kids e
preservar suas capturas. O workflow temporário é retirado antes dos quatro gates globais.
