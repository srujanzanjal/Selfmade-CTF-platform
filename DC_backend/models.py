from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, ForeignKey, Enum, CHAR, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum

class DifficultyEnum(str, enum.Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"

class User(Base):
    __tablename__ = "dc_users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    score = Column(Integer, default=0)
    is_admin = Column(Boolean, default=False)
    is_blocked = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    solves = relationship("Solve", back_populates="user")
    meta_submissions = relationship("MetaSubmission", back_populates="user")

class Question(Base):
    __tablename__ = "dc_questions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    cipher_text = Column(Text)
    answer = Column(String(255), nullable=False)
    difficulty = Column(Enum(DifficultyEnum), nullable=False)
    points = Column(Integer, nullable=False)
    hint = Column(Text)
    # Allow meta fragments to be arbitrary strings (not limited to 1 char)
    meta_fragment = Column(Text, default=None)
    meta_position = Column(Integer, default=None)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    solves = relationship("Solve", back_populates="question")

class Solve(Base):
    __tablename__ = "dc_solves"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("dc_users.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("dc_questions.id"), nullable=False)
    is_correct = Column(Boolean, nullable=False)
    used_hint = Column(Boolean, default=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="solves")
    question = relationship("Question", back_populates="solves")

class Meta(Base):
    __tablename__ = "dc_meta"

    id = Column(Integer, primary_key=True, index=True)
    answer = Column(String(255), nullable=False)
    bonus_points = Column(Integer, default=50)
    is_active = Column(Boolean, default=True)
    required_count = Column(Integer, default=None)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class MetaSubmission(Base):
    __tablename__ = "dc_meta_submissions"
    __table_args__ = (
        UniqueConstraint('user_id', 'is_correct', name='uq_meta_user_correct_once'),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("dc_users.id"), nullable=False)
    submission = Column(String(255), nullable=False)
    is_correct = Column(Boolean, nullable=False)
    awarded_points = Column(Integer, default=0)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="meta_submissions")

class Competition(Base):
    __tablename__ = "dc_competition"

    id = Column(Integer, primary_key=True, index=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
