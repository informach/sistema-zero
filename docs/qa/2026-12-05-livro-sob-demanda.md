# Livro: renderização sob demanda

Hipótese da investigação de desempenho: o desenho contínuo do livro parado compete com
pdf.js e com o Estúdio, especialmente em renderização por software. O Edge/Windows remoto
confirmou páginas seguintes com rasterização entre 3,7 e 6,2 segundos, mas isso sozinho não
prova causalidade. Comparar as duas políticas no mesmo runner antes de promover.

A candidata usa o frameloop sob demanda do R3F. Mantém a dobra e a centralização com damping,
solicitando quadros até atingir repouso; a flutuação fica limitada à abertura e às viradas.
Limita o delta após inatividade para não saltar a animação. Mapas de textura invalidam o canvas;
OrbitControls do Drei já solicita os quadros de arraste e damping. Luz, densidade, resolução,
janela de páginas, marca d'água e regras de acesso permanecem iguais.

Prova remota: três pares intercalados por escala Windows (1 e 1,5), primeira textura,
janela inicial, contador de quadros parados, virada, tela cheia com resolução exata e leitor.
Nenhum dado infantil, build ou navegador no computador local. Um contador que ficou ausente
não equivale a zero quadros. A promoção depende da qualificação completa e do CI; consultar
o registro canônico `2026-12-05-aulas-desempenho.md` para o estado de publicação.

No ensaio 47580947196, a escala 1 passou três pares: janela inicial 10.835→8.727 ms,
quadros em repouso 14/26/23→0/0/0; primeira textura praticamente igual (5.698→5.720 ms).
Na escala 1,5, as duas candidatas concluídas também pararam os quadros e mantiveram leitura,
virada e alta resolução. A terceira testemunha da versão publicada, fonte c2daf84abf, esgotou
o orçamento geral: uma espera de 1,2 s consumiu 22,5 s e uma ação de virar consumiu 31,2 s.
Isso é falha observada da versão anterior; não declarar a rodada inteira aprovada.

O ensaio seguinte conserva os mesmos limites de primeira textura, janela inicial, alta resolução,
capturas e orçamento geral. Preserva fases e falhas da testemunha publicada e continua os pares,
mesmo quando ela reproduz a lentidão. Exige três leituras completas da candidata por escala,
sem dispensar nenhuma falha da candidata. O manifesto registra separadamente saídas e políticas;
baseline incompleta não entra como leitura bem-sucedida nem fornece timing de fase inexistente.

Referência: [R3F — renderização sob demanda](https://docs.pmnd.rs/react-three-fiber/advanced/scaling-performance).
