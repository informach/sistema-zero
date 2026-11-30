# Certificados em produção — prioridade de 30/11/2026

A usuária priorizou a publicação do código de certificados. Depois da implantação, os dados serão ajustados **um curso por vez, em produção e staging**, conforme sua indicação. Não copiar configurações da staging nem publicar cursos automaticamente.

## Fonte e escopo

- Origem staging: b7ab9bbcfebf894cde5f20fba6b8c5a9cc9e6a60 e ea044b05450f25cd638137d27652288eb43d4128.
- Integração isolada parte da candidata CT03 7df4bdde26c57ab1e47dc51ff812861b38bdfdd7, que preserva main e campanhas.
- Carga horária de 1 a 200 horas no curso; novas emissões guardam a carga da emissão. Certificados anteriores sem carga gravada passam a apresentar a carga atual do curso.
- Empresa emissora e ministrante com formação/registro; PDF e validação seguem as edições do bloco, conforme decisão já registrada na staging.
- PDF v3 usa impressão da carga/configuração na chave do cache para refletir alterações posteriores sem servir permanentemente o PDF anterior.
- Leitores históricos permanecem compatíveis. A emissão e o PDF novos serão o caminho ativo único.

## Migração

A produção termina na migração 0176; a staging já contém 0177–0183 de outras frentes e 0184 do certificado. A promoção seletiva não pode importar esse journal ou snapshot completo.

Gerar com o script db:generate do Members **no GitHub**, sobre o schema da candidata e a linhagem 0176. Conferir que o SQL altera apenas courses.workload_hours, certificates_issued.workload_hours e os dois checks. Não editar SQL gerado manualmente.

A preparação remota 46496072067 gerou 0177_certificate_workload com SQL idêntico aos quatro ALTERs de certificados da staging. A migration customizada0176 já tinha aplicado pinta_recovery, mas não possuía snapshot; o metadado ausente foi reconstruído do0175 e do DDL0176, sem alterar SQL histórico. O snapshot177 difere somente nas duas colunas e dois checks do certificado. Tipos dos seis pacotes e contratos passaram em46495261326. [Recibo](../qa/certificados-2026-11-30/preparacao.json).

A geração seletiva cria uma divergência de numeração em relação à staging. Antes de integrar futuramente as migrações de outras frentes, reconciliar explicitamente journal, snapshots e timestamps: não reaplicar a carga horária nem permitir que migrações anteriores à marca d'água sejam silenciosamente ignoradas. Esta promoção não atualiza a branch staging nem seu banco.

A migração é aditiva: padrão 1 no curso e nulo na emissão histórica. Não preencher emissões antigas com um valor fixo, pois devem acompanhar o curso. Não apagar colunas ou dados para retornar uma aplicação.

## Qualificação e implantação

- [x] Localizar os dois commits e preservar a CT03 e as campanhas.
- [x] Integrar apenas os patches de certificados; preservar as implementações atuais nos conflitos.
- [x] Gerar e revisar migração/snapshot e aplicar o formato exato do GitHub.
- [x] Qualificar regras, formulário, PDF/cache, HTTP de emissão/importação e PostgreSQL real, incluindo linhas anteriores. Rodadas46495261326 e46496072067 aprovadas.
- [ ] Aprovar tipos, CI oficial integral e configuração na fonte final exata, além da qualificação CT03.
- [ ] Fazer merge protegido com prova fresca dos 19 gatilhos nativos desligados.
- [ ] Publicar pelo workflow canônico: Gateway; Members/Auth e Comunidade/Kids; Admin por último. Members novo e migração precisam estar disponíveis antes de promover conteúdos com workloadHours.
- [ ] Conferir fontes, saúde, retirada dos predecessores, rotas publicadas e recibos. Preservar Python ativo e Jornada.
- [ ] Atualizar os dois planos canônicos e registrar o resultado efetivamente observado.

Toda instalação, teste, geração, build e renderização roda no GitHub. A estação local serve somente para edição, Git e consultas leves. A aba original do Pinta permanece preservada.

## Depois do código: um curso por vez

1. Aguardar a usuária informar o curso, a carga, assinaturas, papéis, formação e registro.
2. Ler a situação atual correspondente em produção e staging antes de preparar a alteração.
3. Ajustar somente o curso indicado nos dois ambientes pelos fluxos de autoria existentes, preservando seus demais conteúdos e progresso.
4. Conferir o PDF e a validação, incluindo um certificado já emitido quando disponível. Registrar valores anteriores/aplicados e resultado, sem expor dados pessoais no recibo público.
5. Só depois seguir ao próximo curso indicado.

LG03 e a criação/publicação de aulas continuam na fase final. Arquipélago/LG10 permanece por último.
