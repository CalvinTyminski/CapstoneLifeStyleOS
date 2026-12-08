
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class StoreItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)
    price: Decimal = Field(
        gt=Decimal("0"),
        max_digits=12,
        decimal_places=2,
        allow_inf_nan=False,
    )
    category: str = Field(min_length=1, max_length=50)


class StoreItemUpdate(BaseModel):
    name: str | None = Field(
        default=None, min_length=1, max_length=100
    )
    description: str | None = Field(
        default=None, max_length=500
    )
    price: Decimal | None = Field(
        default=None,
        gt=Decimal("0"),
        max_digits=12,
        decimal_places=2,
        allow_inf_nan=False,
    )
    category: str | None = Field(
        default=None, min_length=1, max_length=50
    )
    is_active: bool | None = None


class StoreItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    price: Decimal
    category: str
    is_active: bool 


class PurchaseRequest(BaseModel):
    item_id: int = Field(gt=0)


class PurchaseResponse(BaseModel):
    purchase_id: int
    transaction_id: UUID
    item_id: int
    amount_paid: Decimal
    balance: Decimal
    already_processed: bool


class PurchaseHistoryItem(BaseModel):
    purchase_id: int
    transaction_id: UUID
    item_id: int
    item_name: str
    amount_paid: Decimal
    purchased_at: str
