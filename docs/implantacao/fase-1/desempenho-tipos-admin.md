# Checagem de tipos do Admin — evidência e comparação

Baseline: run46755483926/SHA1fcc90f29. Identidade, aprendizagem e financeiro
passaram. Interfaces compilou member-shell (~229s), community (~224s), Kids
(~241s), depois Admin atingiu heap8GB e abortou (GC~8138MB vivos, sinalSIGABRT).
Não é falha de SQL: os sete jobs SQL desse SHA passaram. Não aumentar heap nem
suprimir checagem para mascarar a falha.

Primeira hipótese a medir: a exportação dos validadores Admin expõe ao genérico
do BFF toda a AST Zod aninhada do preflight/operação/finalização. Isolar o tipo
público em z.ZodType<DTO> preserva os mesmos validadores e dados; anotações são
apagadas em runtime. Tipos explícitos são verificados por atribuição, sem cast.
Uma mudança de inferência por commit; comparar o novo CI antes de afirmar ganho.

Prova de comportamento: mesmos testes AuthSQL4/30, HTTP143/592 e BFF5/31,
incluindo pausa, correlação, UUID canônico e recibo. Ordenação/aleatoriedade/
calendário não mudam. Nenhuma versão de contrato/DDL/autoridade/efeito muda.
Compilação pesada permanece somente no GitHub. Resultado de desempenho ainda
pendente: não declarar OOM resolvido sem ver o novo processo terminar.

Resultado medido: run46760528012/SHAd63cd8661 falhou novamente no Admin
(~310s, GC8157MB vivos, SIGABRT). Outros três grupos passaram. A anotação
isolada não resolveu o esgotamento; não serve como evidência de melhoria.
Próxima investigação deve localizar a expansão de tipos do consumidor Admin
com evidência do compilador. Não aumentar heap nem transformar falha em skip.

## Rastreio e segunda hipótese

Retorno46766925219/e501: Admin terminou sem OOM também na lane conjunta.
Interfaces falhou em fixtures de headers/recibo e testes Kids de cenas retiradas
pela outra frente. Esses resíduos foram ajustados pela coordenação; ver
integracao-testes-cenas-retiradas.md. Não atribuir essas falhas à memória nem
declarar o grupo inteiro verde antes do novo CI.

Run46765276643/SHA37d4dc429 compilou Admin inteiro com generateTrace,
extendedDiagnostics, Node24 e heap8GB: SIGABRT em319.40s, RSS8721400KB.
O trace parcial tem90788 eventos/21.6MB. O arquivo com maior check completo é
`admin/.../adult-removal/route.ts`:63.422s. Suas quatro chamadas checked<T>
concentram12.557s,13.793s,17.556s e19.509s. A análise de trace segue a
[documentação oficial do TypeScript](https://github.com/microsoft/TypeScript/wiki/Performance).

Resolução local pelo createRequire de cada workspace confirmou Admin4.5.4,
Core/member-shell4.3.6. O helper exige ZodType da instalação4.5.4 e recebe
validadores da4.3.6, criando comparação estrutural de tipos recursivos de
versões distintas. A anotação d63 não remove essa fronteira. Inspeção
independente confirma a hipótese; os imports E2E dos backends são anteriores
e permanecem na cobertura. O processo morrer em schema do Arquipélago é o
limite de memória acumulada, não prova de que esse arquivo causou o aumento.

Ajuste isolado: fixar Admin em4.3.6 como Core/member-shell. Lock conserva
todas as demais versões anteriores; a primeira resolução tentou atualizar
tipos Bun indiretamente, e essas alterações foram retiradas antes do commit.
Instalação frozen-lockfile passou com Admin/Core resolvendo a mesma instalação.
Mesmos testes BFF antes/depois: remoção5/31 e três wrappers isolados1/1 cada,
com suas assertions internas. Nenhum schema/DTO, ordenação, relógio, aleatoriedade
ou efeito de aplicação foi alterado. Nova medição remota mantém heap, escopo e
checks.

Resultado medido: run46766925294/SHAe5017b870 **passou**. Mesmo Node24,
heap8GB e programa Admin inteiro, inclusive E2E/backends. Check153.18s,
total162.40s, parede187.30s incluindo dump de tipos; RSS7034128KB e memória
TypeScript6807836K. O handler caiu de63.422s para0.02604s (~2435x nesse ponto).
RSS caiu19.35% em relação ao processo que abortou. Não comparar o tempo de
uma falha como conclusão válida anterior: baseline abortava em319.40s; agora
há conclusão exit0 com a mesma cobertura. Tipos de identidade/aprendizagem/
financeiro também passaram no workflow dirigido; interfaces globais ainda
precisam terminar. Browser46766925224 passou novamente. O CI global e a onda
de deploy continuam obrigatórios, sem cancelamento manual ou bypass.
