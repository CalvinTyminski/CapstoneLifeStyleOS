
from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.models.city_building import CityBuilding
from tests.conftest import TestingSessionLocal


def with_idempotency_key(headers):
    return {
        **headers,
        "Idempotency-Key": str(uuid4()),
    }


def test_registration_cannot_grant_admin(client):
    response = client.post(
        "/api/auth/register",
        json={
            "username": "spoofed_admin",
            "email": "spoofed@example.com",
            "password": "TestPassword123!",
            "role": "ADMIN",
        },
    )

    assert response.status_code == 201
    assert response.json()["role"] == "USER"


def test_database_rejects_invalid_role(
    client,
    user_headers,
):
    profile = client.get(
        "/api/auth/me",
        headers=user_headers,
    )

    user_id = profile.json()["id"]

    with pytest.raises(IntegrityError):
        with TestingSessionLocal() as db:
            db.execute(
                text(
                    "UPDATE users "
                    "SET role = 'SUPERUSER' "
                    "WHERE id = :user_id"
                ),
                {"user_id": user_id},
            )
            db.commit()


def test_admin_can_manage_store(
    client,
    admin_headers,
    user_headers,
):
    item_data = {
        "name": "Fitness Center",
        "description": "Test city store item",
        "price": "25.00",
        "category": "City Upgrade",
    }

    # Users cannot add store items.
    denied = client.post(
        "/api/store/items",
        headers=user_headers,
        json=item_data,
    )

    assert denied.status_code == 403

    # Administrators can create items.
    created = client.post(
        "/api/store/items",
        headers=admin_headers,
        json=item_data,
    )

    assert created.status_code == 201, created.text

    item_id = created.json()["id"]

    # Users cannot modify store items.
    denied_update = client.patch(
        f"/api/store/items/{item_id}",
        headers=user_headers,
        json={"price": "30.00"},
    )

    assert denied_update.status_code == 403

    # Administrators can deactivate items.
    updated = client.patch(
        f"/api/store/items/{item_id}",
        headers=admin_headers,
        json={"is_active": False},
    )

    assert updated.status_code == 200
    assert updated.json()["is_active"] is False

    # Inactive items are hidden from users.
    user_items = client.get(
        "/api/store/items",
        headers=user_headers,
    )

    assert user_items.status_code == 200
    assert not any(
        item["id"] == item_id
        for item in user_items.json()
    )


@pytest.mark.parametrize(
    "endpoint,payload",
    [
        (
            "/api/city/purchases",
            {"building_id": 1},
        ),
        (
            "/api/city/upgrades",
            {
                "building_id": 1,
                "target_level": 2,
            },
        ),
    ],
)
def test_admin_cannot_spend_on_city(
    client,
    admin_headers,
    endpoint,
    payload,
):
    response = client.post(
        endpoint,
        headers=with_idempotency_key(admin_headers),
        json=payload,
    )

    assert response.status_code == 403, response.text


def test_user_can_purchase_and_upgrade_city(
    client,
    user_headers,
):
    # Create a building in the isolated test DB.
    with TestingSessionLocal() as db:
        building = CityBuilding(
            name="Test Gym",
            description="Test building",
            category="Fitness",
            price=Decimal("100.00"),
            emoji="🏠",
            is_active=True,
        )

        db.add(building)
        db.commit()
        db.refresh(building)

        building_id = building.id

    # Provide enough test currency.
    deposit = client.post(
        "/api/wallet/mock-deposits",
        headers=with_idempotency_key(user_headers),
        json={"amount": "500.00"},
    )

    assert deposit.status_code == 200, deposit.text

    # User purchases the building.
    purchase = client.post(
        "/api/city/purchases",
        headers=with_idempotency_key(user_headers),
        json={"building_id": building_id},
    )

    assert purchase.status_code == 200, purchase.text

    # User upgrades from level 1 to level 2.
    upgrade = client.post(
        "/api/city/upgrades",
        headers=with_idempotency_key(user_headers),
        json={
            "building_id": building_id,
            "target_level": 2,
        },
    )

    assert upgrade.status_code == 200, upgrade.text
    assert upgrade.json()["new_level"] == 2

    wallet = client.get(
        "/api/wallet",
        headers=user_headers,
    )

    # 500 - 100 purchase - 150 upgrade = 250.
    assert Decimal(
        str(wallet.json()["balance"])
    ) == Decimal("250.00")

    buildings = client.get(
        "/api/city/my-buildings",
        headers=user_headers,
    )

    assert buildings.status_code == 200
    assert buildings.json()[0]["level"] == 2


def test_unauthenticated_goal_creation_rejected(client):
    response = client.post(
        "/api/goals",
        json={
            "name": "Unauthorized goal",
            "type": "HABIT",
        },
    )

    assert response.status_code == 401
