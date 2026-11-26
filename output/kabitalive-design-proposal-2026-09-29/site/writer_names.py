"""Apply reviewed display spellings while leaving captured records intact."""
import json
import re


def dedicated_profile_routes(root):
    """Registered writer identities backed by an existing dedicated profile."""
    path = root / 'data/writer-profile-routes.json'
    records = json.loads(path.read_text()) if path.exists() else {}
    known = {p['id'] for p in json.loads((root / 'data/writer-profiles.json').read_text())}
    routes = {}
    for key, value in records.items():
        if not key.isdigit() or int(key) not in known:
            raise ValueError('Dedicated profile needs a registered writer identity')
        route, renderer = value.get('route', ''), value.get('renderer', '')
        if not re.fullmatch(r'[a-z0-9-]+\.html', route) or not re.fullmatch(r'[a-z0-9_-]+\.py', renderer):
            raise ValueError('Invalid dedicated profile route or renderer')
        if route in routes.values() or not (root / renderer).is_file():
            raise ValueError('Duplicate dedicated profile or missing renderer')
        routes[int(key)] = route
    return routes




def display_names(root):
    return {int(key): value['display_name'] for key, value in
            json.loads((root / 'data/writer-name-corrections.json').read_text()).items()}


def writer_aliases(root):
    """Reviewed identities only; aliases never mutate captured contributor IDs."""
    groups = json.loads((root / 'data/writer-identities.json').read_text())['groups']
    aliases = {}
    for group in groups:
        canonical = group['canonical_id']
        assert canonical in group['member_ids']
        for member in group['member_ids']:
            assert member not in aliases, 'Writer belongs to multiple identity groups'
            aliases[member] = canonical
    return {member: canonical for member, canonical in aliases.items() if member != canonical}


def load_writer_profiles(root):
    profiles = json.loads((root / 'data/writer-profiles.json').read_text())
    names = display_names(root)
    for profile in profiles:
        if profile['id'] in names:
            profile['captured_name'] = profile['name']
            profile['name'] = names[profile['id']]
    return profiles


def writer_search_names(root):
    """Search spellings are per-profile metadata, never identity merges."""
    path = root / 'data/writer-search-aliases.json'
    return {int(key): value['names'] for key, value in json.loads(path.read_text()).items()} if path.exists() else {}
