import argparse
import decimal
import fcntl
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request

D = decimal.Decimal
ENDPOINT = 'https://api.minimax.io/v1/t2a_v2'
RATES = {'speech-2.8-hd': D('100'), 'speech-2.8-turbo': D('60'), 'speech-2.6-hd': D('100'), 'speech-2.6-turbo': D('60')}
VOICES = {'female': 'English_Graceful_Lady', 'male': 'English_Trustworth_Man'}
TONES = ['PDK/P D K', 'PASM/P A S M', 'PSM/P S M', 'ABS/A B S', 'DME/D M E', 'PCCB/P C C B', 'OBD/O B D']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def atomic_json(file, data):
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=file.parent, delete=False) as stream:
        temporary = Path(stream.name)
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write('\n')
        stream.flush()
        os.fsync(stream.fileno())
    try:
        os.replace(temporary, file)
    finally:
        temporary.unlink(missing_ok=True)


def validate_inventory(file, site):
    data = file.read_bytes()
    inventory = json.loads(data)
    if inventory.get('version') != 1 or inventory.get('voices') != ['female', 'male']:
        raise ValueError('Unsupported inventory schema')
    for relative, expected in inventory['sourceFiles'].items():
        if re.fullmatch(r'Porsche911/[a-z0-9-]+\.html', relative):
            root = site.parent / 'Porsche911'
            target = (root / Path(relative).name).resolve()
        else:
            root = site
            target = (site / relative).resolve()
        if not target.is_relative_to(root) or sha(target.read_bytes()) != expected:
            raise ValueError('Source changed; rebuild the inventory before generation')
    ids = set()
    for clip in inventory['clips']:
        text = clip['text']
        if not isinstance(text, str) or not 0 < len(text) < 10000 or sha(text.encode()) != clip['id'] or clip['id'] in ids:
            raise ValueError('Invalid or duplicate clip')
        ids.add(clip['id'])
        if clip['characters'] != len(text):
            raise ValueError('Character count mismatch')
        if clip['reused']:
            if set(clip['reused']) != set(VOICES):
                raise ValueError('Both existing voices are required')
            for voice, recording in clip['reused'].items():
                relative = recording['path']
                if not re.fullmatch(r'assets/911-specs/' + voice + r'/[a-f0-9]+\.mp3', relative):
                    raise ValueError('Invalid existing recording path')
                target = (site / relative).resolve()
                if not target.is_relative_to(site) or sha(target.read_bytes()) != recording['sha256']:
                    raise ValueError('Existing recording changed')
    return inventory, sha(data)


def request_body(model, voice, text):
    return {
        'model': model,
        'text': text,
        'stream': False,
        'language_boost': 'English',
        'output_format': 'hex',
        'text_normalization_mode': 'quality',
        'voice_setting': {'voice_id': VOICES[voice], 'speed': 1, 'vol': 1, 'pitch': 0},
        'pronunciation_dict': {'tone': TONES},
        'audio_setting': {'sample_rate': 32000, 'bitrate': 128000, 'format': 'mp3', 'channel': 1},
    }


def reserved_characters(text):
    expanded = text
    for tone in TONES:
        original, replacement = tone.split('/', 1)
        expanded = expanded.replace(original, replacement)
    return math.ceil(max(len(text), len(expanded)) * 1.25)


def profile_for(model):
    profile = request_body(model, 'female', '')
    profile.pop('text')
    profile.pop('voice_setting')
    profile['voices'] = VOICES
    fingerprint = sha(json.dumps(profile, sort_keys=True, separators=(',', ':')).encode())
    return profile, fingerprint


