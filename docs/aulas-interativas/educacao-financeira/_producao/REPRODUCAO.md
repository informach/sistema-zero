# Construção e cadastro do preparatório

As fontes de autoria ficam nas pastas de cada faixa, em `roteiros/curso.json`, `bibliotecas/*.json` e `avaliacao/*.json`. Os caminhos são resolvidos a partir do repositório. Downloads não é dependência de construção. O PDF e o guia originalmente fornecidos permanecem identificados no inventário da pesquisa.

## Materiais

A [orientação de linguagem](../orientacoes/09-Linguagem-e-conversa.md) vale para toda a entrega. A revisão deve manter o tom de conversa, adaptar a linguagem a cada perfil e retirar travessões. `fontes-editoriais/revisar_linguagem.py` aplica as decisões editoriais registradas; sem `--apply`, confere os arquivos finais, incluindo o texto dos PDF e Word. O workflow faz essa conferência depois da renderização. A ausência dessa pontuação não substitui a leitura editorial.

O workflow `.github/workflows/olitef-review.yml` instala as fontes, Chromium e LibreOffice em runner remoto, constrói HTML/PDF/Word, renderiza os documentos e verifica os rodapés. Seus artefatos contêm os derivados e a evidência. A raiz de construção pode ser definida por `SZ_FINANCE_BUILD_DIR`; a raiz do checkout por `SZ_FINANCE_REPO`; o Chromium por `SZ_CHROMIUM`.

Sequência do gerador `fontes-editoriais/construir.py`: `preparar`, `derivados`, renderização com `renderizar_visual.py`, `documentos`, conversão dos Word com LibreOffice, conferências e `distribuir`. Os scripts de conferência não devem ser omitidos quando houver nova geração.

Os manifestos nativos são produzidos por `preparar-laboratorios.ts` e `fontes-editoriais/nativo.py`; `verificar-nativo.ts` usa os schemas, a projeção do aluno e o avaliador reais. Ilustrações importadas são primitivas gráficas limitadas; não executam SVG ou HTML arbitrário. As soluções continuam privadas.

## Staging

`cadastrar-staging.ts` usa o operador real verificado no arquivo privado `.cache/olitef/operador.json`, revalida sua autoridade e só aceita o ambiente staging. As ações `probe`, `area`, `courses` e `libraries` utilizam APIs oficiais. Recibos por curso/lote permitem retomada; conflito editorial exige exame, sem substituição silenciosa. Não há ação de publicação nesse operador.

Se o SSH estiver indisponível, `cadastro-autenticado.py libraries|previews|tracks|materials|audit` retoma pelos BFFs do Admin, na sessão real aberta pela equipe em Chrome com CDP local (`SZ_ADMIN_CDP`). A identidade deve coincidir com o operador verificado; os BFFs continuam validando assinatura, papel e autoridade. Nenhuma credencial vai ao repositório. O script respeita `Retry-After` nas respostas 429. `cadastrar-staging.ts upload-media` prepara os recibos privados de mídia para a ação `materials`, usando o mesmo adaptador que confere os bytes do R2.

Para uma correção de autoria já importada, `refresh-libraries` exige a lista explícita de caminhos em `.cache/olitef/changed-manifests.txt`, limitada aos arquivos do catálogo. Cada arquivo passa por nova prévia e comparação; conflitos continuam bloqueados. `refresh-previews` renova as prévias dos rascunhos atualizados e conserva os demais recibos. `catalogue-audit` relê quantidades, estados das bibliotecas e vínculos das trilhas.

Cursos importados conservam vídeos planejados. Apostilas não se tornam aulas em texto. Em produção, a publicação exige revisão independente. No ambiente identificado de staging, o serviço permite a aprovação do próprio autor para homologação, com a identidade real registrada. Uma trilha em rascunho pode planejar bibliotecas; a publicação revalida a disponibilidade, a faixa e o suporte do aplicativo. Contas adultas ainda não executam as bibliotecas infantis: o planejamento dos percursos de responsáveis e educadores não altera essa restrição.

## Limites de evidência

As contagens de passos não equivalem a questões independentes. Conferência de cálculo e renderização não comprova aprendizagem, nem promete acerto integral em prova futura. O registro remoto e o teste de interface são evidências distintas da validade dos arquivos. Os Anos Iniciais mantêm explicitada a diferença entre a estrutura oficial confirmada e o detalhamento adaptado.

Antes de conferir a publicação, atualize os recibos dos manifestos vigentes e rode novamente `catalogue-audit`. A leitura usa o slug e compara as atividades ativas dos jogos do Básico e Intermediário com os identificadores dos recibos e os títulos dos manifestos. No Básico que preserva as 16 entradas antigas, o Admin deve mostrar 9 de 25. Em uma biblioteca criada sem o histórico, 9 de 9. Para testar a contagem localmente, rode `python3 -m unittest test_contagem_publicacao` nesta pasta.
