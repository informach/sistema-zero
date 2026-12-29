"""Registro da revisão de 22/12/2026: a prática do avançado de finanças do Realizador (realizador-avancado-pratica.json).

Molde: docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_pratica_va_20261222.py.

1. "Prática extra" (quizVA, o "Outro cenário" do avançado do Realizador). As questões já eram do Realizador,
   mas algumas repetiam os números do laboratório do Arquiteto (R$ 1.000 dos jogos 18 e 44) ou o caso de
   outra faixa (o kit de R$ 95 e R$ 18 do básico 3.3; R$ 140 mil do básico 22.3 do Arquiteto), e várias
   lâmpadas davam a conta pronta ("Divida 1,155 por 1,10", "Multiplique o fator 1,01 por ele mesmo",
   "Atualize os R$ 400 duas vezes pelo fator 1,05"). A lâmpada aparece antes de acertar (botão Dica e
   "Tente de novo"): passa a dar a pista e o caminho, nunca a conta. Mesma pergunta, mesma resposta certa
   na mesma posição; as contas novas estão no comentário. Os números não repetem os laboratórios do
   Realizador (já na escala, realizador-laboratorios.ts), os do Visionário nem os casos novos.
2. Estudo (nativeRI dos jogos 8, 9 e 10): as perguntas eram as do "Outro cenário" do Visionário de antes da
   revisão, com os números do laboratório do Arquiteto (R$ 100 e R$ 200; R$ 130 e R$ 260; R$ 133,10 e
   R$ 266,20). Ganham capitais de adulto; o "why" (que só aparece depois) troca "1.2 e 0.8" pela vírgula.
   O 42 fica: R$ 900 mil e R$ 1 milhão são os limites da regra do FGC, como no SEM_ESCALA_AVANCADO.
As rotas (routesRI) e as falas da mostra de cinema (filmLines) não têm número de outra faixa e ficam.
Grava packages/member-shell/.../construtor-financeira/realizador-avancado-pratica.json (só o Realizador lê).
Idempotente. Uso, na raiz:
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_pratica_ra_20261222.py [--check]
"""
import json
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[5]
ARQ = RAIZ / 'packages/member-shell/src/components/activity-library/games/construtor-financeira/realizador-avancado-pratica.json'

