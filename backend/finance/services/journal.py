"""
Double-entry journal service.

Every financial mutation (invoice issued, payment received, refund, etc.)
should post through `post_batch`, which enforces debits == credits and
assigns all lines a shared batch_id. Reversals use `reverse_batch` to
emit inverse entries tagged with `reversed_by`.
"""
from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Iterable

from django.db import transaction

from finance.models import LedgerEntry


class JournalError(Exception):
    pass


def _q(v) -> Decimal:
    if v is None:
        return Decimal('0')
    if isinstance(v, Decimal):
        return v
    return Decimal(str(v))


@transaction.atomic
def post_batch(
    *,
    organization,
    entry_date,
    lines: Iterable[dict],
    reference_type: str = '',
    reference_id: int | None = None,
    currency=None,
    notes: str = '',
) -> str:
    """
    Post a balanced batch of ledger entries.

    lines: iterable of dicts with keys:
        account_code (str, required)
        account_name (str, required)
        debit (Decimal | number, optional, default 0)
        credit (Decimal | number, optional, default 0)

    Returns the batch_id string.
    """
    materialized = list(lines)
    if not materialized:
        raise JournalError('post_batch: no lines provided.')

    debits = Decimal('0')
    credits = Decimal('0')
    for line in materialized:
        d = _q(line.get('debit'))
        c = _q(line.get('credit'))
        if d < 0 or c < 0:
            raise JournalError('post_batch: negative amounts not allowed.')
        if d and c:
            raise JournalError('post_batch: a single line cannot have both debit and credit.')
        if not d and not c:
            raise JournalError('post_batch: every line must have either debit or credit.')
        debits += d
        credits += c

    if debits != credits:
        raise JournalError(
            f'post_batch: unbalanced batch (debits={debits} credits={credits}).'
        )

    batch_id = uuid.uuid4().hex[:32]

    for line in materialized:
        LedgerEntry.objects.create(
            organization=organization,
            batch_id=batch_id,
            entry_date=entry_date,
            account_code=line['account_code'],
            account_name=line['account_name'],
            debit=_q(line.get('debit')),
            credit=_q(line.get('credit')),
            currency=currency,
            reference_type=reference_type,
            reference_id=reference_id,
            notes=notes,
        )

    return batch_id


@transaction.atomic
def reverse_batch(batch_id: str, *, entry_date=None, notes: str = '') -> str:
    """
    Post inverse entries for every line in the given batch and mark the
    originals as reversed. Returns the new batch_id of the reversal.
    """
    originals = list(
        LedgerEntry.objects.select_for_update().filter(batch_id=batch_id, reversed=False)
    )
    if not originals:
        raise JournalError(f'reverse_batch: batch {batch_id} has no un-reversed entries.')

    new_batch_id = uuid.uuid4().hex[:32]
    org = originals[0].organization
    eff_date = entry_date or originals[0].entry_date

    for orig in originals:
        inverse = LedgerEntry.objects.create(
            organization=org,
            batch_id=new_batch_id,
            entry_date=eff_date,
            account_code=orig.account_code,
            account_name=orig.account_name,
            # Flip debit/credit
            debit=orig.credit,
            credit=orig.debit,
            currency=orig.currency,
            reference_type=orig.reference_type,
            reference_id=orig.reference_id,
            notes=notes or f'Reversal of batch {batch_id}',
        )
        orig.reversed = True
        orig.reversed_by = inverse
        orig.save(update_fields=['reversed', 'reversed_by', 'updated_at'])

    return new_batch_id
