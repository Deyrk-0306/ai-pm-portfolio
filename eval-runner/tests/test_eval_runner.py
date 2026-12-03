import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('runner', ROOT / 'eval_runner.py')
runner = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(runner)


class EvalTests(unittest.TestCase):
    def case(self, cid='1'):
        return dict(id=cid, source='alpha 3 years', required_fields=['x'], must_mention=['alpha'])

    def pred(self, cid='1', value='alpha', latency=100):
        return dict(id=cid, fields={'x': value}, latency_ms=latency)

    def test_complete_pass(self):
        self.assertTrue(all(runner.gate(runner.evaluate([self.case()], [self.pred()])).values()))

    def test_missing_case_counts_in_denominator(self):
        result = runner.evaluate([self.case(), self.case('2')], [self.pred()])
        self.assertEqual(result['schema_compliance'], 50)
        self.assertEqual(result['key_info_recall'], 50)
        self.assertFalse(all(runner.gate(result).values()))

    def test_missing_latency_fails(self):
        self.assertFalse(all(runner.gate(runner.evaluate([self.case()], [self.pred(latency=None)])).values()))

    def test_list_requires_every_item_grounded(self):
        result = runner.evaluate([self.case()], [self.pred(value=['alpha', 'invented'])])
        self.assertEqual(result['groundedness'], 0)

    def test_nested_values_require_grounding(self):
        self.assertFalse(runner.grounded_value({'a': 'alpha', 'b': ['invented']}, 'alpha'))

    def test_numeric_boundaries(self):
        self.assertFalse(runner.grounded_in(3, '130'))
        self.assertFalse(runner.mention_hit('4.3分', '14.30'))
        self.assertTrue(runner.grounded_in(3, '3年'))
        self.assertTrue(runner.grounded_in(3, '三年'))

    def test_full_value_not_only_first_40_chars(self):
        self.assertFalse(runner.grounded_in('a' * 40 + 'z' * 100, 'a' * 40))

    def test_p95_nearest_rank(self):
        result = runner.evaluate([self.case(str(i)) for i in range(12)],
                                 [self.pred(str(i), latency=9000 if i == 11 else 1000) for i in range(12)])
        self.assertEqual(result['latency_p95'], 9000)
        self.assertFalse(runner.gate(result)['latency_p95_ms'])

    def test_duplicate_ids_rejected(self):
        for cases, preds in [([self.case()] * 2, [self.pred()]), ([self.case()], [self.pred()] * 2)]:
            with self.assertRaises(ValueError):
                runner.evaluate(cases, preds)

    def test_empty_and_unknown_ids_rejected(self):
        for cases, preds in [([], []), ([self.case()], [self.pred('unknown')])]:
            with self.assertRaises(ValueError):
                runner.evaluate(cases, preds)

    def test_invalid_latency_rejected(self):
        for value in [-1, True, float('nan'), float('inf'), '100']:
            with self.assertRaises(ValueError):
                runner.evaluate([self.case()], [self.pred(latency=value)])

    def test_wrong_field_type_fails_schema(self):
        case = dict(self.case(), field_types={'x': 'integer'})
        for value in ['3', True]:
            self.assertEqual(runner.evaluate([case], [self.pred(value=value)])['schema_compliance'], 0)

    def test_recall_ignores_field_names(self):
        case = dict(self.case(), must_mention=['x'])
        self.assertEqual(runner.evaluate([case], [self.pred()])['key_info_recall'], 0)

    def test_empty_predictions_fail(self):
        self.assertFalse(all(runner.gate(runner.evaluate([self.case()], [])).values()))

    def test_latency_is_not_rounded_into_passing(self):
        result = runner.evaluate([self.case()], [self.pred(latency=8000.4)])
        self.assertFalse(runner.gate(result)['latency_p95_ms'])

    def test_quality_is_not_rounded_into_passing(self):
        result = runner.evaluate([self.case()], [self.pred()])
        result['groundedness'] = 97.999
        self.assertFalse(runner.gate(result)['groundedness'])

    def test_invalid_schema_and_fields_rejected(self):
        for case, pred in [(dict(self.case(), required_fields=['x', 'x']), self.pred()),
                           (dict(self.case(), field_types={'x': 'unknown'}), self.pred()),
                           (self.case(), dict(self.pred(), fields=[]))]:
            with self.assertRaises(ValueError):
                runner.evaluate([case], [pred])

    def test_cli_gate_and_provenance(self):
        with tempfile.TemporaryDirectory() as directory:
            for name, passed in [('predictions.jsonl', False), ('predictions_v2.jsonl', True)]:
                output = Path(directory) / 'result.json'
                result = subprocess.run([sys.executable, str(ROOT / 'eval_runner.py'),
                    '--cases', str(ROOT / 'data/cases.jsonl'), '--preds', str(ROOT / 'data' / name),
                    '--out', str(Path(directory) / 'report.md'), '--json-out', str(output),
                    '--prompt-version', 'v-test', '--fail-under'], capture_output=True,
                    encoding='utf-8', env={**__import__('os').environ, 'PYTHONIOENCODING': 'utf-8'})
                self.assertEqual(result.returncode, 0 if passed else 1, result.stderr)
                payload = json.loads(output.read_text(encoding='utf-8'))
                self.assertEqual(payload['passed'], passed)
                self.assertEqual(payload['prompt_version'], 'v-test')
                self.assertEqual(len(payload['inputs']['cases']['sha256']), 64)


if __name__ == '__main__':
    unittest.main()