def make_plan(inventory, model):
    _, profile_id = profile_for(model)
    pending = []
    for clip in inventory['clips']:
        if clip['reused']:
            continue
        for voice in VOICES:
            pending.append({
                'key': profile_id + '/' + voice + '/' + clip['id'],
                'path': profile_id + '/' + voice + '/' + clip['id'] + '.mp3',
                'voice': voice,
                'clip': clip,
                'reserved_characters': reserved_characters(clip['text']),
            })
    return pending


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def call_minimax(body, key):
    request = urllib.request.Request(ENDPOINT, data=json.dumps(body).encode(), headers={
        'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json',
    }, method='POST')
    opener = urllib.request.build_opener(NoRedirect())
    try:
        with opener.open(request, timeout=120) as response:
            raw = response.read(32 * 1024 * 1024 + 1)
        if len(raw) > 32 * 1024 * 1024:
            raise RuntimeError('Response exceeds the audio size limit')
        result = json.loads(raw)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        raise RuntimeError('Request outcome uncertain; reconcile provider usage before retrying') from None
    code = result.get('base_resp', {}).get('status_code')
    if code != 0:
        raise RuntimeError('MiniMax returned status code ' + str(code) + '; no automatic retry')
    audio = result.get('data') or {}
    usage = result.get('extra_info', {}).get('usage_characters')
    if audio.get('status') != 2 or not isinstance(usage, int) or isinstance(usage, bool) or usage < 0:
        raise RuntimeError('Incomplete audio or missing billing data; no automatic retry')
    try:
        bytes_ = bytes.fromhex(audio.get('audio', ''))
    except (ValueError, TypeError):
        raise RuntimeError('Invalid audio response; no automatic retry') from None
    if len(bytes_) < 100 or not (bytes_.startswith(b'ID3') or bytes_[0] == 255 and bytes_[1] & 224 == 224):
        raise RuntimeError('Response is not an MP3; no automatic retry')
    return bytes_, usage


def decode_mp3(file):
    result = subprocess.run(['/usr/bin/afinfo', str(file)], capture_output=True, text=True, timeout=30)
    duration = re.search(r'estimated duration:\s*([\d.]+) sec', result.stdout)
    if result.returncode != 0 or duration is None or float(duration[1]) <= 0:
        raise RuntimeError('Audio failed native MP3 decoding; no automatic retry')
    return float(duration[1])


def ledger_total(ledger):
    return sum((D(entry['usd']) for entry in ledger['attempts'].values()), D('0'))


