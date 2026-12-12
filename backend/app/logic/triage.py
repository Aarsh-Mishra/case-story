"""Understands a spoken report with clear rules that work without an AI service."""
import re
import unicodedata
from datetime import date, timedelta

from . import triage_words as words


def normalize(text: str) -> str:
    """Return lower-case words separated by single spaces."""
    text = unicodedata.normalize('NFC', text.lower())
    text = text.replace('़', '').replace('ँ', 'ं')
    letters = [char if char.isalnum() or unicodedata.category(char) in ('Mn', 'Mc') else ' ' for char in text]
    return ' '.join(''.join(letters).split())


def contains(text: str, phrases: list[str]) -> bool:
    return any(re.search(phrase_pattern(phrase), text) for phrase in phrases)


def phrase_pattern(phrase: str) -> str:
    # Spaces mark word edges because \b does not work inside Hindi words.
    return rf"(?<!\S){re.escape(phrase).replace(r'\*', r'\S*')}(?!\S)"


def analyze_report(description: str, today: date) -> dict:
    text = normalize(description)
    priority, reason = find_priority(text)
    return {
        'is_clear': is_clear(text),
        'category': find_category(text),
        'priority': priority,
        'priority_reason': reason,
        'location': describe_place(find_place(text)),
        'started_on': find_start_date(text, today),
    }


def is_clear(text: str) -> bool:
    """Ask again only when a short report has no word we recognize."""
    if len(text.split()) > 3:
        return True
    known_words = words.COMMON_WORDS + [word for group in words.CATEGORY_WORDS.values() for word in group]
    return len(text.split()) > 1 and contains(text, known_words) or find_priority(text)[0] == 'emergency'


def find_priority(text: str) -> tuple[str, str | None]:
    for phrase in words.SAFE_PHRASES:
        text = re.sub(phrase_pattern(phrase), ' ', text)
    for priority, rules in (('emergency', words.EMERGENCY_RULES), ('urgent', words.URGENT_RULES)):
        for reason, groups in rules:
            if all(contains(text, group) for group in groups):
                return priority, reason
    return 'normal', None


def find_category(text: str) -> str:
    """Choose the category with the most matching words; earlier categories win a tie."""
    scores = {
        category: sum(contains(text, [word]) for word in category_words)
        for category, category_words in words.CATEGORY_WORDS.items()
    }
    # A lift report often mentions its door, light, or noise, but the lift team still owns it.
    if scores['lift_maintenance']:
        return 'lift_maintenance'
    best = max(scores, key=scores.get)
    return best if scores[best] else 'other'


def find_place(text: str) -> dict:
    return {
        'building': find_building(text),
        'floor': find_floor(text),
        'areas': [area for area, names in words.PLACE_WORDS.items() if contains(text, names)],
        'is_private': contains(text, words.PRIVATE_PLACE_WORDS),
    }


def mentions_place(description: str, location: str) -> bool:
    return location.lower() in description.lower() or describe_place(find_place(normalize(description))) == location


def find_building(text: str) -> str | None:
    """Return the last building said, so "B block nahi, C block" means C Block."""
    # "There is a block in the drain" describes a blockage, not A Block.
    text = re.sub(r'\b(is|was|have) a block\b|\ba block (in|of)\b', ' ', text)
    kinds = '|'.join(words.BUILDING_WORDS)
    name = rf"[a-z]|\d{{1,2}}|{'|'.join(words.HINDI_LETTERS)}"
    building = None
    for pattern in (
        rf'(?<!\S)(?P<name>{name}) (?P<kind>{kinds})(?P<wrong> nahi| nahin| नहीं)?(?!\S)',
        rf'(?<!\S)(?P<kind>{kinds}) (?P<name>{name})(?P<wrong> nahi| nahin| नहीं)?(?!\S)',
    ):
        for match in re.finditer(pattern, text):
            if building and match['wrong']:
                continue
            label = words.HINDI_LETTERS.get(match['name'], match['name'].upper())
            kind = words.BUILDING_WORDS[match['kind']]
            building = f'{kind} {label}' if label.isdigit() else f'{label} {kind}'
        if building:
            return building
    return None


def find_floor(text: str) -> int | None:
    floors = '|'.join(words.FLOOR_WORDS)
    for pattern in (rf'(?<!\S)(\S+) ({floors})(?!\S)', rf'(?<!\S)(?:{floors}) (\S+)(?!\S)'):
        for match in re.finditer(pattern, text):
            number = re.fullmatch(r'(\d{1,2})(st|nd|rd|th)?', match.group(1))
            floor = int(number.group(1)) if number else words.FLOOR_NUMBERS.get(match.group(1))
            if floor is not None:
                return floor
    return None


def describe_place(place: dict) -> str | None:
    parts = []
    if place['building']:
        parts.append(place['building'])
    if place['floor'] is not None:
        parts.append(f"Floor {place['floor']}" if place['floor'] else 'Ground floor')
    parts.extend(place['areas'])
    return ', '.join(parts) or None


def find_start_date(text: str, today: date) -> date | None:
    if contains(text, ['since yesterday', 'kal se', 'कल से']):
        return today - timedelta(days=1)
    if contains(text, ['since today', 'since morning', 'aaj se', 'aaj subah se', 'आज से', 'आज सुबह से']):
        return today
    match = re.search(r'(?<!\S)(\S+) (days?|din|दिन) ?(?:se|ago|से)?(?!\S)', text)
    if not match:
        return None
    count = match.group(1)
    days = int(count) if re.fullmatch(r'\d{1,2}', count) else words.DAY_NUMBERS.get(count)
    return today - timedelta(days=days) if days is not None else None


def find_similar_issue(report: dict, issues: list[dict]) -> dict | None:
    """Find an open issue about the same shared problem, ignoring reports from inside homes."""
    text = normalize(report['description'])
    place = find_report_place(report)
    if place['is_private']:
        return None

    category = report.get('category') or find_category(text)
    matches = []
    for issue in issues:
        issue_place = find_report_place(issue)
        if issue['category'] != category or issue_place['is_private'] or places_conflict(place, issue_place):
            continue
        shared_words = word_overlap(text, normalize(f"{issue['title'] or ''} {issue['description']}"))
        shared_place = places_match(place, issue_place)
        if category == 'lift_maintenance' or shared_words >= 0.5 or (shared_place and category != 'other'):
            matches.append((shared_place, shared_words, issue))
    if not matches:
        return None
    return max(matches, key=lambda match: match[:2])[2]


def find_report_place(report: dict) -> dict:
    """Trust the reviewed location first because the description may hold a corrected mistake."""
    description_place = find_place(normalize(report['description']))
    place = find_place(normalize(report.get('location') or ''))
    if not describe_place(place):
        return description_place
    return {**place, 'is_private': place['is_private'] or description_place['is_private']}


def places_conflict(first: dict, second: dict) -> bool:
    return any(
        first[key] is not None and second[key] is not None and first[key] != second[key]
        for key in ('building', 'floor')
    )


def places_match(first: dict, second: dict) -> bool:
    same_building = first['building'] is not None and first['building'] == second['building']
    return same_building or bool(set(first['areas']) & set(second['areas']))


def word_overlap(first: str, second: str) -> float:
    first_words = set(first.split()) - set(words.COMMON_WORDS)
    second_words = set(second.split()) - set(words.COMMON_WORDS)
    if not first_words or not second_words:
        return 0
    return len(first_words & second_words) / min(len(first_words), len(second_words))
