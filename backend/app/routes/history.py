"""Writing history retrieval and deletion endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import WritingHistory
from app.schemas import DeleteHistoryResponse, HistoryItemResponse, HistoryListResponse

router = APIRouter(prefix="/api/v1/history", tags=["History"])


@router.get("", response_model=HistoryListResponse)
def list_history(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> HistoryListResponse:
    """Return persisted writing history ordered from newest to oldest."""
    total = db.scalar(select(func.count(WritingHistory.id))) or 0
    rows = db.scalars(
        select(WritingHistory)
        .order_by(desc(WritingHistory.created_at), desc(WritingHistory.id))
        .offset(offset)
        .limit(limit)
    ).all()

    return HistoryListResponse(
        items=[HistoryItemResponse.model_validate(row) for row in rows],
        total=int(total),
        limit=limit,
        offset=offset,
    )


@router.delete("/{entry_id}", response_model=DeleteHistoryResponse)
def delete_history_entry(
    entry_id: int,
    db: Session = Depends(get_db),
) -> DeleteHistoryResponse:
    """Delete a single writing history entry by ID."""
    record = db.get(WritingHistory, entry_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Writing history entry not found.",
        )

    db.delete(record)
    db.commit()
    return DeleteHistoryResponse(deleted=True, id=entry_id)
