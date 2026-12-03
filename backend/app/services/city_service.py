
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.wallet import Wallet
from app.models.ledger import LedgerEntry
from app.models.city_building import CityBuilding
from app.models.city_purchase import CityPurchase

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
