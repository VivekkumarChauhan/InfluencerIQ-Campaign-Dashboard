from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from services import creator_service

router = APIRouter(prefix="/api/creators", tags=["creators"])


@router.get("")
def list_creators(
    niches: Optional[str] = Query(None, description="Comma-separated niches"),
    platforms: Optional[str] = Query(None, description="Comma-separated platforms"),
    min_followers: Optional[int] = None,
    max_followers: Optional[int] = None,
    min_engagement: Optional[float] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = None,
    sort_order: str = "desc"
):
    niche_list = [n.strip() for n in niches.split(",")] if niches else None
    platform_list = [p.strip() for p in platforms.split(",")] if platforms else None

    creators = creator_service.filter_creators(
        niches=niche_list,
        platforms=platform_list,
        min_followers=min_followers,
        max_followers=max_followers,
        min_engagement=min_engagement,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order
    )
    return {"creators": creators, "total": len(creators)}


@router.get("/niches")
def get_niches():
    return {"niches": creator_service.get_all_niches()}


@router.get("/platforms")
def get_platforms():
    return {"platforms": creator_service.get_all_platforms()}


@router.get("/{creator_id}")
def get_creator(creator_id: int):
    creator = creator_service.get_creator_by_id(creator_id)
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    return creator
