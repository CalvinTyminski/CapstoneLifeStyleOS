
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CityBuildingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    category: str
    price: Decimal
    emoji: str


class CityPurchaseRequest(BaseModel):
    building_id: int = Field(gt=0)


class CityPurchaseResponse(BaseModel):
    purchase_id: int
    transaction_id: UUID
    building_id: int
    amount_paid: Decimal
    balance: Decimal
    already_processed: bool


class MyCityBuildingResponse(BaseModel):
    purchase_id: int
    building_id: int
    name: str
    description: str
    category: str
    emoji: str
    amount_paid: Decimal
    purchased_at: str
    level: int
    next_upgrade_price: Decimal | None = None

class CityUpgradeRequest(BaseModel):
    building_id: int = Field(gt=0)
    target_level: int = Field(ge=2, le=3)


class CityUpgradeResponse(BaseModel):
    upgrade_id: int
    purchase_id: int
    building_id: int
    transaction_id: UUID
    previous_level: int
    new_level: int
    amount_paid: Decimal
    balance: Decimal
    already_processed: bool