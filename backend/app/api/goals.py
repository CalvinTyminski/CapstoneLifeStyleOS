
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import and_, select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.core.permissions import (
    require_admin,
    require_regular_user,
)
from app.db.session import get_db
from app.models.user import User
from app.models.goal import Goal, GoalCompletion
from app.schemas.goals import (
    GoalCreate,
    GoalResponse,
    GoalStatusUpdate,
    GoalCompletionResponse,
)
from app.services.goal_service import (
    GoalError,
    complete_goal,
    get_goal_reward,
)


router = APIRouter(
    prefix="/api/goals",
    tags=["Goals"],
)


def goal_response(goal, completed=False):
    return GoalResponse(
        id=goal.id,
        name=goal.name,
        type=goal.type,
        start_date=goal.start_date,
        end_date=goal.end_date,
        reward_amount=goal.reward_amount,
        is_active=goal.is_active,
        completed=completed,
    )


@router.post(
    "",
    response_model=GoalResponse,
    status_code=201,
)
def create_goal(
    data: GoalCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    try:
        reward = get_goal_reward(data.type)
    except ValueError as exc:
        raise HTTPException(422, str(exc))

    goal = Goal(
        name=data.name,
        type=data.type.upper(),
        start_date=data.start_date,
        end_date=data.end_date,
        reward_amount=reward,
        is_active=True,
    )

    try:
        db.add(goal)
        db.commit()
        db.refresh(goal)
    except Exception:
        db.rollback()
        raise

    return goal_response(goal)


@router.get(
    "",
    response_model=list[GoalResponse],
)
def list_goals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        select(Goal, GoalCompletion.id)
        .outerjoin(
            GoalCompletion,
            and_(
                GoalCompletion.goal_id == Goal.id,
                GoalCompletion.user_id == current_user.id,
            ),
        )
        .order_by(Goal.id.desc())
    )

    if current_user.role != "ADMIN":
        query = query.where(Goal.is_active.is_(True))

    rows = db.execute(query).all()

    return [
        goal_response(
            goal,
            completed=completion_id is not None,
        )
        for goal, completion_id in rows
    ]


@router.patch(
    "/{goal_id}/status",
    response_model=GoalResponse,
)
def change_goal_status(
    goal_id: int,
    data: GoalStatusUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    goal = db.get(Goal, goal_id)

    if goal is None:
        raise HTTPException(404, "Goal not found")

    goal.is_active = data.is_active

    try:
        db.commit()
        db.refresh(goal)
    except Exception:
        db.rollback()
        raise

    return goal_response(goal)


@router.post(
    "/{goal_id}/complete",
    response_model=GoalCompletionResponse,
)
def complete_user_goal(
    goal_id: int,
    current_user: User = Depends(require_regular_user),
    db: Session = Depends(get_db),
):
    try:
        return complete_goal(
            db=db,
            user_id=current_user.id,
            goal_id=goal_id,
        )
    except GoalError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        )
