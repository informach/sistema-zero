"""Reconstrói e confere somente as avaliações de Educação Financeira."""
import json
import subprocess
from argparse import ArgumentParser
from shutil import copyfile

from projeto import BASE, COMMON, REPO, TARGETS


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Confere os arquivos versionados.')
    parser.add_argument('--faixa', choices=sorted(TARGETS), help='Escreve ou confere só essa faixa.')
    args = parser.parse_args()
    check = args.check
    design = BASE/'autoria/design-repositorio.json'
    design.parent.mkdir(parents=True, exist_ok=True)
    copyfile(COMMON/'_producao'/design.name, design)

    from nativo import final_activity
    from portal_entrega import render_assessment, render_young_challenge
    from simulados import generate, young_challenge, write_json

    bancos = generate()
    young_challenge()
    out = BASE/'avaliacoes'
    generated = out/'repositorio'
    generated.mkdir(exist_ok=True)
    outputs = {}

    def register(source, destination):
        outputs[source] = destination

    young = json.loads((out/'faisca-desafio.json').read_text(encoding='utf-8'))
    for bank in [*bancos, young]:
        band = bank['ageBand']
        if args.faixa and band != args.faixa:
            continue
        folder = TARGETS[band]
        build = generated/band
        build.mkdir(exist_ok=True)
        assessment = folder/'avaliacao'
        if band == 'faisca':
            file = build/'desafio-final.html'
            render_young_challenge(out/'faisca-desafio.json', file)
            register(file, assessment/file.name)
            register(out/'faisca-desafio.json', assessment/'desafio-final.json')
            register(out/'faisca-desafio.elevenlabs.txt', folder/'vozes/desafio-final.elevenlabs.txt')
        else:
            render_assessment(out/f'{band}.json', build)
            register(out/f'{band}.json', assessment/'simulado.json')
            for name in ('simulado', 'correcao'):
                register(build/f'{name}.html', assessment/f'{name}.html')
                register(out/f'{band}-{name}.md', assessment/f'{name}.md')
            register(out/f'{band}-simulado.elevenlabs.txt', folder/'vozes/simulado.elevenlabs.txt')

        manifest = final_activity(bank)
        file = build/(manifest['key']+'-parte-01.biblioteca.json')
        write_json(file, manifest)
        register(file, folder.parent/'bibliotecas/educacao-financeira'/'importacao'/file.name)
    if args.faixa in (None, 'realizador'):
        register(out/'encaminhamento-realizador.json', TARGETS['realizador']/'avaliacao/configuracao.json')

    discrepancies = []
    for source, destination in outputs.items():
        data = source.read_bytes()
        if source.suffix == '.json':
            data = subprocess.run(
                [REPO/'node_modules/.bin/biome', 'format', '--stdin-file-path', destination.relative_to(REPO)],
                input=data, stdout=subprocess.PIPE, cwd=REPO, check=True,
            ).stdout
            if not data.strip():
                raise RuntimeError(f'JSON não formatado: {destination}')
        if check:
            if not destination.is_file() or data != destination.read_bytes():
                discrepancies.append(str(destination))
        else:
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(data)
    if discrepancies:
        raise SystemExit('Arquivos divergentes:\n'+'\n'.join(discrepancies))
    print(f'{len(bancos)} simulados, {sum(len(b["questions"]) for b in bancos)} questões, '
          f'{len(young["questions"])} situações da Faísca e {len(outputs)} arquivos conferidos.')


if __name__ == '__main__':
    main()
