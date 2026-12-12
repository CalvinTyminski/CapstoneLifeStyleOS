from typing import Annotated
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict
from app.core.permissions import (
    require_admin,
    require_regular_user,
)

from fastapi import (
    APIRouter,
    Depends,
    Header,
    HTTPException,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.city_building import CityBuilding
from app.models.city_purchase import CityPurchase
from app.schemas.city import (
    CityBuildingResponse,
    CityPurchaseRequest,
    CityPurchaseResponse,
    MyCityBuildingResponse,
    CityUpgradeRequest,
    CityUpgradeResponse,
)
from app.services.city_service import (
    CityError,
    purchase_building,
    upgrade_building,
    get_upgrade_price,
)


router = APIRouter(
    prefix="/api/city",
    tags=["City"],
)


@router.get(
    "/buildings",
    response_model=list[CityBuildingResponse],
)
def list_city_buildings(
    db: Session = Depends(get_db),
):
    return db.execute(
        select(CityBuilding)
        .where(CityBuilding.is_active.is_(True))
        .order_by(CityBuilding.id)
    ).scalars().all()


@router.post(
    "/purchases",
    response_model=CityPurchaseResponse,
)
def create_city_purchase(
    data: CityPurchaseRequest,
    idempotency_key: Annotated[
        str,
        Header(
            alias="Idempotency-Key",
            min_length=8,
            max_length=64,
        ),
    ],
    current_user: User = Depends(require_regular_user),
    db: Session = Depends(get_db),
):
    try:
        return purchase_building(
            db=db,
            user_id=current_user.id,
            building_id=data.building_id,
            idempotency_key=idempotency_key,
        )
    except CityError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        )


@router.get(
    "/my-buildings",
    response_model=list[MyCityBuildingResponse],
)
def list_my_city_buildings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    results = db.execute(
        select(CityPurchase, CityBuilding)
        .join(
            CityBuilding,
            CityPurchase.building_id == CityBuilding.id,
        )
        .where(CityPurchase.user_id == current_user.id)
        .order_by(
            CityPurchase.purchased_at.desc(),
            CityPurchase.id.desc(),
        )
        .limit(100)
    ).all()

    return [
        MyCityBuildingResponse(
            purchase_id=purchase.id,
            building_id=building.id,
            name=building.name,
            description=building.description,
            category=building.category,
            emoji=building.emoji,
            amount_paid=purchase.amount_paid,
            purchased_at=purchase.purchased_at.isoformat(),
            level=purchase.level,
            next_upgrade_price=(
                get_upgrade_price(
                    building.price,
                    purchase.level + 1,
                )
                if purchase.level < 3 and building.is_active
                else None
            ),
        )
        for purchase, building in results
    ]

@router.post(
    "/upgrades",
    response_model=CityUpgradeResponse,
)
def create_city_upgrade(
    data: CityUpgradeRequest,
    idempotency_key: Annotated[
        str,
        Header(
            alias="Idempotency-Key",
            min_length=8,
            max_length=64,
        ),
    ],
    current_user: User = Depends(require_regular_user),
    db: Session = Depends(get_db),
):
    try:
        return upgrade_building(
            db=db,
            user_id=current_user.id,
            building_id=data.building_id,
            target_level=data.target_level,
            idempotency_key=idempotency_key,
        )

    except CityError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        )

class AdminCityBuildingResponse(CityBuildingResponse):
    is_active: bool


class AdminCityBuildingUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    price: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2, le=Decimal("3333333333.33"), allow_inf_nan=False)
    is_active: bool | None = None


@router.get("/admin/buildings", response_model=list[AdminCityBuildingResponse])
def list_admin_buildings(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.execute(select(CityBuilding).order_by(CityBuilding.id)).scalars().all()


@router.patch("/admin/buildings/{building_id}", response_model=AdminCityBuildingResponse)
def update_admin_building(
    building_id: int,
    data: AdminCityBuildingUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    building = db.get(CityBuilding, building_id)
    if building is None:
        raise HTTPException(status_code=404, detail="Building not found")
    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if value is None:
            raise HTTPException(status_code=422, detail=f"{field} cannot be null")
        setattr(building, field, value)
    try:
        db.commit()
        db.refresh(building)
    except Exception:
        db.rollback()
        raise
    return building

