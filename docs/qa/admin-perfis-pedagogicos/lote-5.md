# Lote 5 — fatos, origem e cobertura

Os salvamentos confirmados do Pensa, Molda, Estúdio e Pinta agora registram fatos operacionais no mesmo commit canônico que publica a criação. O Pinta inclui o protocolo causal e suas alterações com vários itens: metadados são conferidos com o gzip reservado e publicados em conjunto. Reenvio, conflito, reserva, prévia e falha não produzem um segundo evento. A leitura de metadados e de versões anteriores é feita uma vez por unidade causal.

Cada fato conserva namespace, sujeito e geração UTC6, versão do documento, edição do guia, apresentação, política, critérios e revisão do servidor quando disponíveis. A faixa cronológica e a faixa efetiva são campos distintos, capturados de um retrato válido no dia do evento. Falta de retrato atual é desconhecida; o leitor não reaplica a faixa de hoje ao passado. A sessão é representada somente por hash. Não são copiados textos, títulos, imagens ou código para os eventos.

Presença de conteúdo e mudança são fatos técnicos verificados pelos leitores nativos. Não atestam qualidade, aprendizagem ou autonomia. Formatos sem critério seguro permanecem desconhecidos. Instalações e versões de extensões vêm do projeto validado do Estúdio.

O backfill restrito a staging/test registra apenas versões realmente retidas do Pensa, preservando o instante original e a mesma chave idempotente do gravador atual. Não inventa faixa, sessão, política ou edição históricas. Usa paginação por chave e as travas de identidade; não recria perfil encerrado. A execução remota fica para depois das migrations e implantação.

Os indicadores antigos passam a exigir o vínculo canônico da aula, distinguindo adulto/criança e excluindo contas de teste por namespace e origem comprovada. A coorte comercial continua identificada como legado. Fato sem vínculo produz cobertura pendente e, quando afeta a ativação, resultado desconhecido. Muitas perguntas da mesma pessoa não atendem o piso de dez pessoas. Os tópicos também verificam a população real do complemento.

A exclusão do adulto apaga seus eventos e preserva a criança de UUID igual; a exclusão da criança faz o inverso. Políticas de exclusão foram versionadas e reconhecidas no qualificador de recibos, conservando aceitação de recibos históricos. A junção de perfis mantém o histórico no sujeito original e inclui as observações no cadastro de dependências das conversas.

Verificação local em 11/12/2026:

- 43 testes Core/BFF: identidade de evento, faixa do dia, documentos vazios/reais, provas do Pinta e portas canônicas.
- 132 testes de cobertura de exclusão, plano de junção e qualificação de recibos.
- 31 testes PostgreSQL de fontes, indicadores e exclusão adulta; 13 de exclusão infantil e criação canônica/aplicação. Reexecução após o agrupamento SQL: 30 testes de Pensa/Pinta/exclusão adulta; a suíte final do Pinta passou os 10 casos, incluindo múltiplos itens e digest incompatível.
- Tipos Core, Members, Member-shell e Admin passaram.
- Biome e diff sem erros. Migrations geradas 0324/0326; custom 0325 impede UPDATE dos fatos, permitindo exclusão de identidade.
