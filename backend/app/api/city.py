
from typing import Annotated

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
)
from app.services.city_service import (
    CityError,
    purchase_building,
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
    current_user: User = Depends(get_current_user),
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
        )
        for purchase, building in results
    ]
