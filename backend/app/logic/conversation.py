"""Decides what Mitra says next while a resident reports an issue."""
from ..infrastructure import sarvam
from .issues import describe_similar_issue, find_resident
from .mitra_tools import report_tools
from .triage import is_clear, mentions_place, normalize
from .understanding import priorities, says_different, translate_reply, understand_turn

REPLIES = {
    'hi-IN': {
        'greeting': 'नमस्ते, मैं मित्रा हूं। ',
        'ask_problem': 'नमस्ते, मैं मित्रा हूं। बताइए, क्या दिक्कत है और कहां है?',
        'ask_again': 'माफ़ कीजिए, मैं समझ नहीं पाई। क्या खराब है और कहां है, फिर से बताइए।',
        'ask_location': 'समझ गई। यह किस जगह की बात है? जैसे B Block या main gate।',
        'ask_same': 'ऐसी एक शिकायत पहले से दर्ज है{place}। क्या यह वही दिक्कत है?',
        'ask_same_own': 'ऐसी एक शिकायत आपने पहले भी की है{place}। क्या यह वही दिक्कत है?',
        'already_reported': 'ठीक है, वह शिकायत टीम के पास है। मैं उसे खोल रही हूं।',
        'confirm': 'मैंने लिखा: {description}{place} टीम को भेज दूं?',
        'ask_change': 'ठीक है, क्या बदलना है?',
        'ask_yes_no': 'बस हां या नहीं बोलिए।',
        'share': 'ठीक है, मैं इसे आपकी टीम को भेज रही हूं।',
        'join': 'ठीक है, मैं आपकी बात उसी शिकायत में जोड़ रही हूं।',
        'cancel': 'ठीक है, मैंने यह शिकायत नहीं भेजी।',
        'emergency': 'यह emergency लग रही है। कोई खतरे में हो तो अभी 112 या security को call कीजिए। ',
        'place': ' जगह: {location}।',
        'place_inline': ', {location} में',
    },
    'en-IN': {
        'greeting': 'Hello, I am Mitra. ',
        'ask_problem': 'Hello, I am Mitra. What is the problem, and where is it?',
        'ask_again': 'Sorry, I did not understand. Please tell me what is wrong and where it is.',
        'ask_location': 'Got it. Where is this? For example, B Block or the main gate.',
        'ask_same': 'There is already a similar report{place}. Is it the same problem?',
        'ask_same_own': 'You already have a similar report{place}. Is it the same problem?',
        'already_reported': 'Okay, your team already has that report. I am opening it.',
        'confirm': 'You said: {description}{place} Should I send this?',
        'ask_change': 'Okay, what should I change?',
        'ask_yes_no': 'Please just say yes or no.',
        'share': 'Okay, I am sending this to your team.',
        'join': 'Okay, I am adding your report to that issue.',
        'cancel': 'Okay, I have not sent this report.',
        'emergency': 'This sounds like an emergency. If anyone is in danger, call 112 or your security now. ',
        'place': ' Place: {location}.',
        'place_inline': ' at {location}',
    },
}


