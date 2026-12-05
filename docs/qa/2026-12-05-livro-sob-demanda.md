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
não equivale a zero quadros. Ainda falta qualificar esta candidata; não está em produção.

Referência: [R3F — renderização sob demanda](https://docs.pmnd.rs/react-three-fiber/advanced/scaling-performance).
