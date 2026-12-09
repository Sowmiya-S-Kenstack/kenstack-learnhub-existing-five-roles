from sqlalchemy import Column, Integer, String, ForeignKey

from app.database import Base

class Permission(Base):
    __tablename__ = "permissions"

    permission_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    permission_name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    description = Column(String(255))

class RolePermission(Base):
    __tablename__ = "role_permissions"

    role_id = Column(
        Integer,
        ForeignKey("roles.role_id", ondelete="CASCADE"),
        primary_key=True
    )

    permission_id = Column(
        Integer,
        ForeignKey("permissions.permission_id", ondelete="CASCADE"),
        primary_key=True
    )