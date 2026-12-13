"""Finds what a worker or resident means when they talk about an existing issue."""
import json
from typing import Literal

from pydantic import BaseModel, ValidationError

from ..infrastructure import sarvam
from . import triage, triage_words as words
from .prompts import UPDATE_PROMPT
from .understanding import check_yes, is_simple_answer

allowed_intents = {
    'update': ['update', 'next', 'repeat', 'stop', 'unclear'],
    'reply': ['update', 'next', 'repeat', 'stop', 'unclear'],
    'reason': ['update', 'next', 'repeat', 'stop', 'unclear'],
    'fixed': ['yes', 'no', 'next', 'repeat', 'stop', 'unclear'],
    'confirmation': ['update', 'yes', 'no', 'next', 'repeat', 'stop', 'unclear'],
}


def answer_schema(expects: str) -> dict:
    """Allow only the answers that make sense for the current question."""
    return {
        'type': 'object',
        'properties': {
            'intent': {'type': 'string', 'enum': allowed_intents[expects]},
            'status': {'type': ['string', 'null'], 'enum': ['in_progress', 'needs_info', 'resolved', None]},
            'message': {'type': 'string'},
        },
        'required': ['intent', 'status', 'message'],
        'additionalProperties': False,
    }


class UpdateMeaning(BaseModel):
    intent: Literal['update', 'yes', 'no', 'next', 'repeat', 'stop', 'unclear']
    status: Literal['in_progress', 'needs_info', 'resolved'] | None
    message: str


def understand_update(text: str, issue: dict, role: str, expects: str, note: str) -> UpdateMeaning:
    """Use AI for natural speech and the word rules for plain answers or when AI is unavailable."""
    if is_simple_answer(text):
        return understand_with_rules(text, expects)

    content = {
        'speaker': 'worker' if role == 'responder' else 'resident', 'problem': issue['description'],
        'question': expects, 'prepared_note': note, 'latest_words': text,
    }
    try:
        answer = sarvam.complete_json(UPDATE_PROMPT, json.dumps(content, ensure_ascii=False), answer_schema(expects))
        meaning = UpdateMeaning.model_validate(answer)
    except (sarvam.SarvamError, ValidationError):
        return understand_with_rules(text, expects)

    if meaning.intent == 'update':
        meaning.message = meaning.message.strip() or text
        if triage.contains(triage.normalize(text), words.ASK_WORDS):
            meaning.status = 'needs_info'
    meaning.intent = check_yes(meaning.intent, text, expects)
    if meaning.intent == 'yes' and triage.contains(triage.normalize(text), words.DOUBT_WORDS + words.QUESTION_WORDS):
        meaning.intent = 'unclear'
    meaning.message = meaning.message[:500]
    return meaning


def understand_with_rules(text: str, expects: str) -> UpdateMeaning:
    normalized = triage.normalize(text)
    says_no = triage.contains(normalized, words.NO_WORDS + words.STILL_BROKEN_WORDS + words.DOUBT_WORDS)
    is_finished = triage.contains(normalized, words.FINISHED_WORDS) and not says_no
    status = None

    if triage.contains(normalized, words.CANCEL_WORDS + words.STOP_WORDS):
        intent = 'stop'
    elif triage.contains(normalized, words.REPEAT_WORDS):
        intent = 'repeat'
    elif expects == 'update' and triage.contains(normalized, words.NEXT_WORDS):
        intent = 'next'
    elif expects == 'fixed':
        intent = understand_fixed_with_rules(normalized, says_no, is_finished)
    elif expects == 'confirmation' and says_no:
        intent = 'no'
    elif expects == 'confirmation':
        intent = 'yes' if triage.contains(normalized, words.YES_WORDS) else 'unclear'
    elif expects == 'update' and is_simple_answer(text):
        intent = 'unclear'
    else:
        intent = 'update'
        if is_finished:
            status = 'resolved'
        elif triage.contains(normalized, words.QUESTION_WORDS):
            status = 'needs_info'
        else:
            status = 'in_progress'

    keeps_words = intent == 'update' or (intent == 'no' and not is_simple_answer(text))
    return UpdateMeaning(intent=intent, status=status, message=text[:500] if keeps_words else '')


def understand_fixed_with_rules(text: str, says_no: bool, is_finished: bool) -> str:
    """Accept a yes only when nothing else in the answer raises doubt, because it closes the issue."""
    if triage.contains(text, words.ALL_GOOD_WORDS):
        return 'yes'
    if says_no:
        return 'no'
    if triage.contains(text, words.CONDITION_WORDS + words.QUESTION_WORDS):
        return 'unclear'
    # "Send it" is not an answer to this question.
    return 'yes' if is_finished or triage.contains(text, words.AGREE_WORDS) else 'unclear'
