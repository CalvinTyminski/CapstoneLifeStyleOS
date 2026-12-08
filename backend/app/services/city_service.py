from decimal import Decimal
from app.models.city_upgrade import CityUpgrade
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.wallet import Wallet
from app.models.ledger import LedgerEntry
from app.models.city_building import CityBuilding
from app.models.city_purchase import CityPurchase

UPGRADE_MULTIPLIERS = {
    2: Decimal("1.50"),
    3: Decimal("3.00"),
}


def get_upgrade_price(
    base_price: Decimal,
    target_level: int,
) -> Decimal:
    multiplier = UPGRADE_MULTIPLIERS.get(target_level)

    if multiplier is None:
        raise CityError("Invalid upgrade level", 400)

    return (base_price * multiplier).quantize(
        Decimal("0.01")
    )

class CityError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(message)

def purchase_building(
    db: Session,
    user_id: int,
    building_id: int,
    idempotency_key: str,
):
    try:
        wallet = db.execute(
            select(Wallet)
            .where(Wallet.user_id == user_id)
            .with_for_update()
        ).scalar_one_or_none()

        if wallet is None:
            raise CityError("Wallet not found", 404)

        existing = db.execute(
            select(CityPurchase).where(
                CityPurchase.user_id == user_id,
                CityPurchase.idempotency_key == idempotency_key,
            )
        ).scalar_one_or_none()

        if existing is not None:
            if existing.building_id != building_id:
                raise CityError(
                    "Idempotency key used for another building",
                    409,
                )

            result = {
                "purchase_id": existing.id,
                "transaction_id": existing.transaction_id,
                "building_id": existing.building_id,
                "amount_paid": existing.amount_paid,
                "balance": wallet.balance,
                "already_processed": True,
            }

            db.commit()
            return result

        building = db.get(CityBuilding, building_id)

        if building is None or not building.is_active:
            raise CityError("Building not available", 404)

        owned_building = db.execute(
            select(CityPurchase).where(
                CityPurchase.user_id == user_id,
                CityPurchase.building_id == building_id,
            )
        ).scalar_one_or_none()

        if owned_building is not None:
            raise CityError("You already own this building", 409)

        if wallet.balance < building.price:
            raise CityError("Insufficient funds", 409)
        wallet.balance -= building.price

        transaction_id = uuid4()

        ledger_entry = LedgerEntry(
            wallet_id=wallet.id,
            transaction_id=transaction_id,
            event_type="PURCHASE",
            amount=-building.price,
        )
        db.add(ledger_entry)

        purchase = CityPurchase(
            user_id=user_id,
            wallet_id=wallet.id,
            building_id=building.id,
            transaction_id=transaction_id,
            idempotency_key=idempotency_key,
            amount_paid=building.price,
        )
        db.add(purchase)

        db.flush()

        result = {
            "purchase_id": purchase.id,
            "transaction_id": transaction_id,
            "building_id": building.id,
            "amount_paid": building.price,
            "balance": wallet.balance,
            "already_processed": False,
        }

        db.commit()
        return result

    except Exception:
        db.rollback()
        raise

def upgrade_building(
    db: Session,
    user_id: int,
    building_id: int,
    target_level: int,
    idempotency_key: str,
):
    try:
        wallet = db.execute(
            select(Wallet)
            .where(Wallet.user_id == user_id)
            .with_for_update()
        ).scalar_one_or_none()

        if wallet is None:
            raise CityError("Wallet not found", 404)

        purchase = db.execute(
            select(CityPurchase)
            .where(
                CityPurchase.user_id == user_id,
                CityPurchase.building_id == building_id,
            )
            .with_for_update()
        ).scalar_one_or_none()

        if purchase is None:
            raise CityError(
                "You do not own this building",
                404,
            )

        existing = db.execute(
            select(CityUpgrade).where(
                CityUpgrade.user_id == user_id,
                CityUpgrade.idempotency_key == idempotency_key,
            )
        ).scalar_one_or_none()

        if existing is not None:
            if (
                existing.purchase_id != purchase.id
                or existing.new_level != target_level
            ):
                raise CityError(
                    "Idempotency key used for another upgrade",
                    409,
                )

            result = {
                "upgrade_id": existing.id,
                "purchase_id": purchase.id,
                "building_id": building_id,
                "transaction_id": existing.transaction_id,
                "previous_level": existing.previous_level,
                "new_level": existing.new_level,
                "amount_paid": existing.amount_paid,
                "balance": wallet.balance,
                "already_processed": True,
            }

            db.commit()
            return result

        if purchase.level >= 3:
            raise CityError(
                "Building is already at maximum level",
                409,
            )

        if target_level != purchase.level + 1:
            raise CityError(
                "You can only upgrade to the next level",
                409,
            )

        building = db.get(CityBuilding, building_id)

        if building is None or not building.is_active:
            raise CityError(
                "Building not available",
                404,
            )

        upgrade_price = get_upgrade_price(
            building.price,
            target_level,
        )

        if wallet.balance < upgrade_price:
            raise CityError("Insufficient funds", 409)

        previous_level = purchase.level
        transaction_id = uuid4()

        wallet.balance -= upgrade_price
        purchase.level = target_level

        ledger_entry = LedgerEntry(
            wallet_id=wallet.id,
            transaction_id=transaction_id,
            event_type="UPGRADE",
            amount=-upgrade_price,
        )

        db.add(ledger_entry)

        upgrade = CityUpgrade(
            user_id=user_id,
            wallet_id=wallet.id,
            purchase_id=purchase.id,
            transaction_id=transaction_id,
            idempotency_key=idempotency_key,
            previous_level=previous_level,
            new_level=target_level,
            amount_paid=upgrade_price,
        )

        db.add(upgrade)
        db.flush()

        result = {
            "upgrade_id": upgrade.id,
            "purchase_id": purchase.id,
            "building_id": building_id,
            "transaction_id": transaction_id,
            "previous_level": previous_level,
            "new_level": target_level,
            "amount_paid": upgrade_price,
            "balance": wallet.balance,
            "already_processed": False,
        }

        db.commit()
        return result

    except Exception:
        db.rollback()
        raise