"""Recria o cenário e as receitas das aulas selecionadas da Missão Aurora."""

from argparse import ArgumentParser

import aurora


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("aulas", metavar="N", type=int, nargs="+", choices=range(1, 16))
    aulas = parser.parse_args().aulas
    aurora.studio()
    for n in dict.fromkeys(aulas):
        getattr(aurora, f"lesson{n}")()


if __name__ == "__main__":
    main()
