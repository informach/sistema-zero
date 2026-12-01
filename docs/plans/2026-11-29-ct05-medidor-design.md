# CT05 — contagem canônica de texturas

A fila técnica autorizada exige corrigir a medida existente, sem outra página, renderer ou promessa de VRAM física. A LG09 demonstrou o defeito na fonte publicada: valores diretos do material omitem uniforms compilados do solo e alvos de sombra.

A correção mantém o percurso e o formato de recibo existente. Uma função serializável conta referências da cena, fundo/ambiente, materiais, uniforms compilados e alvos de sombra. Deduplica pelo handle realmente alocado no renderer; calcula um limite lógico conservador de quatro componentes por texel com tipo e cadeia de mipmaps. Tipos comprimidos/volumétricos, dimensões ausentes, ausência da introspecção ou divergência do contador do renderer deixam a cobertura incompleta. Não se interpreta um subtotal como zero aprovado.

O recibo acrescenta cobertura e quantidade contada. A rota valida os novos campos; recibos anteriores continuam legíveis, com cobertura desconhecida. A tabela passa a chamar o número de estimativa lógica ao final e só compara o orçamento quando a cobertura for completa. Não é medida de pico nem VRAM física, e não inclui overhead do driver.

Alternativas avaliadas: manter somente o censo QA deixaria a página publicada incorreta; somar somente uniforms não cobriria sombras e recursos internos. A integração da contagem com cobertura no caminho atual resolve a origem e mantém compatibilidade de leitura.

Implementação e qualificação: função canônica e regressões de uniforms/sombras/deduplicação/tipos/mipmaps/falta de cobertura; serialização da função na página; validação HTTP e contraprovas do aceite. Executar testes, formatação e tipos exclusivamente em GitHub Actions. Qualificar depois o caminho real, integrar e promover por PR e workflow canônicos. Nenhuma mudança de conteúdo, curso, política de acesso ou distribuição Python.
