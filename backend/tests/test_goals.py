from datetime import date, timedelta
from decimal import Decimal


def create_test_goal(
    client,
    admin_headers,
    *,
    name="Workout for 30 minutes",
    goal_type="FITNESS",
    start_date=None,
    end_date=None,
):
    payload = {
        "name": name,
        "type": goal_type,
        "start_date": (
            start_date or date.today()
        ).isoformat(),
    }

    if end_date is not None:
        payload["end_date"] = end_date.isoformat()

    response = client.post(
        "/api/goals",
        headers=admin_headers,
        json=payload,
    )

    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_create_goal(
    client,
    admin_headers,
    user_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    response = client.get(
        "/api/goals",
        headers=user_headers,
    )

    assert response.status_code == 200

    goals = response.json()
    assert len(goals) == 1
    assert goals[0]["id"] == goal_id
    assert goals[0]["completed"] is False
    assert goals[0]["is_active"] is True


def test_goal_completion_awards_coins(
    client,
    admin_headers,
    user_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    response = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=user_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["already_completed"] is False
    assert Decimal(
        str(response.json()["reward_amount"])
    ) == Decimal("50.00")

    wallet = client.get(
        "/api/wallet",
        headers=user_headers,
    )

    assert wallet.status_code == 200
    assert Decimal(
        str(wallet.json()["balance"])
    ) == Decimal("50.00")

    history = client.get(
        "/api/wallet/transactions",
        headers=user_headers,
    )

    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["event_type"] == "REWARD"


def test_duplicate_goal_completion(
    client,
    admin_headers,
    user_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    first = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=user_headers,
    )

    second = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=user_headers,
    )

    assert first.status_code == 200
    assert second.status_code == 200

    assert first.json()["already_completed"] is False
    assert second.json()["already_completed"] is True

    assert (
        first.json()["transaction_id"]
        == second.json()["transaction_id"]
    )

    wallet = client.get(
        "/api/wallet",
        headers=user_headers,
    )

    assert Decimal(
        str(wallet.json()["balance"])
    ) == Decimal("50.00")

    history = client.get(
        "/api/wallet/transactions",
        headers=user_headers,
    )

    assert len(history.json()) == 1


def test_expired_goal_cannot_be_rewarded(
    client,
    admin_headers,
    user_headers,
):
    yesterday = date.today() - timedelta(days=1)
    last_week = date.today() - timedelta(days=7)

    goal_id = create_test_goal(
        client,
        admin_headers,
        name="Expired goal",
        goal_type="HABIT",
        start_date=last_week,
        end_date=yesterday,
    )

    response = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=user_headers,
    )

    assert response.status_code == 409

    wallet = client.get(
        "/api/wallet",
        headers=user_headers,
    )

    assert Decimal(
        str(wallet.json()["balance"])
    ) == Decimal("0.00")


def test_two_users_complete_same_global_goal(
    client,
    admin_headers,
    user_headers,
    second_user_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    first = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=user_headers,
    )

    second = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=second_user_headers,
    )

    assert first.status_code == 200
    assert second.status_code == 200

    assert first.json()["already_completed"] is False
    assert second.json()["already_completed"] is False

    assert (
        first.json()["transaction_id"]
        != second.json()["transaction_id"]
    )

    for headers in (user_headers, second_user_headers):
        wallet = client.get(
            "/api/wallet",
            headers=headers,
        )

        assert Decimal(
            str(wallet.json()["balance"])
        ) == Decimal("50.00")

        goals = client.get(
            "/api/goals",
            headers=headers,
        ).json()

        assert goals[0]["completed"] is True


def test_user_cannot_create_goal(
    client,
    user_headers,
):
    response = client.post(
        "/api/goals",
        headers=user_headers,
        json={
            "name": "Unauthorized goal",
            "type": "FITNESS",
            "start_date": date.today().isoformat(),
        },
    )

    assert response.status_code == 403


def test_admin_cannot_complete_goal(
    client,
    admin_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    response = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=admin_headers,
    )

    assert response.status_code == 403


def test_inactive_goal_cannot_be_completed(
    client,
    admin_headers,
    user_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    status_response = client.patch(
        f"/api/goals/{goal_id}/status",
        headers=admin_headers,
        json={"is_active": False},
    )

    assert status_response.status_code == 200

    response = client.post(
        f"/api/goals/{goal_id}/complete",
        headers=user_headers,
    )

    assert response.status_code == 409

    wallet = client.get(
        "/api/wallet",
        headers=user_headers,
    )

    assert Decimal(
        str(wallet.json()["balance"])
    ) == Decimal("0.00")


def test_user_cannot_change_goal_status(
    client,
    admin_headers,
    user_headers,
):
    goal_id = create_test_goal(
        client,
        admin_headers,
    )

    response = client.patch(
        f"/api/goals/{goal_id}/status",
        headers=user_headers,
        json={"is_active": False},
    )

    assert response.status_code == 403
