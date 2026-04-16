import pandas as pd
import os
from typing import Optional

DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "creators.csv")


def load_creators() -> pd.DataFrame:
    df = pd.read_csv(DATA_PATH)
    df["niche"] = df["niche"].apply(lambda x: [n.strip() for n in str(x).split(";")] if pd.notna(x) else [])
    df["content_style"] = df["content_style"].apply(lambda x: [s.strip() for s in str(x).split(";")] if pd.notna(x) else [])
    df["email"] = df["email"].apply(lambda x: x if pd.notna(x) and str(x).strip() != "" else None)
    return df


def get_all_creators() -> list[dict]:
    df = load_creators()
    return df.to_dict(orient="records")


def get_creator_by_id(creator_id: int) -> Optional[dict]:
    df = load_creators()
    row = df[df["id"] == creator_id]
    if row.empty:
        return None
    return row.iloc[0].to_dict()


def filter_creators(
    niches: Optional[list[str]] = None,
    platforms: Optional[list[str]] = None,
    min_followers: Optional[int] = None,
    max_followers: Optional[int] = None,
    min_engagement: Optional[float] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = None,
    sort_order: str = "desc"
) -> list[dict]:
    df = load_creators()

    if niches:
        niche_lower = [n.lower() for n in niches]
        mask = df["niche"].apply(lambda tags: any(t.lower() in niche_lower for t in tags))
        df = df[mask]

    if platforms:
        platform_lower = [p.lower() for p in platforms]
        df = df[df["platform"].str.lower().isin(platform_lower)]

    if min_followers is not None:
        df = df[df["followers"] >= min_followers]

    if max_followers is not None:
        df = df[df["followers"] <= max_followers]

    if min_engagement is not None:
        df = df[df["engagement_rate"] >= min_engagement]

    if search:
        search_lower = search.lower()
        df = df[
            df["name"].str.lower().str.contains(search_lower, na=False) |
            df["location"].str.lower().str.contains(search_lower, na=False)
        ]

    if sort_by and sort_by in df.columns:
        ascending = sort_order.lower() == "asc"
        df = df.sort_values(by=sort_by, ascending=ascending)

    return df.to_dict(orient="records")


def get_all_niches() -> list[str]:
    df = load_creators()
    all_niches = set()
    for tags in df["niche"]:
        for tag in tags:
            all_niches.add(tag)
    return sorted(all_niches)


def get_all_platforms() -> list[str]:
    df = load_creators()
    return sorted(df["platform"].unique().tolist())


def compute_score(creator: dict, campaign_niches: list[str]) -> float:
    niche_match = sum(1 for n in creator.get("niche", []) if n.lower() in [cn.lower() for cn in campaign_niches])
    niche_score = min(niche_match / max(len(campaign_niches), 1), 1.0) * 40

    followers = creator.get("followers", 0)
    if followers >= 1000000:
        follower_score = 30
    elif followers >= 500000:
        follower_score = 25
    elif followers >= 100000:
        follower_score = 20
    elif followers >= 50000:
        follower_score = 15
    else:
        follower_score = 10

    engagement = creator.get("engagement_rate", 0)
    engagement_score = min(engagement / 7.0, 1.0) * 30

    return round(niche_score + follower_score + engagement_score, 1)


def detect_data_issues(creators: list[dict]) -> list[dict]:
    flagged = []
    for c in creators:
        issues = []

        if not c.get("email"):
            issues.append("Missing email address")

        eng = c.get("engagement_rate", 0)
        followers = c.get("followers", 0)

        if followers > 500000 and eng < 2.0:
            issues.append("Suspiciously low engagement for follower count")

        if eng > 8.0:
            issues.append("Unusually high engagement rate — verify authenticity")

        if followers > 0 and c.get("avg_views", 0) / followers > 0.5:
            issues.append("View-to-follower ratio seems unusually high")

        if not c.get("niche") or len(c.get("niche", [])) == 0:
            issues.append("Missing niche tags")

        if not c.get("location") or str(c.get("location", "")).strip() == "":
            issues.append("Missing location")

        if issues:
            flagged.append({
                "creator_id": c["id"],
                "creator_name": c["name"],
                "issues": issues
            })

    return flagged
