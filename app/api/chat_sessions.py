"""대화 세션 — 대화형 제안서의 서버 쪽 대화 상태 (OpenAI 의 conversation · session 과 같은 방식).

A session is one conversation: an ordered list of items (what the user said, what the assistant answered or asked) plus a
small ``state`` (the question the assistant is waiting on — "is this file a 요구서?" · "how should the 제안서 be used?").
A turn names its session; the server reads the earlier items and the pending question from here, so an answer such as
「예」 or 「아니요, 제안서예요」 is understood in its context without the browser resending the conversation, and the
context survives a reload or another browser of the same account.

* ``POST   /api/proposal-chat/sessions``              ``{proposal?, items?}`` → ``{id, state, count}``
* ``GET    /api/proposal-chat/sessions/{id}``         → ``{id, proposal, state, items}``
* ``POST   /api/proposal-chat/sessions/{id}/items``   ``{items?, state?}`` — what happened without a model turn (a card button,
  a question the app itself asked) is appended here so the next turn sees it.
* ``DELETE /api/proposal-chat/sessions/{id}``

Owner-scoped like the account data (``account_data.owner_for``); kept in ``WINMATE_CHAT_SESSION_DB`` (default
``app/data/runtime/chat_sessions.sqlite``). Items are short (:data:`MAX_CONTENT`) — the model reads a few recent ones.
The proposal record still holds what the screen draws; this store holds what the model reads.
"""
from __future__ import annotations

from contextlib import contextmanager
import json
from pathlib import Path
import re
import sqlite3
import threading
import time
import uuid
from typing import Any, Dict, List, Optional

SID = re.compile(r'cs_[a-f0-9]{24}\Z')
ROLES = ('user', 'assistant')
MAX_CONTENT = 1200      # characters of one item
MAX_ITEMS = 200         # items kept per session (older ones are dropped)
MAX_APPEND = 20         # items in one append
MAX_STATE = 16000       # bytes of the state JSON
MAX_SESSIONS = 400      # sessions kept per owner (the oldest untouched ones are dropped)


class SessionError(ValueError):
    """A malformed session request (→ 422) or a session that does not exist (``missing`` → 404)."""

    def __init__(self, message: str, missing: bool = False) -> None:
        super().__init__(message)
        self.missing = missing


def clean_items(value: Any) -> List[dict]:
    """``[{role, content}]`` as stored: known roles, non-empty text, bounded length."""
    if value is None:
        return []
    if not isinstance(value, list) or len(value) > MAX_APPEND:
        raise SessionError(f'대화 항목은 한 번에 {MAX_APPEND}개까지 보낼 수 있습니다.')
    out = []
    for item in value:
        if not isinstance(item, dict) or item.get('role') not in ROLES or not isinstance(item.get('content'), str):
            raise SessionError('대화 항목 형식이 올바르지 않습니다.')
        content = ' '.join(item['content'].split())[:MAX_CONTENT]
        if content:
            out.append({'role': item['role'], 'content': content})
    return out


def clean_state(value: Any) -> dict:
    if value is None:
        return {}
    if not isinstance(value, dict):
        raise SessionError('대화 상태 형식이 올바르지 않습니다.')
    try:
        encoded = json.dumps(value, ensure_ascii=False)
    except (TypeError, ValueError):
        raise SessionError('대화 상태 형식이 올바르지 않습니다.') from None
    if len(encoded.encode('utf-8')) > MAX_STATE:
        raise SessionError('대화 상태가 너무 큽니다.')
    return json.loads(encoded)


