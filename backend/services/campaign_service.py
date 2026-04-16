import json
import os
import uuid
from datetime import datetime
from typing import Optional

DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "campaigns.json")


def _load_campaigns() -> list[dict]:
    if not os.path.exists(DATA_PATH):
        return []
    with open(DATA_PATH, "r") as f:
        return json.load(f)


def _save_campaigns(campaigns: list[dict]):
    with open(DATA_PATH, "w") as f:
        json.dump(campaigns, f, indent=2)


def get_all_campaigns() -> list[dict]:
    return _load_campaigns()


def get_campaign_by_id(campaign_id: str) -> Optional[dict]:
    campaigns = _load_campaigns()
    for c in campaigns:
        if c["id"] == campaign_id:
            return c
    return None


def create_campaign(code: str, name: str, niches: list[str]) -> dict:
    campaigns = _load_campaigns()

    campaign = {
        "id": str(uuid.uuid4()),
        "code": code.upper(),
        "name": name,
        "niches": niches,
        "created_at": datetime.now().isoformat(),
        "decisions": {
            "shortlisted": [],
            "backup": [],
            "rejected": []
        }
    }

    campaigns.append(campaign)
    _save_campaigns(campaigns)
    return campaign


def update_campaign(campaign_id: str, **kwargs) -> Optional[dict]:
    campaigns = _load_campaigns()
    for i, c in enumerate(campaigns):
        if c["id"] == campaign_id:
            for key, value in kwargs.items():
                if value is not None:
                    campaigns[i][key] = value
            _save_campaigns(campaigns)
            return campaigns[i]
    return None


def set_decision(campaign_id: str, creator_id: int, status: str) -> Optional[dict]:
    campaigns = _load_campaigns()
    for i, c in enumerate(campaigns):
        if c["id"] == campaign_id:
            decisions = c.get("decisions", {"shortlisted": [], "backup": [], "rejected": []})

            for key in ["shortlisted", "backup", "rejected"]:
                if creator_id in decisions.get(key, []):
                    decisions[key].remove(creator_id)

            if status != "none" and status in decisions:
                decisions[status].append(creator_id)

            campaigns[i]["decisions"] = decisions
            _save_campaigns(campaigns)
            return campaigns[i]
    return None


def delete_campaign(campaign_id: str) -> bool:
    campaigns = _load_campaigns()
    filtered = [c for c in campaigns if c["id"] != campaign_id]
    if len(filtered) == len(campaigns):
        return False
    _save_campaigns(filtered)
    return True
