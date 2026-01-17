from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
import uuid
from datetime import datetime
import os
import shutil
import zipfile
import json
from user_agents import parse

from .database import engine, get_db
from .models import Survey, SurveyQuestion, SurveySubmission, SurveyAnswer, MediaFile,Base
from .schemas import (
    SurveyCreate, SurveyResponse, QuestionCreate,
    SubmissionCreate, SubmissionResponse, AnswerCreate
)
from .utils import get_location_from_ip

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Video Survey Platform")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Media directories
MEDIA_ROOT = "media"
os.makedirs(f"{MEDIA_ROOT}/videos", exist_ok=True)
os.makedirs(f"{MEDIA_ROOT}/images", exist_ok=True)
os.makedirs(f"{MEDIA_ROOT}/exports", exist_ok=True)


# ===== SURVEY MANAGEMENT =====

@app.get("/api/surveys")
def list_surveys(db: Session = Depends(get_db)):
    """List all surveys"""
    surveys = db.query(Survey).order_by(Survey.created_at.desc()).all()
    return surveys


@app.post("/api/surveys", response_model=SurveyResponse)
def create_survey(survey: SurveyCreate, db: Session = Depends(get_db)):
    """Create a new survey"""
    db_survey = Survey(
        id=str(uuid.uuid4()),
        title=survey.title,
        is_active=False
    )
    db.add(db_survey)
    db.commit()
    db.refresh(db_survey)
    return db_survey


@app.post("/api/surveys/{survey_id}/questions")
def add_question(survey_id: str, question: QuestionCreate, db: Session = Depends(get_db)):
    """Add a question to a survey"""
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    
    question_count = db.query(SurveyQuestion).filter(SurveyQuestion.survey_id == survey_id).count()
    if question_count >= 5:
        raise HTTPException(status_code=400, detail="Survey already has 5 questions")
    
    db_question = SurveyQuestion(
        id=str(uuid.uuid4()),
        survey_id=survey_id,
        question_text=question.question_text,
        order=question.order
    )
    db.add(db_question)
    db.commit()
    db.refresh(db_question)
    return db_question


@app.get("/api/surveys/{survey_id}")
def get_survey(survey_id: str, db: Session = Depends(get_db)):
    """Get survey with questions"""
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    
    questions = db.query(SurveyQuestion).filter(
        SurveyQuestion.survey_id == survey_id
    ).order_by(SurveyQuestion.order).all()
    
    return {
        "id": survey.id,
        "title": survey.title,
        "is_active": survey.is_active,
        "created_at": survey.created_at,
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "order": q.order
            } for q in questions
        ]
    }


@app.post("/api/surveys/{survey_id}/publish")
def publish_survey(survey_id: str, db: Session = Depends(get_db)):
    """Publish a survey"""
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    
    question_count = db.query(SurveyQuestion).filter(SurveyQuestion.survey_id == survey_id).count()
    if question_count != 5:
        raise HTTPException(status_code=400, detail="Survey must have exactly 5 questions")
    
    survey.is_active = True
    db.commit()
    return {"status": "published", "survey_id": survey_id}


# ===== SUBMISSION FLOW =====

@app.get("/api/submissions")
def list_submissions(survey_id: str = None, db: Session = Depends(get_db)):
    """List all submissions, optionally filtered by survey_id"""
    query = db.query(SurveySubmission)
    if survey_id:
        query = query.filter(SurveySubmission.survey_id == survey_id)
    submissions = query.filter(SurveySubmission.completed_at.isnot(None)).order_by(SurveySubmission.completed_at.desc()).all()
    return submissions


@app.post("/api/surveys/{survey_id}/start", response_model=SubmissionResponse)
def start_submission(survey_id: str, request: Request, db: Session = Depends(get_db)):
    """Start a new survey submission"""
    survey = db.query(Survey).filter(Survey.id == survey_id, Survey.is_active == True).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found or inactive")
    
    # Extract metadata
    ip_address = request.client.host
    user_agent_string = request.headers.get("user-agent", "")
    user_agent = parse(user_agent_string)
    
    location = get_location_from_ip(ip_address)
    
    submission = SurveySubmission(
        id=str(uuid.uuid4()),
        survey_id=survey_id,
        ip_address=ip_address,
        device=user_agent.device.family,
        browser=f"{user_agent.browser.family} {user_agent.browser.version_string}",
        os=f"{user_agent.os.family} {user_agent.os.version_string}",
        location=location
    )
    
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return submission