class ChatSessionStore:
    def __init__(self, path: Path) -> None:
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        with self.db() as db:
            db.execute('PRAGMA journal_mode=WAL')
            db.executescript('''
                CREATE TABLE IF NOT EXISTS chat_sessions(
                  owner TEXT NOT NULL, id TEXT NOT NULL, proposal TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT '{}',
                  seq INTEGER NOT NULL DEFAULT 0, created_at REAL NOT NULL, updated_at REAL NOT NULL, PRIMARY KEY(owner, id));
                CREATE TABLE IF NOT EXISTS chat_items(
                  owner TEXT NOT NULL, session TEXT NOT NULL, seq INTEGER NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL,
                  at REAL NOT NULL, PRIMARY KEY(owner, session, seq));
            ''')

    @contextmanager
    def db(self, write: bool = False):
        db = sqlite3.connect(self.path, timeout=30)
        db.row_factory = sqlite3.Row
        try:
            if write:
                db.execute('BEGIN IMMEDIATE')
            yield db
            db.commit()
        except BaseException:
            db.rollback()
            raise
        finally:
            db.close()

    # ---------------------------------------------------------------- write
    def create(self, owner: str, proposal: str = '', items: Any = None, state: Any = None) -> dict:
        proposal = proposal if isinstance(proposal, str) and re.fullmatch(r'[A-Za-z0-9_.:@-]{0,200}', proposal) else ''
        rows, state = clean_items(items), clean_state(state)
        sid, now = 'cs_' + uuid.uuid4().hex[:24], time.time()
        with self.db(write=True) as db:
            db.execute('INSERT INTO chat_sessions(owner, id, proposal, state, seq, created_at, updated_at) VALUES (?,?,?,?,?,?,?)',
                       (owner, sid, proposal, json.dumps(state, ensure_ascii=False), len(rows), now, now))
            db.executemany('INSERT INTO chat_items(owner, session, seq, role, content, at) VALUES (?,?,?,?,?,?)',
                           [(owner, sid, i + 1, r['role'], r['content'], now) for i, r in enumerate(rows)])
            # an owner's oldest sessions make room (a deleted proposal leaves its session behind)
            stale = db.execute('SELECT id FROM chat_sessions WHERE owner=? ORDER BY updated_at DESC LIMIT -1 OFFSET ?', (owner, MAX_SESSIONS)).fetchall()
            for row in stale:
                db.execute('DELETE FROM chat_items WHERE owner=? AND session=?', (owner, row['id']))
                db.execute('DELETE FROM chat_sessions WHERE owner=? AND id=?', (owner, row['id']))
        return {'id': sid, 'state': state, 'count': len(rows)}

    def append(self, owner: str, sid: str, items: Any = None, state: Any = None, keep_state: bool = False) -> dict:
        """Add items and (unless ``keep_state``) replace the state. → ``{id, state, count}``"""
        rows = clean_items(items)
        new_state = None if keep_state else clean_state(state)
        now = time.time()
        with self.db(write=True) as db:
            row = self._row(db, owner, sid)
            seq = row['seq']
            db.executemany('INSERT INTO chat_items(owner, session, seq, role, content, at) VALUES (?,?,?,?,?,?)',
                           [(owner, sid, seq + i + 1, r['role'], r['content'], now) for i, r in enumerate(rows)])
            seq += len(rows)
            db.execute('DELETE FROM chat_items WHERE owner=? AND session=? AND seq<=?', (owner, sid, seq - MAX_ITEMS))
            encoded = row['state'] if new_state is None else json.dumps(new_state, ensure_ascii=False)
            db.execute('UPDATE chat_sessions SET seq=?, state=?, updated_at=? WHERE owner=? AND id=?', (seq, encoded, now, owner, sid))
        return {'id': sid, 'state': json.loads(encoded), 'count': seq}

    def delete(self, owner: str, sid: str) -> bool:
        if not isinstance(sid, str) or not SID.fullmatch(sid):
            return False
        with self.db(write=True) as db:
            db.execute('DELETE FROM chat_items WHERE owner=? AND session=?', (owner, sid))
            return db.execute('DELETE FROM chat_sessions WHERE owner=? AND id=?', (owner, sid)).rowcount > 0

    # ---------------------------------------------------------------- read
    @staticmethod
    def _row(db, owner: str, sid: Any):
        if not isinstance(sid, str) or not SID.fullmatch(sid):
            raise SessionError('대화 세션 ID가 올바르지 않습니다.')
        row = db.execute('SELECT * FROM chat_sessions WHERE owner=? AND id=?', (owner, sid)).fetchone()
        if row is None:
            raise SessionError('대화 세션을 찾지 못했습니다.', missing=True)
        return row

    def get(self, owner: str, sid: str, last: Optional[int] = None) -> dict:
        """The session with its items in order (``last``: only the most recent n)."""
        with self.db() as db:
            row = self._row(db, owner, sid)
            if last is None:
                items = db.execute('SELECT role, content FROM chat_items WHERE owner=? AND session=? ORDER BY seq', (owner, sid)).fetchall()
            else:
                items = db.execute('SELECT role, content FROM chat_items WHERE owner=? AND session=? ORDER BY seq DESC LIMIT ?',
                                   (owner, sid, max(0, int(last)))).fetchall()[::-1]
        return {'id': row['id'], 'proposal': row['proposal'], 'state': json.loads(row['state'] or '{}'), 'count': row['seq'],
                'items': [{'role': r['role'], 'content': r['content']} for r in items]}


_DEFAULT: Dict[str, ChatSessionStore] = {}
_DEFAULT_LOCK = threading.Lock()


def store_for(app: Any) -> ChatSessionStore:
    """The app's session store — ``app.state.chat_sessions`` when the app set one up, else one at the configured path."""
    store = getattr(app.state, 'chat_sessions', None)
    if store is not None:
        return store
    import os
    path = os.environ.get('WINMATE_CHAT_SESSION_DB') or str(Path(__file__).resolve().parents[1] / 'data/runtime/chat_sessions.sqlite')
    with _DEFAULT_LOCK:
        if path not in _DEFAULT:
            _DEFAULT[path] = ChatSessionStore(Path(path))
        return _DEFAULT[path]