# jogo: (começo do enunciado de antes, questão nova inteira)
# Formato: [enunciado, certa, errada, errada, por que (depois de acertar), lâmpada, unidade]; numéricas: certa
# é o número e as erradas são null.
QUESTOES = {
    # 189 + 54 = 243; 243 − 236 = 7.
    3: ('Um kit de R$ 108 inclui dois itens',
        ['Um kit de R$ 236 inclui dois itens de que você precisa. Separados, custam R$ 189 e R$ 54, sem frete. Até quanto pode custar o frete do kit para empatar?',
         7, None, None, 'Os dois itens custam R$ 243. Com R$ 7 de frete, o kit custa o mesmo.',
         'Some os preços avulsos e compare com o preço do kit.', 'R$']),
    # Só a lâmpada: dizia a conta (R$ 60 ÷ R$ 240).
    8: ('Um curso de R$ 300 ficou 20% mais barato.',
        ['Um curso de R$ 300 ficou 20% mais barato. Qual aumento percentual sobre o novo preço o faria voltar ao valor inicial?',
         25, None, None, 'O preço caiu para R$ 240. Para recuperar R$ 60, o aumento precisa ser de 25% sobre R$ 240.',
         'A alta de volta parte do preço já com desconto. Compare o que falta com esse preço.', '%']),
    # 8% × 1,05 = 8,4%; 6.000 × 8,4% = 504.
    18: ('Um saldo de R$ 1.000 rende 105%',
         ['Um saldo de R$ 6.000 rende 105% de uma referência de 8% no período, em uma aproximação linear sem custos. Quanto rende em reais?',
          504, None, None, 'A taxa simulada é 8,4%. O ganho bruto é R$ 504. O saldo final é R$ 6.504.',
          'Primeiro ache a taxa do contrato sobre a referência. Depois aplique essa taxa ao capital.', 'R$']),
    # 155 mil + 120 mil = 275 mil; 275 − 250 = 25 mil.
    22: ('No mesmo conglomerado, uma pessoa tem dois créditos elegíveis de R$ 140 mil',
         ['No mesmo conglomerado, uma pessoa tem dois créditos elegíveis de R$ 155 mil e R$ 120 mil, já com juros. Com limite de R$ 250 mil e margem global suficiente, quanto fica fora da cobertura?',
          25000, None, None, 'São R$ 275 mil somados. R$ 25 mil ultrapassam o teto desse conglomerado.',
          'Some os saldos antes de aplicar o teto. Responda em reais.', 'R$']),
    # Só a lâmpada: dizia a conta (1,155 ÷ 1,10).
    25: ('Seu saldo líquido cresceu 15,5%',
         ['Seu saldo líquido cresceu 15,5% e a cesta encareceu 10%. Qual foi o ganho real percentual?',
          5, None, None, 'A razão é 1,05. Você pode comprar 5% mais cestas.',
          'Compare o crescimento do saldo com o da cesta em fatores, não por subtração.', '%']),
    # Só a lâmpada: dizia a conta (R$ 400 × 1,05 × 1,05).
    26: ('Uma proposta paga R$ 400 hoje.',
         ['Uma proposta paga R$ 400 hoje. Outra paga em dois meses. A 5% ao mês com capitalização composta, qual valor futuro equivale ao de hoje?',
          441, None, None, 'R$ 400 passam a R$ 420 no primeiro mês e a R$ 441 no segundo.',
          'Leve os R$ 400 de hoje até a data do outro pagamento, um mês de cada vez.', 'R$']),
    # Só a lâmpada: dizia a conta (0,90 × 10%).
    30: ('Uma aplicação acompanha 90% de uma referência.',
         ['Uma aplicação acompanha 90% de uma referência. A referência foi de 10% no período. Na aproximação linear, qual taxa bruta resulta?',
          9, None, None, 'Noventa por cento de 10% correspondem a 9%, antes de custos e impostos.',
          'O percentual do contrato vale sobre a referência, não sobre o capital.', '%']),
    # Só a lâmpada: dizia a conta (1,01 × 1,01 − 1).
    41: ('Uma taxa de 1% ao mês é capitalizada por dois meses.',
         ['Uma taxa de 1% ao mês é capitalizada por dois meses. Qual o percentual acumulado?',
          2.01, None, None, 'O fator é 1,0201. No segundo mês, os juros incidem também sobre os juros anteriores.',
          'Nos juros compostos, o segundo mês rende também sobre os juros do primeiro.', '%']),
    # 3.000 × 1,1² = 3.630; simples 3.000 + 2 × 300 = 3.600; diferença 30.
    44: ('R$ 1.000 rendem 10% ao mês durante dois meses.',
         ['R$ 3.000 rendem 10% ao mês durante dois meses. Qual a diferença em reais entre os montantes com juros compostos e simples?',
          30, None, None, 'O regime composto resulta em R$ 3.630. O simples, em R$ 3.600. A diferença é R$ 30.',
          'Calcule os dois montantes mês a mês e compare.', 'R$']),
    # Só a lâmpada: montava a conta (R$ 20 sobre R$ 80).
    48: ('Uma carteira cai 20%.',
         ['Uma carteira cai 20%. Qual alta percentual sobre o novo saldo é necessária para retornar ao valor anterior?',
          25, None, None, 'Recuperar R$ 20 sobre R$ 80 exige alta de 25%.',
          'A alta de volta parte do saldo depois da queda, que é menor que o de antes.', '%']),
}

