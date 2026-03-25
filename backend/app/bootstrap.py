from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import Role, User


def seed_if_needed(db: Session) -> None:
    if db.query(Role).count() > 0:
        return
    admin_role = Role(name="admin")
    user_role = Role(name="user")
    db.add_all([admin_role, user_role])
    db.flush()
    db.add_all(
        [
            User(
                email="admin@example.com",
                password_hash=hash_password("admin123"),
                full_name="Admin User",
                role_id=admin_role.id,
            ),
            User(
                email="user@example.com",
                password_hash=hash_password("user123"),
                full_name="Regular User",
                role_id=user_role.id,
            ),
        ]
    )
    db.commit()