@app.post("/api/submissions/{submission_id}/answers")
def save_answer(submission_id: str, answer: AnswerCreate, db: Session = Depends(get_db)):
    """Save an answer for a question"""
    submission = db.query(SurveySubmission).filter(SurveySubmission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    db_answer = SurveyAnswer(
        id=str(uuid.uuid4()),
        submission_id=submission_id,
        question_id=answer.question_id,
        answer=answer.answer,
        face_detected=answer.face_detected,
        face_score=answer.face_score,
        face_image_path=answer.face_image_path
    )
    
    db.add(db_answer)
    db.commit()
    return {"status": "saved"}


@app.post("/api/submissions/{submission_id}/media")
async def upload_media(
    submission_id: str,
    file: UploadFile = File(...),
    media_type: str = "video",
    question_order: int = None,
    db: Session = Depends(get_db)
):
    """Upload video or image file"""
    submission = db.query(SurveySubmission).filter(SurveySubmission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    # Generate filename
    ext = file.filename.split('.')[-1]
    if media_type == "video":
        filename = f"{submission_id}_q{question_order}.{ext}"
        filepath = f"{MEDIA_ROOT}/videos/{filename}"
    else:
        filename = f"{submission_id}_q{question_order}_face.{ext}"
        filepath = f"{MEDIA_ROOT}/images/{filename}"
    
    # Save file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Save to database
    media_file = MediaFile(
        id=str(uuid.uuid4()),
        submission_id=submission_id,
        type=media_type,
        path=filepath
    )
    db.add(media_file)
    db.commit()
    
    return {"status": "uploaded", "path": filepath}


@app.post("/api/submissions/{submission_id}/complete")
def complete_submission(submission_id: str, db: Session = Depends(get_db)):
    """Mark submission as complete and calculate overall score"""
    submission = db.query(SurveySubmission).filter(SurveySubmission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    # Calculate overall score
    answers = db.query(SurveyAnswer).filter(SurveyAnswer.submission_id == submission_id).all()
    if answers:
        scores = [a.face_score for a in answers if a.face_score is not None]
        overall_score = sum(scores) / len(scores) if scores else 0
    else:
        overall_score = 0
    
    submission.completed_at = datetime.utcnow()
    submission.overall_score = overall_score
    db.commit()
    
    return {"status": "completed", "overall_score": overall_score}


# ===== EXPORT API =====

@app.get("/api/submissions/{submission_id}/export")
def export_submission(submission_id: str, db: Session = Depends(get_db)):
    """Export submission as ZIP file"""
    submission = db.query(SurveySubmission).filter(SurveySubmission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    # Get all answers
    answers = db.query(SurveyAnswer).join(SurveyQuestion).filter(
        SurveyAnswer.submission_id == submission_id
    ).order_by(SurveyQuestion.order).all()
    
    # Get all media files
    media_files = db.query(MediaFile).filter(MediaFile.submission_id == submission_id).all()
    
    # Create metadata
    metadata = {
        "submission_id": submission.id,
        "survey_id": submission.survey_id,
        "started_at": submission.started_at.isoformat() if submission.started_at else None,
        "completed_at": submission.completed_at.isoformat() if submission.completed_at else None,
        "ip_address": submission.ip_address,
        "device": submission.device,
        "browser": submission.browser,
        "os": submission.os,
        "location": submission.location,
        "responses": [
            {
                "question": ans.question.question_text,
                "answer": ans.answer,
                "face_detected": ans.face_detected,
                "score": ans.face_score,
                "face_image": ans.face_image_path
            } for ans in answers
        ],
        "overall_score": submission.overall_score
    }
    
    # Create ZIP
    zip_path = f"{MEDIA_ROOT}/exports/{submission_id}.zip"
    with zipfile.ZipFile(zip_path, 'w') as zipf:
        # Add metadata
        zipf.writestr("metadata.json", json.dumps(metadata, indent=2))
        
        # Add media files
        for media in media_files:
            if os.path.exists(media.path):
                arcname = media.path.replace(f"{MEDIA_ROOT}/", "")
                zipf.write(media.path, arcname)
    
    return FileResponse(
        zip_path,
        media_type="application/zip",
        filename=f"submission_{submission_id}.zip"
    )


@app.get("/api/surveys")
def list_surveys(db: Session = Depends(get_db)):
    """List all surveys"""
    surveys = db.query(Survey).order_by(Survey.created_at.desc()).all()
    return surveys


@app.get("/api/submissions")
def list_submissions(survey_id: str = None, db: Session = Depends(get_db)):
    """List all submissions, optionally filtered by survey_id"""
    query = db.query(SurveySubmission)
    if survey_id:
        query = query.filter(SurveySubmission.survey_id == survey_id)
    submissions = query.order_by(SurveySubmission.completed_at.desc()).all()
    return submissions


@app.get("/")
def root():
    return {"message": "Video Survey Platform API", "status": "running"}