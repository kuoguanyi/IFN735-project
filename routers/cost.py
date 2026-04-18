"""
Cost Calculator Router
Estimates out-of-pocket gap fees using MBS rebate logic and OSHC coverage rates.
"""

from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional

router = APIRouter()


# ── MBS schedule fees (current as of April 2026) ─────────────────────────────
MBS_ITEMS = {
    "23":    {"desc": "GP consult — short (<10 min)",        "fee": 39.10,   "rebate": 19.55},
    "36":    {"desc": "GP consult — standard (20–39 min)",   "fee": 82.90,   "rebate": 41.45},
    "44":    {"desc": "GP consult — extended (>40 min)",     "fee": 122.15,  "rebate": 61.10},
    "104":   {"desc": "Specialist — initial consult",        "fee": 290.00,  "rebate": 145.00},
    "105":   {"desc": "Specialist — follow-up",              "fee": 145.00,  "rebate": 72.50},
    "65070": {"desc": "Pathology — full blood count",        "fee": 28.50,   "rebate": 14.25},
    "55054": {"desc": "Radiology — chest X-ray",             "fee": 65.00,   "rebate": 32.50},
}

# Approximate OSHC coverage rates (indicative — users should verify with their provider)
OSHC_RATES = {
    "Medibank":     0.85,
    "Bupa":         0.80,
    "Allianz Care": 0.85,
    "AHM":          0.80,
    "NIB":          0.80,
    "CBHS":         0.85,
    "Not sure":     0.80,   # Conservative default
}


class CostRequest(BaseModel):
    mbs_item_code: str         = Field(...,  description="MBS item number, e.g. '36'")
    oshc_provider: str         = Field(...,  description="OSHC provider name")
    clinic_fee: Optional[float]= Field(None, description="Clinic's actual charge; falls back to MBS schedule fee if omitted")
    bulk_billed: bool          = Field(False, description="True if the clinic bulk-bills — patient pays nothing")


class CostBreakdown(BaseModel):
    mbs_item_code:     str
    description:       str
    clinic_fee:        float
    mbs_rebate:        float
    oshc_coverage:     float
    your_gap:          float
    is_bulk_billed:    bool
    disclaimer:        str


@router.post("", response_model=CostBreakdown)
def calculate_cost(req: CostRequest):
    """
    Calculate the estimated out-of-pocket (gap) fee for a medical visit.

    Formula:
        gap = clinic_fee − mbs_rebate − oshc_coverage
    Where:
        oshc_coverage = max(0, (clinic_fee − mbs_rebate) × oshc_rate)
    """
    item = MBS_ITEMS.get(req.mbs_item_code)
    if not item:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail=f"MBS item '{req.mbs_item_code}' not found")

    oshc_rate = OSHC_RATES.get(req.oshc_provider, 0.80)
    fee       = req.clinic_fee if req.clinic_fee is not None else item["fee"]
    mbs       = item["rebate"]

    if req.bulk_billed:
        oshc_coverage = 0.0
        gap           = 0.0
    else:
        after_mbs     = max(0.0, fee - mbs)
        oshc_coverage = round(min(after_mbs, after_mbs * oshc_rate), 2)
        gap           = round(max(0.0, fee - mbs - oshc_coverage), 2)

    return CostBreakdown(
        mbs_item_code  = req.mbs_item_code,
        description    = item["desc"],
        clinic_fee     = round(fee, 2),
        mbs_rebate     = round(mbs, 2),
        oshc_coverage  = oshc_coverage,
        your_gap       = gap,
        is_bulk_billed = req.bulk_billed,
        disclaimer     = (
            "This is an estimate only. Actual costs depend on your specific OSHC policy, "
            "the clinic's billing practices, and the services provided. Always confirm with "
            "your provider before your appointment."
        ),
    )


@router.get("/mbs-items")
def list_mbs_items():
    """Return all supported MBS item numbers with descriptions and fees."""
    return [
        {"code": code, **data}
        for code, data in MBS_ITEMS.items()
    ]


@router.get("/oshc-providers")
def list_oshc_providers():
    """Return supported OSHC providers and their indicative coverage rates."""
    return [
        {"name": name, "indicative_rate": rate}
        for name, rate in OSHC_RATES.items()
    ]
