from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Survey(Base):
    __tablename__ = "surveys"
    
    id = Column(String(50), primary_key=True)
    title = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    questions = relationship("SurveyQuestion", back_populates="survey", cascade="all, delete-orphan")
    submissions = relationship("SurveySubmission", back_populates="survey", cascade="all, delete-orphan")


class SurveyQuestion(Base):
    __tablename__ = "survey_questions"
    
    id = Column(String(50), primary_key=True)
    survey_id = Column(String(50), ForeignKey("surveys.id"), nullable=False)
    question_text = Column(Text, nullable=False)
    order = Column(Integer, nullable=False)
    
    survey = relationship("Survey", back_populates="questions")
    answers = relationship("SurveyAnswer", back_populates="question", cascade="all, delete-orphan")


class SurveySubmission(Base):
    __tablename__ = "survey_submissions"
    
    id = Column(String(50), primary_key=True)
    survey_id = Column(String(50), ForeignKey("surveys.id"), nullable=False)
    ip_address = Column(String(45))
    device = Column(String(100))
    browser = Column(String(100))
    os = Column(String(100))
    location = Column(String(100))
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    overall_score = Column(Float, nullable=True)
    
    survey = relationship("Survey", back_populates="submissions")
    answers = relationship("SurveyAnswer", back_populates="submission", cascade="all, delete-orphan")
    media_files = relationship("MediaFile", back_populates="submission", cascade="all, delete-orphan")


class SurveyAnswer(Base):
    __tablename__ = "survey_answers"
    
    id = Column(String(50), primary_key=True)
    submission_id = Column(String(50), ForeignKey("survey_submissions.id"), nullable=False)
    question_id = Column(String(50), ForeignKey("survey_questions.id"), nullable=False)
    answer = Column(String(10), nullable=False)  # 'Yes' or 'No'
    face_detected = Column(Boolean, default=False)
    face_score = Column(Float, nullable=True)
    face_image_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    submission = relationship("SurveySubmission", back_populates="answers")
    question = relationship("SurveyQuestion", back_populates="answers")


class MediaFile(Base):
    __tablename__ = "media_files"
    
    id = Column(String(50), primary_key=True)
    submission_id = Column(String(50), ForeignKey("survey_submissions.id"), nullable=False)
    type = Column(String(20), nullable=False)  # 'video' or 'image'
    path = Column(String(500), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    submission = relationship("SurveySubmission", back_populates="media_files")