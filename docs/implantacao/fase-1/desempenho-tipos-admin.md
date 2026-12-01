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
