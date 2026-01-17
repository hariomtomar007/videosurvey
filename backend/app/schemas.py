from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class SurveyCreate(BaseModel):
    title: str


class SurveyResponse(BaseModel):
    id: str
    title: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class QuestionCreate(BaseModel):
    question_text: str
    order: int


class QuestionResponse(BaseModel):
    id: str
    question_text: str
    order: int

    class Config:
        from_attributes = True


class SubmissionCreate(BaseModel):
    survey_id: str


class SubmissionResponse(BaseModel):
    id: str
    survey_id: str
    started_at: datetime

    class Config:
        from_attributes = True


class AnswerCreate(BaseModel):
    question_id: str
    answer: str
    face_detected: bool
    face_score: Optional[float] = None
    face_image_path: Optional[str] = None


class AnswerResponse(BaseModel):
    id: str
    question_id: str
    answer: str
    face_detected: bool
    face_score: Optional[float]

    class Config:
        from_attributes = True