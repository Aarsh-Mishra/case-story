"""Lets workers update their jobs and residents answer their team by voice."""
from ..crud import communities as community_crud
from ..crud import issues as issue_crud
from ..infrastructure import sarvam
from ..infrastructure.errors import ApiError
from .triage import mentions_place
from .understanding import translate, translate_reply
from .update_understanding import UpdateMeaning, understand_update

REPLIES = {
    'hi-IN': {
        'greeting': 'नमस्ते, मैं मित्रा हूं। ',
        'job_count': 'आपके {count} काम बाकी हैं। ',
        'job': '{flags}{place}{problem} {resident_note}क्या update है?',
        'resident_reply': 'Resident ने अभी बताया: {message} ',
        'emergency': 'यह emergency है। ',
        'overdue': 'इसमें देर हो गई है। ',
        'place': '{location}: ',
        'no_jobs': 'अभी आपके पास कोई काम बाकी नहीं है। धन्यवाद!',
        'no_questions': 'अभी आपसे कुछ पूछना बाकी नहीं है। धन्यवाद!',
        'job_changed': 'यह काम अभी बदल गया है। ',
        'ask_update': 'ठीक है, क्या लिखूं?',
        'confirm_in_progress': '{message} यह update भेज दूं?',
        'confirm_needs_info': 'Resident से पूछूं: {message}',
        'confirm_resolved': '{message} Resident को बता दूं कि काम पूरा हुआ?',
        'saved': 'ठीक है, भेज रही हूं।',
        'ask_fixed': '{place}{problem} टीम ने बताया: {note} क्या यह ठीक हो गया?',
        'ask_reason': 'माफ़ कीजिए। अभी क्या दिक्कत है?',
        'ask_reply': '{place}{problem} टीम ने पूछा है: {note}',
        'confirm_reply': '{message} यह जवाब भेज दूं?',
        'confirmed': 'बहुत अच्छा! टीम को बता दूंगी।',
        'reopened': 'माफ़ कीजिए। मैं टीम को फिर से भेज रही हूं।',
        'ask_again': 'माफ़ कीजिए, मैं समझ नहीं पाई। फिर से बताइए।',
        'ask_yes_no': 'बस हां या नहीं बोलिए।',
        'stop': 'ठीक है, फिर मिलते हैं।',
    },
    'en-IN': {
        'greeting': 'Hello, I am Mitra. ',
        'job_count': 'You have {count} open jobs. ',
        'job': '{flags}{place}{problem} {resident_note}What is the update?',
        'resident_reply': 'The resident now says: {message} ',
        'emergency': 'This is an emergency. ',
        'overdue': 'This is overdue. ',
        'place': '{location}: ',
        'no_jobs': 'You have no more open jobs. Thank you!',
        'no_questions': 'There is nothing more to ask you. Thank you!',
        'job_changed': 'That job has just changed. ',
        'ask_update': 'Okay, what should I write?',
        'confirm_in_progress': '{message} Should I send this?',
        'confirm_needs_info': 'Should I ask the resident: {message}',
        'confirm_resolved': '{message} Should I tell the resident it is finished?',
        'saved': 'Okay, sending it.',
        'ask_fixed': '{place}{problem} The team says: {note} Is it fixed now?',
        'ask_reason': 'I am sorry. What is still wrong?',
        'ask_reply': '{place}{problem} The team asks: {note}',
        'confirm_reply': '{message} Should I send this answer?',
        'confirmed': 'Great! I am telling the team.',
        'reopened': 'I am sorry. I am sending this back to the team.',
        'ask_again': 'Sorry, I did not understand. Please say it again.',
        'ask_yes_no': 'Please just say yes or no.',
        'stop': 'Okay, goodbye for now.',
    },
}


def take_turn(user_id: str, community_id: str, text: str, language_code: str, state: dict) -> dict:
    """Go through the caller's waiting issues one at a time. The browser saves each result."""
    member = community_crud.find_membership(user_id, community_id)
    if not member or member['role'] == 'coordinator':
        raise ApiError('FORBIDDEN', 403, 'Only a resident or responder can use this conversation.')

    waiting = [
        issue for issue in issue_crud.list_issues(community_id, member, None, 100)
        if is_waiting_for(issue, member['role']) and issue['id'] not in state['finished_issue_ids']
    ]
    issue = next((issue for issue in waiting if issue['id'] == state['issue_id']), None)
    if text and issue:
        return reply_to(text, issue, waiting, member, language_code, state)

    introduction = ''
    if text and state['issue_id']:
        introduction = localize('job_changed', language_code)
    elif not state['finished_issue_ids']:
        introduction = localize('greeting', language_code)
        if not state['issue_id'] and member['role'] == 'responder' and len(waiting) > 1:
            introduction += localize('job_count', language_code, count=len(waiting))
    return introduce(issue or next(iter(waiting), None), member, language_code, state, introduction)


def is_waiting_for(issue: dict, role: str) -> bool:
    if role == 'responder':
        return issue['status'] not in ('needs_info', 'resolved')
    return issue['status'] == 'needs_info' or (issue['status'] == 'resolved' and not issue['confirmed_at'])


