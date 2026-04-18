"""
Clinics Router
Searches for GPs and specialists using the HealthDirect Australia API.
Falls back to mock data if the API is unavailable (safe for Sprint 2/3 demos).
"""

from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel
from typing import Optional, Literal
import httpx
import os

router = APIRouter()

# HealthDirect API base URL (register at developer.healthdirect.gov.au)
HEALTHDIRECT_BASE = "https://healthdirect.gov.au/api/organisation"
HEALTHDIRECT_KEY  = os.getenv("HEALTHDIRECT_API_KEY", "")


class Clinic(BaseModel):
    id: str
    name: str
    address: str
    suburb: str
    phone: Optional[str]
    hours: Optional[str]
    billing: Literal["bulk", "private", "mixed", "unknown"]
    type: Literal["GP", "Specialist", "Other"]
    latitude: Optional[float]
    longitude: Optional[float]
    distance_km: Optional[float]


# ── Mock data (used as fallback or for local development) ─────────────────────
MOCK_CLINICS: list[Clinic] = [
    Clinic(id="1", name="QUT Health Clinic",         suburb="Kelvin Grove",    address="Victoria Park Rd, Kelvin Grove QLD 4059", phone="07 3138 5000", hours="Mon–Fri 8am–5pm",                        billing="bulk",    type="GP",         latitude=-27.4548, longitude=153.0075, distance_km=0.5),
    Clinic(id="2", name="City Medical Centre",        suburb="Brisbane CBD",    address="100 Ann St, Brisbane QLD 4000",           phone="07 3220 0100", hours="Mon–Fri 7:30am–6pm, Sat 8am–1pm",       billing="bulk",    type="GP",         latitude=-27.4679, longitude=153.0231, distance_km=1.2),
    Clinic(id="3", name="Spring Hill Medical",        suburb="Spring Hill",     address="23 Leichhardt St, Spring Hill QLD 4000",  phone="07 3831 1999", hours="Mon–Fri 8am–5:30pm",                    billing="private", type="GP",         latitude=-27.4611, longitude=153.0202, distance_km=1.8),
    Clinic(id="4", name="Brisbane Specialist Centre", suburb="Fortitude Valley",address="700 Ann St, Fortitude Valley QLD 4006",   phone="07 3252 2000", hours="Mon–Fri 9am–5pm",                       billing="private", type="Specialist", latitude=-27.4582, longitude=153.0325, distance_km=2.1),
    Clinic(id="5", name="South Bank Health",          suburb="South Bank",      address="11 Grey St, South Bank QLD 4101",         phone="07 3846 1000", hours="Mon–Sat 8am–6pm",                       billing="bulk",    type="GP",         latitude=-27.4786, longitude=153.0194, distance_km=2.4),
    Clinic(id="6", name="Merivale Family Practice",   suburb="South Brisbane",  address="20 Merivale St, South Brisbane QLD 4101", phone="07 3844 5555", hours="Mon–Fri 8am–5pm",                       billing="mixed",   type="GP",         latitude=-27.4826, longitude=153.0201, distance_km=2.8),
    Clinic(id="7", name="Valley Specialist Clinic",   suburb="New Farm",        address="1 James St, New Farm QLD 4005",           phone="07 3358 2222", hours="Mon–Fri 9am–5pm",                       billing="private", type="Specialist", latitude=-27.4645, longitude=153.0402, distance_km=3.5),
    Clinic(id="8", name="Woolloongabba Medical",      suburb="Woolloongabba",   address="25 Logan Rd, Woolloongabba QLD 4102",     phone="07 3391 1000", hours="Mon–Fri 7am–7pm, Sat 8am–2pm",         billing="bulk",    type="GP",         latitude=-27.4931, longitude=153.0316, distance_km=4.2),
]


async def _fetch_healthdirect(suburb: str, billing: str, clinic_type: str) -> list[Clinic]:
    """
    Call the HealthDirect API.
    Returns empty list on failure so the caller can fall back to mock data.
    """
    if not HEALTHDIRECT_KEY:
        return []
    params = {
        "keyword": suburb or "Brisbane",
        "type": "GP" if clinic_type == "GP" else "specialist",
        "pageSize": 20,
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                HEALTHDIRECT_BASE,
                params=params,
                headers={"Authorization": f"Bearer {HEALTHDIRECT_KEY}"},
            )
            resp.raise_for_status()
            raw = resp.json().get("results", [])
    except Exception:
        return []

    clinics = []
    for r in raw:
        # Normalise HealthDirect response shape to our Clinic model
        clinics.append(Clinic(
            id=str(r.get("id", "")),
            name=r.get("name", ""),
            address=r.get("address", {}).get("addressLine1", ""),
            suburb=r.get("address", {}).get("suburb", ""),
            phone=r.get("contactDetails", {}).get("phone", None),
            hours=None,   # HealthDirect does not always expose hours
            billing="bulk" if r.get("bulkBilling") else "private",
            type="GP" if "gp" in r.get("type", "").lower() else "Specialist",
            latitude=r.get("location", {}).get("lat"),
            longitude=r.get("location", {}).get("lng"),
            distance_km=None,
        ))
    return clinics


@router.get("", response_model=list[Clinic])
async def search_clinics(
    suburb:  str  = Query(default="",      description="Suburb or postcode to search near"),
    billing: str  = Query(default="all",   description="all | bulk | private | mixed"),
    type:    str  = Query(default="all",   description="all | GP | Specialist"),
):
    """
    Return a filtered list of clinics.
    Tries HealthDirect API first; falls back to mock data for development.
    """
    # Try live API
    live = await _fetch_healthdirect(suburb, billing, type)
    source = live if live else MOCK_CLINICS

    # Filter
    results = [
        c for c in source
        if (billing == "all" or c.billing == billing)
        and (type == "all" or c.type == type)
        and (not suburb or suburb.lower() in (c.suburb or "").lower() or suburb.lower() in (c.address or "").lower())
    ]

    return results
