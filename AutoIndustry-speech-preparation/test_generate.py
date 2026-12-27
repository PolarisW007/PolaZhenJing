import contextlib
from decimal import Decimal
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('speech_generator', HERE / 'generate.py')
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)


class GenerationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.output = self.root / 'generated'
        self.text = 'The engine drives the wheels.'
        self.id = hashlib.sha256(self.text.encode()).hexdigest()
        self.inventory = {'version': 1, 'voices': ['female', 'male'], 'sourceFiles': {}, 'pages': {}, 'clips': [{
            'id': self.id, 'text': self.text, 'characters': len(self.text), 'reused': None,
        }]}
        self.fixture = b'ID3' + b'\0' * 200
        self.sender = Mock(return_value=(self.fixture, len(self.text)))
        self.decoder = Mock(return_value=1.25)

    def run_generation(self, budget='1', model='speech-2.8-hd'):
        with contextlib.redirect_stdout(io.StringIO()):
            return g.generate(self.inventory, model, self.output, Decimal(budget), 'test-key-not-a-credential', self.sender, self.decoder)

    def ledger(self):
        return json.loads((self.output / 'ledger.json').read_text())

    def test_request_uses_official_model_and_dual_system_voices(self):
        female = g.request_body('speech-2.8-hd', 'female', self.text)
        male = g.request_body('speech-2.8-hd', 'male', self.text)
        self.assertEqual(female['voice_setting']['voice_id'], 'English_Graceful_Lady')
        self.assertEqual(male['voice_setting']['voice_id'], 'English_Trustworth_Man')
        self.assertEqual(female['output_format'], 'hex')
        self.assertEqual(female['language_boost'], 'English')
        self.assertFalse(female['stream'])
        self.assertEqual(female['audio_setting']['format'], 'mp3')

    def test_budget_rejects_before_any_network_request(self):
        with self.assertRaisesRegex(RuntimeError, 'Budget is below'):
            self.run_generation('0.000001')
        self.sender.assert_not_called()
        self.assertFalse((self.output / 'ledger.json').exists())

    def test_completed_files_resume_without_duplicate_generation(self):
        first = self.run_generation()
        self.assertTrue(first['ready'])
        self.assertEqual(self.sender.call_count, 2)
        second = self.run_generation()
        self.assertEqual(second, first)
        self.assertEqual(self.sender.call_count, 2)
        manifest = json.loads((self.output / 'release-manifest.json').read_text())
        self.assertTrue(manifest['ready'])
        self.assertEqual(set(manifest['clips'][self.id]['clips']), {'female', 'male'})
        self.assertNotIn('test-key-not-a-credential', ''.join(file.read_text() for file in self.output.glob('*.json')))

    def test_unknown_request_outcome_is_never_automatically_retried(self):
        self.sender.side_effect = RuntimeError('Request outcome uncertain')
        with self.assertRaisesRegex(RuntimeError, 'uncertain'):
            self.run_generation()
        self.assertEqual(self.sender.call_count, 1)
        self.assertEqual(next(iter(self.ledger()['attempts'].values()))['status'], 'reserved')
        with self.assertRaisesRegex(RuntimeError, 'unresolved'):
            self.run_generation()
        self.assertEqual(self.sender.call_count, 1)
        self.assertFalse((self.output / 'release-manifest.json').exists())

    def test_audio_decode_failure_preserves_billing_and_does_not_retry(self):
        self.decoder.side_effect = RuntimeError('Failed decoding')
        with self.assertRaisesRegex(RuntimeError, 'decoding'):
            self.run_generation()
        entry = next(iter(self.ledger()['attempts'].values()))
        self.assertEqual(entry['status'], 'received')
        self.assertEqual(entry['usage_characters'], len(self.text))
        with self.assertRaisesRegex(RuntimeError, 'unresolved'):
            self.run_generation()
        self.assertEqual(self.sender.call_count, 1)
        self.assertFalse((self.output / 'release-manifest.json').exists())

    def test_corrupt_paid_file_is_not_overwritten(self):
        self.run_generation()
        next(self.output.rglob('*.mp3')).write_bytes(b'corrupt')
        with self.assertRaisesRegex(RuntimeError, 'completed audio file changed'):
            self.run_generation()
        self.assertEqual(self.sender.call_count, 2)

    def test_changed_profile_retains_previous_cost_in_budget(self):
        self.run_generation()
        total = g.ledger_total(self.ledger())
        with self.assertRaisesRegex(RuntimeError, 'Budget is below'):
            self.run_generation(str(total), 'speech-2.8-turbo')
        self.assertEqual(self.sender.call_count, 2)

    def test_usage_over_reservation_stops_after_first_recording(self):
        self.sender.return_value = (self.fixture, 2000)
        with self.assertRaisesRegex(RuntimeError, 'exceeded the reservation'):
            self.run_generation()
        self.assertEqual(self.sender.call_count, 1)
        self.assertEqual(next(iter(self.ledger()['attempts'].values()))['usage_characters'], 2000)
        self.assertFalse((self.output / 'release-manifest.json').exists())

    def test_existing_dual_recordings_are_not_regenerated(self):
        self.inventory['clips'][0]['reused'] = {
            voice: {'path': f'assets/911-specs/{voice}/abc.mp3', 'sha256': 'a' * 64} for voice in ['female', 'male']
        }
        result = self.run_generation()
        self.assertTrue(result['ready'])
        self.assertEqual(result['generatedFiles'], 0)
        self.sender.assert_not_called()

    def test_inventory_validates_hashes_and_character_counts(self):
        file = self.root / 'inventory.json'
        file.write_text(json.dumps(self.inventory))
        actual, digest = g.validate_inventory(file, self.root)
        self.assertEqual(actual, self.inventory)
        self.assertEqual(digest, g.sha(file.read_bytes()))
        self.inventory['clips'][0]['characters'] += 1
        file.write_text(json.dumps(self.inventory))
        with self.assertRaisesRegex(ValueError, 'Character count mismatch'):
            g.validate_inventory(file, self.root)

    def test_source_change_blocks_generation(self):
        source = self.root / 'index.html'
        source.write_text('baseline')
        self.inventory['sourceFiles'] = {'index.html': g.sha(source.read_bytes())}
        file = self.root / 'inventory.json'
        file.write_text(json.dumps(self.inventory))
        source.write_text('edited')
        with self.assertRaisesRegex(ValueError, 'Source changed'):
            g.validate_inventory(file, self.root)

    def test_dry_run_does_not_read_credentials_or_call_network(self):
        file = self.root / 'inventory.json'
        file.write_text(json.dumps(self.inventory))
        argv = ['generate.py', '--inventory', str(file), '--site', str(self.root), '--output', str(self.output)]
        with patch('sys.argv', argv), patch.object(g, 'call_minimax') as sender, patch.dict(os.environ, {'MINIMAX_API_KEY': 'do-not-print-this'}):
            stream = io.StringIO()
            with contextlib.redirect_stdout(stream):
                g.main()
            report = json.loads(stream.getvalue())
            self.assertEqual(report['mode'], 'dry-run')
            self.assertEqual(report['network_requests'], 0)
            self.assertNotIn('do-not-print-this', stream.getvalue())
            self.assertFalse(self.output.exists())
            sender.assert_not_called()

    def test_generate_requires_current_inventory_approval_and_budget(self):
        file = self.root / 'inventory.json'
        file.write_text(json.dumps(self.inventory))
        argv = ['generate.py', '--inventory', str(file), '--site', str(self.root), '--generate']
        with patch('sys.argv', argv), self.assertRaisesRegex(ValueError, 'Explicit approval'):
            g.main()
        argv += ['--approved-inventory-sha256', g.sha(file.read_bytes())]
        with patch('sys.argv', argv), self.assertRaisesRegex(ValueError, 'approved USD budget'):
            g.main()
        argv += ['--max-usd', '1']
        with patch('sys.argv', argv), patch.dict(os.environ, {}, clear=True), self.assertRaisesRegex(ValueError, 'not configured'):
            g.main()

    def api_result(self, result):
        response = Mock()
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        response.read.return_value = json.dumps(result).encode()
        opener = Mock()
        opener.open.return_value = response
        return patch.object(g.urllib.request, 'build_opener', return_value=opener)

    def test_api_success_decodes_hex_and_reads_billable_usage(self):
        result = {'base_resp': {'status_code': 0}, 'data': {'status': 2, 'audio': self.fixture.hex()},
                  'extra_info': {'usage_characters': len(self.text)}}
        with self.api_result(result):
            self.assertEqual(g.call_minimax(g.request_body('speech-2.8-hd', 'female', self.text), 'test-key'), (self.fixture, len(self.text)))

    def test_api_error_does_not_expose_server_message_or_credentials(self):
        result = {'base_resp': {'status_code': 1004, 'status_msg': 'untrusted secret-bearing response'}}
        with self.api_result(result), self.assertRaisesRegex(RuntimeError, '1004') as error:
            g.call_minimax({}, 'test-key')
        self.assertNotIn('secret-bearing', str(error.exception))
        self.assertNotIn('test-key', str(error.exception))

    def test_api_missing_usage_and_invalid_audio_are_rejected(self):
        result = {'base_resp': {'status_code': 0}, 'data': {'status': 2, 'audio': self.fixture.hex()}}
        with self.api_result(result), self.assertRaisesRegex(RuntimeError, 'missing billing'):
            g.call_minimax({}, 'test-key')
        result['extra_info'] = {'usage_characters': len(self.text)}
        result['data']['audio'] = 'not hex'
        with self.api_result(result), self.assertRaisesRegex(RuntimeError, 'Invalid audio'):
            g.call_minimax({}, 'test-key')

    def test_redirects_cannot_forward_authorization(self):
        self.assertIsNone(g.NoRedirect().redirect_request(None, None, 302, '', {}, 'https://untrusted.invalid'))

    def test_native_decoder_accepts_existing_real_mp3(self):
        file = HERE.parent / 'AutoIndustry/assets/911-specs/female/56e5798b87da2e0fa422.mp3'
        partial = self.root / 'recording.mp3.part'
        partial.write_bytes(file.read_bytes())
        self.assertGreater(g.decode_mp3(partial), 0)


if __name__ == '__main__':
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(GenerationTests)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    evidence = {'status': 'pass' if result.wasSuccessful() else 'fail', 'tests': result.testsRun,
                'failures': len(result.failures), 'errors': len(result.errors),
                'real_minimax_requests': 0, 'fixtures': 'Mock responses for generation; existing MP3 only for native decoder check'}
    (HERE / 'test-results.json').write_text(json.dumps(evidence, indent=2) + '\n')
    raise SystemExit(0 if result.wasSuccessful() else 1)