def introduce(
    issue: dict | None, member: dict, language_code: str, state: dict, introduction: str = '', full: bool = False,
) -> dict:
    """Read one issue aloud in the listener's language. Say the short title unless the full report is needed."""
    is_responder = member['role'] == 'responder'
    if not issue:
        ending = localize('no_jobs' if is_responder else 'no_questions', language_code)
        return answer(introduction + ending, language_code, state, 'stop')

    language = sarvam.languages[language_code]
    problem = issue['description'][:300] if full or not issue['title'] else issue['title']
    needs_place = issue['location'] and not mentions_place(problem, issue['location'])
    values = {
        'place': localize('place', language_code, location=issue['location']) if needs_place else '',
        'problem': sentence(translate(problem, language), language_code),
    }
    if is_responder:
        values['flags'] = ''.join(localize(flag, language_code) for flag in issue_flags(issue))
        reply = resident_reply(issue)
        values['resident_note'] = localize(
            'resident_reply', language_code, message=sentence(translate(reply, language), language_code),
        ) if reply else ''
        question, expects = 'job', 'update'
    else:
        values['note'] = sentence(translate(team_note(issue), language), language_code)
        question, expects = ('ask_fixed', 'fixed') if issue['status'] == 'resolved' else ('ask_reply', 'reply')

    state = {**state, 'issue_id': issue['id'], 'expects': expects, 'status': None, 'message': ''}
    return answer(introduction + localize(question, language_code, **values), language_code, state)


def reply_to(text: str, issue: dict, waiting: list[dict], member: dict, language_code: str, state: dict) -> dict:
    expects = state['expects']
    meaning = understand_update(text, issue, member['role'], expects, state['message'])
    if meaning.intent == 'stop':
        return answer(localize('stop', language_code), language_code, state, 'stop')
    if meaning.intent == 'repeat':
        return introduce(issue, member, language_code, state, full=True)
    if meaning.intent == 'next':
        state = {**state, 'finished_issue_ids': [*state['finished_issue_ids'], issue['id']]}
        others = [other for other in waiting if other['id'] != issue['id']]
        return introduce(next(iter(others), None), member, language_code, state)
    if meaning.intent == 'unclear':
        question = 'ask_yes_no' if expects in ('fixed', 'confirmation') else 'ask_again'
        return answer(localize(question, language_code), language_code, state)

    if expects in ('fixed', 'reason'):
        return check_fixed(text, issue, meaning, language_code, state)
    if meaning.intent == 'update' or (meaning.intent == 'no' and meaning.message):
        return propose_update(issue, meaning, member, language_code, state)
    if expects == 'confirmation' and meaning.intent == 'yes':
        return save(localize('saved', language_code), issue, state['status'], state['message'], language_code, state)

    expects = 'update' if member['role'] == 'responder' else 'reply'
    return answer(localize('ask_update', language_code), language_code, {**state, 'expects': expects})


def check_fixed(text: str, issue: dict, meaning: UpdateMeaning, language_code: str, state: dict) -> dict:
    """Close the issue only when the resident agrees, and reopen it with their reason."""
    if state['expects'] == 'fixed' and meaning.intent == 'yes':
        return save(localize('confirmed', language_code), issue, 'confirmed', '', language_code, state)
    if state['expects'] == 'fixed' and not meaning.message:
        return answer(localize('ask_reason', language_code), language_code, {**state, 'expects': 'reason'})
    return save(
        localize('reopened', language_code), issue, 'in_progress', meaning.message or text[:500], language_code, state,
    )


def propose_update(issue: dict, meaning: UpdateMeaning, member: dict, language_code: str, state: dict) -> dict:
    """Read the note back before anyone else can see it."""
    if member['role'] == 'resident':
        question, status = 'confirm_reply', None
    else:
        status = meaning.status or state['status'] or 'in_progress'
        question = f'confirm_{status}'
        # Work that has already started only needs the note.
        status = None if status == issue['status'] else status
    state = {**state, 'expects': 'confirmation', 'status': status, 'message': meaning.message}
    return answer(
        localize(question, language_code, message=sentence(meaning.message, language_code)), language_code, state,
    )


def save(reply: str, issue: dict, status: str | None, message: str, language_code: str, state: dict) -> dict:
    update = {'issue_id': issue['id'], 'status': status, 'message': message}
    state = {
        'issue_id': None, 'finished_issue_ids': [*state['finished_issue_ids'], issue['id']],
        'expects': 'update', 'status': None, 'message': '',
    }
    return {**answer(reply, language_code, state, 'save'), 'update': update}


def issue_flags(issue: dict) -> list[str]:
    flags = ['emergency'] if issue['priority'] == 'emergency' else []
    return [*flags, 'overdue'] if issue['is_overdue'] else flags


def team_note(issue: dict) -> str:
    """Return the note sent with the team's latest status change."""
    events = issue_crud.get_issue_detail(str(issue['id']))['events']
    notes = [event['message'] for event in events if event['new_status'] == issue['status'] and event['message']]
    return notes[-1] if notes else ''


def resident_reply(issue: dict) -> str:
    """Return what the resident said if the team has not responded since, such as why they reopened the issue."""
    events = issue_crud.get_issue_detail(str(issue['id']))['events']
    notes = [event for event in events if event['message'] and event['type'] in ('status_changed', 'message_added')]
    return notes[-1]['message'] if notes and notes[-1]['actor_role'] == 'resident' else ''


def sentence(text: str, language_code: str) -> str:
    text = text.strip()
    if not text or text[-1] in '.।?!':
        return text
    return text + ('।' if language_code == 'hi-IN' else '.')


def answer(reply: str, language_code: str, state: dict, action: str = 'listen') -> dict:
    return {'reply': reply, 'language_code': language_code, 'action': action, 'state': state, 'update': None}


def localize(reply: str, language_code: str, **values) -> str:
    if language_code in REPLIES:
        return REPLIES[language_code][reply].format(**values)
    if reply == 'place':
        return REPLIES['en-IN'][reply].format(**values)
    return translate_reply(REPLIES['en-IN'][reply], sarvam.languages[language_code], **values)
