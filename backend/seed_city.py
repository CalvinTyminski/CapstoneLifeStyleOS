
from decimal import Decimal

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.city_building import CityBuilding


BUILDINGS = [
    {
        "name": "Starter House",
        "description": "Your first home in your personal city.",
        "category": "RESIDENTIAL",
        "price": Decimal("100.00"),
        "emoji": "🏠",
    },
    {
        "name": "Community Park",
        "description": "A green space where your city residents can relax.",
        "category": "RECREATION",
        "price": Decimal("150.00"),
        "emoji": "🌳",
    },
    {
        "name": "City Gym",
        "description": "A fitness centre for your growing city.",
        "category": "FITNESS",
        "price": Decimal("200.00"),
        "emoji": "🏋️",
    },
    {
        "name": "Coffee Shop",
        "description": "A cozy place for residents to meet.",
        "category": "BUSINESS",
        "price": Decimal("250.00"),
        "emoji": "☕",
    },
    {
        "name": "Public Library",
        "description": "A place for learning and discovery.",
        "category": "EDUCATION",
        "price": Decimal("300.00"),
        "emoji": "📚",
    },
    {
        "name": "Grocery Store",
        "description": "A local market that promotes healthy eating.",
        "category": "NUTRITION",
        "price": Decimal("350.00"),
        "emoji": "🛒",
    },
]


def seed_city():
    with SessionLocal() as db:
        for building_data in BUILDINGS:
            existing = db.execute(
                select(CityBuilding).where(
                    CityBuilding.name == building_data["name"]
                )
            ).scalar_one_or_none()

            if existing is None:
                db.add(CityBuilding(**building_data))

        db.commit()


if __name__ == "__main__":
    seed_city()
    print("City buildings seeded successfully.")
