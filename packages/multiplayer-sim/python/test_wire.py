import json
import unittest
from pathlib import Path
from .bindings_generated import parse_rules_artifact, parse_public_state, parse_private_state
from .wire import ShapeError

class WireContractTests(unittest.TestCase):
    def test_shared_corpus(self):
        cases = json.loads((Path(__file__).parent.parent / 'tests/fixtures/rule-wire-corpus.json').read_text(encoding='utf-8-sig'))
        self.assertGreaterEqual(len(cases), 20)
        parsers = {'RulesArtifact': parse_rules_artifact, 'PublicState': parse_public_state, 'PrivateState': parse_private_state}
        for case in cases:
            with self.subTest(case=case['id']):
                try:
                    parsers[case['root']](case['value'])
                    accepted = True
                except ShapeError:
                    accepted = False
                self.assertEqual(accepted, case['valid'])

    def test_integer_json_float_representation(self):
        self.assertEqual(parse_private_state({'version': 1.0, 'tick': 0.0, 'revision': 0.0, 'playerSlot': 1.0, 'seatEpoch': 1.0, 'lastInputSeq': None, 'entities': []})['playerSlot'], 1)

    def test_json_preflight(self):
        for value in [float('nan'), float('inf'), 10 ** 1000, '\ud800']:
            with self.assertRaises(ShapeError):
                parse_private_state({'version': 1, 'tick': value, 'revision': 0, 'playerSlot': 1, 'seatEpoch': 1, 'lastInputSeq': None, 'entities': []})
        circular = []
        circular.append(circular)
        with self.assertRaises(ShapeError):
            parse_rules_artifact(circular)
        class Executable(dict):
            def items(self):
                raise RuntimeError('Não deve executar')
        with self.assertRaises(ShapeError):
            parse_rules_artifact(Executable())
        value = []
        for _ in range(65):
            value = [value]
        with self.assertRaises(ShapeError) as caught:
            parse_rules_artifact(value)
        self.assertEqual(caught.exception.reason, 'budget')

if __name__ == '__main__':
    unittest.main()