def generate(inventory, model, output, budget, key, sender=call_minimax, decoder=decode_mp3):
    output.mkdir(parents=True, exist_ok=True)
    with (output / '.generation.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        ledger_file = output / 'ledger.json'
        ledger = json.loads(ledger_file.read_text()) if ledger_file.exists() else {'version': 1, 'attempts': {}}
        plan = make_plan(inventory, model)
        remaining = []
        for item in plan:
            entry = ledger['attempts'].get(item['key'])
            file = output / item['path']
            if entry:
                if entry['status'] != 'complete':
                    raise RuntimeError('An earlier request is unresolved; reconcile usage before retrying')
                if not file.is_file() or sha(file.read_bytes()) != entry['sha256']:
                    raise RuntimeError('A completed audio file changed; do not regenerate a paid clip automatically')
            elif file.exists():
                raise RuntimeError('Untracked audio file exists; refusing to overwrite')
            else:
                remaining.append(item)
        reserved = sum((D(item['reserved_characters']) * RATES[model] / 1000000 for item in remaining), D('0'))
        if ledger_total(ledger) + reserved > budget:
            raise RuntimeError('Budget is below existing usage plus the conservative remaining estimate')
        for item in remaining:
            file = output / item['path']
            file.parent.mkdir(parents=True, exist_ok=True)
            charge = D(item['reserved_characters']) * RATES[model] / 1000000
            if ledger_total(ledger) + charge > budget:
                raise RuntimeError('Local budget guard reached; stopping before the next request')
            entry = {'status': 'reserved', 'usd': str(charge), 'model': model, 'reserved_characters': item['reserved_characters']}
            ledger['attempts'][item['key']] = entry
            atomic_json(ledger_file, ledger)
            audio, usage = sender(request_body(model, item['voice'], item['clip']['text']), key)
            entry.update(status='received', usage_characters=usage, usd=str(D(usage) * RATES[model] / 1000000))
            atomic_json(ledger_file, ledger)
            temporary = file.with_suffix('.mp3.part')
            with temporary.open('xb') as stream:
                stream.write(audio)
                stream.flush()
                os.fsync(stream.fileno())
            duration = decoder(temporary)
            os.replace(temporary, file)
            entry.update(status='complete', sha256=sha(audio), bytes=len(audio), duration_seconds=duration)
            atomic_json(ledger_file, ledger)
            print('GENERATED ' + item['voice'] + ' ' + item['clip']['id'], flush=True)
            if usage > item['reserved_characters'] or ledger_total(ledger) > budget:
                raise RuntimeError('Provider usage exceeded the reservation; stopping for billing reconciliation')
        profile, profile_id = profile_for(model)
        manifest = {'version': 1, 'ready': True, 'profile': profile, 'profile_id': profile_id, 'clips': {}, 'pages': inventory['pages']}
        for clip in inventory['clips']:
            if clip['reused']:
                manifest['clips'][clip['id']] = {'text': clip['text'], 'clips': clip['reused'], 'reused': True}
            else:
                recordings = {}
                for voice in VOICES:
                    relative = profile_id + '/' + voice + '/' + clip['id']
                    recordings[voice] = {'path': 'assets/speech/' + relative + '.mp3', 'sha256': ledger['attempts'][relative]['sha256']}
                manifest['clips'][clip['id']] = {'text': clip['text'], 'clips': recordings, 'reused': False}
        atomic_json(output / 'release-manifest.json', manifest)
        return {'ready': True, 'generatedFiles': len(plan), 'ledgerUsd': str(ledger_total(ledger))}


def main():
    here = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description='Dry-run by default. Requires explicit inventory approval and budget to call MiniMax. Credentials are read only from MINIMAX_API_KEY.')
    parser.add_argument('--inventory', type=Path, default=here / 'inventory.json')
    parser.add_argument('--site', type=Path, default=here.parent / 'AutoIndustry')
    parser.add_argument('--output', type=Path, default=here / 'generated')
    parser.add_argument('--model', choices=RATES, default='speech-2.8-hd')
    parser.add_argument('--generate', action='store_true')
    parser.add_argument('--approved-inventory-sha256')
    parser.add_argument('--max-usd', type=D)
    args = parser.parse_args()
    inventory, fingerprint = validate_inventory(args.inventory.resolve(), args.site.resolve())
    plan = make_plan(inventory, args.model)
    profile, profile_id = profile_for(args.model)
    characters = sum(item['clip']['characters'] for item in plan)
    reserved = sum(item['reserved_characters'] for item in plan)
    report = {
        'mode': 'dry-run', 'inventory_sha256': fingerprint, 'profile_id': profile_id, 'profile': profile,
        'requests': len(plan), 'input_characters': characters,
        'estimated_usd': str(D(characters) * RATES[args.model] / 1000000),
        'conservative_reservation_usd': str(D(reserved) * RATES[args.model] / 1000000),
        'network_requests': 0,
        'limits': 'Local reservations cannot enforce a provider-side hard spending cap. Unknown outcomes are never automatically retried.',
        'pricing_source': 'https://platform.minimax.io/docs/pricing/overview',
        'api_source': 'https://platform.minimax.io/docs/api-reference/speech-t2a-http',
    }
    if not args.generate:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return
    if args.approved_inventory_sha256 != fingerprint:
        raise ValueError('Explicit approval of the current inventory SHA256 is required')
    if args.max_usd is None or not args.max_usd.is_finite() or args.max_usd <= 0:
        raise ValueError('A finite positive approved USD budget is required')
    key = os.environ.get('MINIMAX_API_KEY')
    if not key:
        raise ValueError('MINIMAX_API_KEY is not configured; no network requests sent')
    result = generate(inventory, args.model, args.output.resolve(), args.max_usd, key)
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, RuntimeError, OSError, KeyError, subprocess.SubprocessError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