def take_turn(user_id: str, community_id: str, text: str, language_code: str, state: dict) -> dict:
    """Update the report from the resident's words and choose one next question."""
    member = find_resident(user_id, community_id)
    draft = {**state['draft'], 'language': sarvam.languages[language_code]}
    state = {**state, 'draft': draft}
    if not text:
        result = next_question(community_id, member, language_code, state)
        if draft['description']:
            # The first question already has a greeting, but an unfinished report continues without one.
            result['reply'] = localize('greeting', language_code) + result['reply']
        return result

    expects = state['expects']
    meaning = understand_turn(text, draft, expects, report_tools(community_id, member))
    intent = meaning['intent']
    if intent == 'cancel':
        return answer(language_code, state, 'cancel', action='cancel')
    if intent == 'unclear':
        question = 'ask_yes_no' if expects in ('same_issue', 'confirmation') else 'ask_again'
        return answer(language_code, state, question)

    if expects == 'same_issue' and intent in ('yes', 'no'):
        similar = describe_similar_issue(community_id, member, draft)
        if intent == 'yes' and similar:
            reply = 'already_reported' if similar['already_following'] else 'join'
            return answer(language_code, state, reply, action='join', similar=similar)
        return next_question(community_id, member, language_code, decline_issue(state, similar))

    if expects == 'confirmation' and intent in ('yes', 'no'):
        if intent == 'yes':
            similar = describe_similar_issue(community_id, member, draft)
            if similar and similar['already_following'] and similar['id'] != state['declined_issue_id']:
                # The last attempt may have been saved just before the connection failed.
                return next_question(community_id, member, language_code, state)
            return answer(language_code, state, 'share', action='share')
        return answer(language_code, state, 'ask_change')

    if intent == 'unknown' or (intent == 'no' and expects == 'location'):
        state['location_skipped'] = state['location_skipped'] or expects == 'location'
        return next_question(community_id, member, language_code, state)
    if intent in ('yes', 'no'):
        return answer(language_code, state, 'ask_again')

    if expects == 'same_issue' and says_different(text):
        # Do not ask about the same issue again after the new details are added.
        state = decline_issue(state, describe_similar_issue(community_id, member, draft))

    was_emergency = state['priority'] == 'emergency'
    state = update_report(state, meaning)
    result = next_question(community_id, member, language_code, state)
    if state['priority'] == 'emergency' and not was_emergency:
        result['reply'] = localize('emergency', language_code) + result['reply']
    return result


def decline_issue(state: dict, issue: dict | None) -> dict:
    """Remember the similar issue that the resident said is a different problem."""
    return {**state, 'declined_issue_id': issue['id'] if issue else None}


def update_report(state: dict, meaning: dict) -> dict:
    draft = dict(state['draft'])
    draft['description'] = meaning['description'] or draft['description']
    for key in ('title', 'location', 'started_on'):
        draft[key] = meaning[key] or draft[key]
    if meaning['category'] != 'other':
        draft['category'] = meaning['category']

    state = {**state, 'draft': draft}
    if priorities.index(meaning['priority']) > priorities.index(state['priority']):
        state.update(priority=meaning['priority'], priority_reason=meaning['priority_reason'])
    return state


def next_question(community_id: str, member: dict, language_code: str, state: dict) -> dict:
    draft = state['draft']
    if not draft['description']:
        return answer(language_code, state, 'ask_problem', expects='problem')
    if not is_clear(normalize(draft['description'])) and not draft['title']:
        return answer(language_code, state, 'ask_again', expects='problem')
    if not draft['location'] and not state['location_skipped']:
        return answer(language_code, state, 'ask_location', expects='location')

    similar = describe_similar_issue(community_id, member, draft)
    if similar and similar['id'] != state['declined_issue_id']:
        place = localize('place_inline', language_code, location=similar['location']) if similar['location'] else ''
        question = 'ask_same_own' if similar['already_following'] else 'ask_same'
        return answer(language_code, state, question, expects='same_issue', similar=similar, place=place)

    # Say the place separately only when the report does not already include it.
    place_is_missing = draft['location'] and not mentions_place(draft['description'], draft['location'])
    place = localize('place', language_code, location=draft['location']) if place_is_missing else ''
    description = draft['description'].rstrip(' .।!?') + ('.' if language_code == 'en-IN' else '।')
    return answer(
        language_code, state, 'confirm', expects='confirmation', description=description[:400], place=place,
    )


def answer(
    language_code: str, state: dict, reply: str, action: str = 'listen', expects: str | None = None,
    similar: dict | None = None, **values: str,
) -> dict:
    return {
        'reply': localize(reply, language_code, **values),
        'language_code': language_code,
        'action': action,
        'state': {**state, 'expects': expects or state['expects']},
        'similar_issue': similar,
    }


def localize(reply: str, language_code: str, **values: str) -> str:
    if language_code in REPLIES:
        return REPLIES[language_code][reply].format(**values)
    if reply in ('place', 'place_inline'):
        return REPLIES['en-IN'][reply].format(**values)
    return translate_reply(REPLIES['en-IN'][reply], sarvam.languages[language_code], **values)
