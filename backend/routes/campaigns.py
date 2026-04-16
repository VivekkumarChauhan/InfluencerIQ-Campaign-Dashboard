from fastapi import APIRouter, HTTPException
from models.schemas import CampaignCreate, CampaignUpdate, DecisionRequest
from services import campaign_service

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])


@router.get("")
def list_campaigns():
    return campaign_service.get_all_campaigns()


@router.post("")
def create_campaign(data: CampaignCreate):
    campaign = campaign_service.create_campaign(
        code=data.code,
        name=data.name,
        niches=data.niches
    )
    return campaign


@router.get("/{campaign_id}")
def get_campaign(campaign_id: str):
    campaign = campaign_service.get_campaign_by_id(campaign_id)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


@router.put("/{campaign_id}")
def update_campaign(campaign_id: str, data: CampaignUpdate):
    updates = data.model_dump(exclude_none=True)
    campaign = campaign_service.update_campaign(campaign_id, **updates)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


@router.post("/{campaign_id}/decisions")
def set_decision(campaign_id: str, data: DecisionRequest):
    campaign = campaign_service.set_decision(
        campaign_id=campaign_id,
        creator_id=data.creator_id,
        status=data.status
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


@router.delete("/{campaign_id}")
def delete_campaign(campaign_id: str):
    success = campaign_service.delete_campaign(campaign_id)
    if not success:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return {"message": "Campaign deleted"}
