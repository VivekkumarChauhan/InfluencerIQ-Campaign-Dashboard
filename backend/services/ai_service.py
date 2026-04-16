import os
import json
from openai import OpenAI

def get_api_key() -> str:
    env_key = os.environ.get("OPENAI_API_KEY", "").strip()
    if env_key:
        return env_key
    # Fallback to hardcoded key if env is empty
    return ""

def is_configured() -> bool:
    return bool(get_api_key())

def get_client() -> OpenAI:
    return OpenAI(api_key=get_api_key())


def get_recommendations(creators: list[dict], campaign_niches: list[str], top_n: int = 10) -> dict:
    if not is_configured():
        return {
            "success": False,
            "error": "OpenAI API key not configured. Set OPENAI_API_KEY environment variable.",
            "recommendations": []
        }

    scored = []
    for c in creators:
        niche_match = any(n.lower() in [cn.lower() for cn in campaign_niches] for n in c.get("niche", []))
        if niche_match:
            scored.append(c)

    if not scored:
        scored = creators[:20]

    creator_summaries = []
    for c in scored[:30]:
        creator_summaries.append(
            f"ID:{c['id']} | {c['name']} | {c['platform']} | "
            f"Niches: {', '.join(c.get('niche', []))} | "
            f"Followers: {c.get('followers', 0):,} | "
            f"Engagement: {c.get('engagement_rate', 0)}% | "
            f"Avg Views: {c.get('avg_views', 0):,} | "
            f"Location: {c.get('location', 'Unknown')}"
        )

    system_prompt = (
        "You are a senior influencer marketing strategist. "
        "Analyze creator profiles and recommend the best matches for a campaign. "
        "Consider niche relevance, engagement quality, audience size, and content style. "
        "Return your response as valid JSON with this exact structure: "
        '{"recommendations": [{"creator_id": <int>, "rank": <int>, "reason": "<brief reasoning>", "confidence": "<high|medium|low>"}]}. '
        f"Return the top {top_n} recommendations ranked by fit. Be specific in your reasoning."
    )

    user_prompt = (
        f"Campaign targeting niches: {', '.join(campaign_niches)}\n\n"
        f"Available creators:\n" + "\n".join(creator_summaries)
    )

    try:
        client = get_client()
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )

        result = json.loads(response.choices[0].message.content)
        return {
            "success": True,
            "recommendations": result.get("recommendations", []),
            "tokens_used": response.usage.total_tokens if response.usage else 0
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "recommendations": []
        }


def analyze_data_quality(creators: list[dict]) -> dict:
    if not is_configured():
        return {
            "success": False,
            "error": "OpenAI API key not configured. Set OPENAI_API_KEY environment variable.",
            "analysis": []
        }

    sample = creators[:25]
    creator_data = []
    for c in sample:
        creator_data.append({
            "id": c["id"],
            "name": c["name"],
            "platform": c.get("platform", ""),
            "niches": c.get("niche", []),
            "followers": c.get("followers", 0),
            "engagement_rate": c.get("engagement_rate", 0),
            "email": c.get("email", ""),
            "avg_views": c.get("avg_views", 0),
            "location": c.get("location", "")
        })

    system_prompt = (
        "You are a data quality analyst for an influencer marketing platform. "
        "Analyze creator profiles for data quality issues, inconsistencies, and red flags. "
        "Look for: missing critical fields, suspicious metrics (fake followers indicators), "
        "inconsistent engagement-to-follower ratios, and any other anomalies. "
        "Return your response as valid JSON with this structure: "
        '{"analysis": [{"creator_id": <int>, "creator_name": "<name>", "severity": "<high|medium|low>", '
        '"issues": ["<issue description>"]}], '
        '"summary": "<overall data quality assessment>"}'
    )

    try:
        client = get_client()
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Analyze these creator profiles:\n{json.dumps(creator_data, indent=2)}"}
            ],
            temperature=0.2,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )

        result = json.loads(response.choices[0].message.content)
        return {
            "success": True,
            "analysis": result.get("analysis", []),
            "summary": result.get("summary", ""),
            "tokens_used": response.usage.total_tokens if response.usage else 0
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "analysis": []
        }
