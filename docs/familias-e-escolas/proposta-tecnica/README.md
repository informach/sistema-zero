# Proposta técnica · Famílias, Escolas e Instituições

Adendo de 02/12/2026: o catálogo de bibliotecas é criado e ampliado pelo Sistema Zero no Admin, como o catálogo de cursos. Escolar e Autonomia e Convivência são exemplos, assim como Matemática, Português, Socioemocional e Questões bíblicas. ID estável, slug e metadados substituem qualquer lista fixa de temas; cada contratação identifica as bibliotecas cobertas.

Especificação proposta, versão 1.5, revisão comercial 7 e adendo de implantação por público, de 29/11/2026. Idioma: português. Uso interno.

Referência de código exclusiva: `origin/main`, commit `7fe1073a8f918782aa55369b885a5bfe5d4441fe`, consultado após atualização remota. Referência de produto: revisão 7 das apresentações e do guia de bibliotecas em `output/proposta-familias-escolas-2026-11-29/`, consolidando as orientações posteriores da direção.

Diretriz final da direção: construir o produto completo, sem entrega comercial limitada a piloto. A ordem de construção organiza dependências; a prontidão exige todos os fluxos previstos, conteúdo, automação fiscal e operação completos antes da liberação de cada público. A implantação ocorre em quatro fases: famílias independentes, instituições parceiras, escolas e consolidação/expansão; não exige todos os públicos antes da primeira liberação familiar. Essa diretriz prevalece sobre menções a piloto/emissão manual de transição na proposta comercial anterior.

Parceria familiar inclui Jornada e criação livre com condição de preço; Mural/Clube e atendimento seguem os vínculos. A Comunidade completa direta de R$97 tem Arquipélago Vagalume incluído; nas parcerias o jogo é avulso. Bibliotecas e oficinas são adicionais em ambos. Não reintroduzir as demais restrições do antigo Essencial. Encontro semanal não é obrigação da contratação familiar.

Base institucional paga por escola/instituição: todos os cursos publicados da Jornada, ferramentas dentro das aulas e Mural/Clube locais. Biblioteca completa, ferramentas livres, jogo e organização de oficinas são módulos independentes. Avatar e quarto são recursos nativos gratuitos em todos os acessos. Biblioteca inclui o catálogo contratado e as novas publicações durante a vigência, também para famílias; seis exemplos não são limite comercial.

Uma criança tem um perfil e pode ter vínculos simultâneos. Ajuda de atividade segue o responsável da origem; dúvida geral segue a instituição principal escolhida para o perfil. Sem vínculos, segue o Sistema Zero. Principal não transfere acesso a outros contextos nem altera o programa de preço da família. Denúncias protegidas, privacidade e financeiro têm canais próprios.

Adicionais têm direitos e períodos próprios. Arquipélago já incluído não exige compra duplicada. Pacote organizador institucional pressupõe licenças compatíveis dos alunos e da fonte; ingresso oficial Sistema Zero inclui uso local. Instituição seleciona e conduz; curso/atividade é criado e publicado pelo Sistema Zero. Presencial prioriza tablet com layout adaptativo; gravado/online priorizam computador.

Decisões posteriores: oficinas ao vivo, Arquipélago e Python não tiveram uso em produção, conforme informação da direção; nesses recursos substituir modelos/caminhos obsoletos sem compatibilidade artificial, protegendo dependências compartilhadas produtivas. Área dos responsáveis permanece no Kids `/pais`; `community` será portal institucional em F2 e escolar em F3, retirando aluno adulto após cumprir ou acordar direitos restantes. Bolsas SZ independem de instituição. Os quatro planos completos e a matriz estão em `docs/superpowers/plans/2026-11-29-implantacao-por-publico.md`.

Por orientação da direção, esta especificação não faz inventário, seleção nem plano de reaproveitamento da staging. Essa análise é uma etapa posterior da implementação. A presença de código na main não comprova o estado de um serviço ou banco em produção.

## Leitura

1. [Arquitetura, escopo e base verificada](01-arquitetura.md).
2. [Identidade, instituições e autorização](02-identidade-acessos.md).
3. [Bibliotecas, autoria, aprendizagem e projetos](03-bibliotecas-aprendizagem.md).
4. [Comércio, contratos, cobrança e fiscal](04-comercio-financeiro.md).
5. [APIs, eventos, interfaces e operação](05-integracao-operacao.md).
6. [Execução, migração, testes e critérios de liberação](06-entrega-qualidade.md).
7. [Matriz de requisitos e aceite](07-rastreabilidade.md).
8. [Contratos TypeScript propostos](contratos.ts).
9. [Oficinas institucionais presenciais e online](08-oficinas-institucionais.md).
10. [Tabela de preços, faixas e hipóteses de custo](09-precificacao.md).

O HTML navegável e o pacote para compartilhar são gerados por `gerar.py`. Os arquivos Markdown e `contratos.ts` são a fonte da especificação; não são código de produção. A matriz relaciona obrigações de produto, componentes, entregas e evidências de aceite.

## Como interpretar

**Base verificada** significa código encontrado no commit acima. **Decisão proposta** significa comportamento a construir. **Condição de liberação** significa prova exigida antes de vender ou ativar uma modalidade. Nenhuma estimativa substitui medição, homologação ou aceite editorial.

Não foram alterados aplicativos, banco, catálogo, contratos em vigor ou deploys. A aprovação deste documento, por si só, não ativa preços nem modifica assinaturas existentes.

Capacidade final institucional: presencial de até 40 e online classroom de até 40; pequeno grupo online de até 8 e lotação oficial seguem ofertas próprias. Classroom usa palco do professor, atividades individuais e participação por vez. Preços e custos por formato estão no capítulo09; qualificação de 40 alunos e até 4 educadores é gate completo, não piloto.

Regeneração e verificação: `python docs/familias-e-escolas/revisao-integrada/verificar.py`. Geradores individuais renderizam rascunhos; somente o comando integrado atualiza PDF, evidências e pacotes.