POR_QUE_FATORES = 'Use os fatores 1,2 e 0,8. As bases das duas mudanças são diferentes.'
CAMINHO_INVERSO = 'Faça o caminho inverso: divida o montante pelo fator total correspondente ao regime e ao prazo.'
# jogo: [(começo de antes, enunciado novo, resposta, why)] para as duas perguntas do estudo.
ESTUDO = {
    # 1.800 × 1,2 = 2.160; × 0,8 = 1.728. 3.600 × 1,2 = 4.320; × 0,8 = 3.456.
    8: [('Um item de R$ 100,00 aumenta 20%',
         'Uma TV de R$ 1.800,00 aumenta 20% e depois recebe 20% de desconto sobre o novo preço. Quanto custa ao final?',
         1728, POR_QUE_FATORES),
        ('Um item de R$ 200,00 aumenta 20%',
         'Um conjunto de sofá de R$ 3.600,00 aumenta 20% e depois recebe 20% de desconto sobre o novo preço. Quanto custa ao final?',
         3456, POR_QUE_FATORES)],
    # 3.500 × 1,30 = 4.550. 7.000 × 1,30 = 9.100.
    9: [('Um capital chegou a R$ 130,00',
         'Um capital chegou a R$ 4.550,00 após 3 períodos de 10%, em regime simples. Sem outros movimentos, qual era o capital inicial?',
         3500, CAMINHO_INVERSO),
        ('Um capital chegou a R$ 260,00',
         'Um capital chegou a R$ 9.100,00 após 3 períodos de 10%, em regime simples. Sem outros movimentos, qual era o capital inicial?',
         7000, CAMINHO_INVERSO)],
    # 4.000 × 1,331 = 5.324. 8.000 × 1,331 = 10.648.
    10: [('Um capital chegou a R$ 133,10',
          'Um capital chegou a R$ 5.324,00 após 3 períodos de 10%, em regime composto. Sem outros movimentos, qual era o capital inicial?',
          4000, CAMINHO_INVERSO),
         ('Um capital chegou a R$ 266,20',
          'Um capital chegou a R$ 10.648,00 após 3 períodos de 10%, em regime composto. Sem outros movimentos, qual era o capital inicial?',
          8000, CAMINHO_INVERSO)],
}

atual = json.loads(ARQ.read_text(encoding='utf-8'))
assert len(atual['quizVA']) == 48 and len(atual['nativeRI']) == 48
novo = json.loads(json.dumps(atual))
for jogo, (antes, questao) in QUESTOES.items():
    agora = atual['quizVA'][jogo - 1]
    if agora != questao and not str(agora[0]).startswith(antes):
        raise SystemExit(f'quizVA {jogo}: esperava "{antes}…", achei "{agora[0]}"')
    if agora[1:4] != questao[1:4] and not isinstance(questao[1], (int, float)):
        raise SystemExit(f'quizVA {jogo}: as alternativas mudaram de lugar')
    novo['quizVA'][jogo - 1] = questao
for jogo, perguntas in ESTUDO.items():
    for k, (antes, q, a, why) in enumerate(perguntas):
        item = novo['nativeRI'][jogo - 1][k]
        if item['q'] != q and not item['q'].startswith(antes):
            raise SystemExit(f'nativeRI {jogo}.{k}: esperava "{antes}…", achei "{item["q"]}"')
        item['q'], item['a'], item['why'] = q, a, why
if '--check' in sys.argv:
    if novo != atual:
        print('realizador-avancado-pratica.json fora do registro.')
        raise SystemExit(1)
    print('Prática do avançado do Realizador em dia.')
    raise SystemExit(0)
if novo != atual:
    ARQ.write_text(json.dumps(novo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
    if not biome.exists():
        biome = RAIZ / 'node_modules/.bin/biome'
    if biome.exists():
        subprocess.run([str(biome), 'format', '--write', ARQ.relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True,
                       capture_output=True, shell=sys.platform == 'win32')
    print(f'{len(QUESTOES)} questões e {sum(len(v) for v in ESTUDO.values())} perguntas do estudo gravadas.')
else:
    print('Já aplicado.')
