from fastapi import APIRouter
from models.schemas import AIRecommendRequest, AIDetectRequest
from services import creator_service, ai_service, campaign_service

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.get("/status")
def ai_status():
    return {"configured": ai_service.is_configured()}


@router.post("/recommend")
def recommend_creators(data: AIRecommendRequest):
    campaign = campaign_service.get_campaign_by_id(data.campaign_id)
    if not campaign:
        return {"success": False, "error": "Campaign not found", "recommendations": []}

    creators = creator_service.get_all_creators()

    for c in creators:
        c["score"] = creator_service.compute_score(c, campaign["niches"])

    creators.sort(key=lambda x: x.get("score", 0), reverse=True)

    result = ai_service.get_recommendations(creators, campaign["niches"], data.top_n)

    if result["success"]:
        creator_map = {c["id"]: c for c in creators}
        for rec in result.get("recommendations", []):
            cid = rec.get("creator_id")
            if cid in creator_map:
                rec["creator"] = creator_map[cid]

    return result


@router.post("/detect-issues")
def detect_issues(data: AIDetectRequest):
    creators = creator_service.get_all_creators()

    if data.creator_ids:
        creators = [c for c in creators if c["id"] in data.creator_ids]

    basic_issues = creator_service.detect_data_issues(creators)

    ai_result = ai_service.analyze_data_quality(creators)

    if ai_result["success"]:
        ai_issues_map = {}
        for item in ai_result.get("analysis", []):
            cid = item.get("creator_id")
            ai_issues_map[cid] = item

        merged = []
        seen_ids = set()

        for basic in basic_issues:
            cid = basic["creator_id"]
            seen_ids.add(cid)
            if cid in ai_issues_map:
                ai_item = ai_issues_map[cid]
                combined_issues = list(set(basic["issues"] + ai_item.get("issues", [])))
                merged.append({
                    "creator_id": cid,
                    "creator_name": basic["creator_name"],
                    "severity": ai_item.get("severity", "medium"),
                    "issues": combined_issues
                })
            else:
                merged.append({**basic, "severity": "low"})

        for cid, ai_item in ai_issues_map.items():
            if cid not in seen_ids:
                merged.append(ai_item)

        return {
            "success": True,
            "flagged_creators": merged,
            "summary": ai_result.get("summary", ""),
            "total_flagged": len(merged)
        }

    return {
        "success": True,
        "flagged_creators": [
            {**item, "severity": "low"} for item in basic_issues
        ],
        "summary": "Basic data validation completed (AI analysis unavailable).",
        "total_flagged": len(basic_issues),
        "ai_error": ai_result.get("error")
    }
