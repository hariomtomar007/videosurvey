'use client';

import React, { useState, useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';

interface Question {
  id: string;
  question_text: string;
  order: number;
}

interface Survey {
  id: string;
  title: string;
  questions: Question[];
}

interface SurveyTakerProps {
  surveyId: string;
}

export default function SurveyTaker({ surveyId }: SurveyTakerProps) {
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [faceScores, setFaceScores] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [faceDetectionReady, setFaceDetectionReady] = useState(false);
  const [currentFaceScore, setCurrentFaceScore] = useState<number | null>(null);
  const [faceError, setFaceError] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load face detection models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models/';
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
        setFaceDetectionReady(true);
      } catch (err) {
        console.error('Error loading face detection models:', err);
        setError('Failed to load face detection models');
      }
    };
    loadModels();
  }, []);

  // Load survey
  useEffect(() => {
    const fetchSurvey = async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/surveys/${surveyId}`);
        if (!response.ok) throw new Error('Survey not found');
        const data = await response.json();
        setSurvey(data);
        
        // Start submission
        const submissionResponse = await fetch(
          `http://localhost:8000/api/surveys/${surveyId}/start`,
          { method: 'POST' }
        );
        const submissionData = await submissionResponse.json();
        setSubmissionId(submissionData.id);
        
        setIsLoading(false);
      } catch (err) {
        setError('Failed to load survey');
        setIsLoading(false);
      }
    };
    fetchSurvey();
  }, [surveyId]);

  // Setup camera
  useEffect(() => {
    const setupCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError('Camera access denied. Please allow camera access to continue.');
      }
    };

    if (!isLoading && !isCompleted) {
      setupCamera();
    }

    return () => {
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isLoading, isCompleted]);

  // Face detection loop
  useEffect(() => {
    if (!faceDetectionReady || isCompleted) return;

    const detectFace = async () => {
      if (!videoRef.current || !canvasRef.current) return;

      try {
        const detections = await faceapi
          .detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks();

        // Clear previous drawings
        const canvas = canvasRef.current;
        const displaySize = { width: videoRef.current.videoWidth, height: videoRef.current.videoHeight };
        faceapi.matchDimensions(canvas, displaySize);
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (detections.length === 0) {
          setFaceError('No face detected');
          setCurrentFaceScore(null);
        } else if (detections.length > 1) {
          setFaceError('Multiple faces detected');
          setCurrentFaceScore(null);
        } else {
          const score = Math.round(detections[0].detection.score * 100);
          setCurrentFaceScore(score);
          setFaceError(null);
          
          // Draw detection
          const resizedDetections = faceapi.resizeResults(detections, displaySize);
          faceapi.draw.drawDetections(canvas, resizedDetections);
          faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
        }
      } catch (err) {
        console.error('Face detection error:', err);
      }
    };

    detectionIntervalRef.current = setInterval(detectFace, 100);

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [faceDetectionReady, isCompleted]);

  const startRecording = () => {
    if (!videoRef.current?.srcObject) return;

    const stream = videoRef.current.srcObject as MediaStream;
    const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    
    recordedChunksRef.current = [];
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };
    
    mediaRecorder.start();
    mediaRecorderRef.current = mediaRecorder;
  };

  const stopRecording = (): Promise<Blob> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current) return resolve(new Blob());
      
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        resolve(blob);
      };
      
      mediaRecorderRef.current.stop();
    });
  };

  const captureSnapshot = async (): Promise<Blob | null> => {
  if (!videoRef.current) return null;

  const canvas = document.createElement('canvas');
  canvas.width = videoRef.current.videoWidth;
  canvas.height = videoRef.current.videoHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(videoRef.current, 0, 0);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
};


  const handleAnswer = async (answer: 'Yes' | 'No') => {
    if (!survey || !submissionId || currentFaceScore === null) {
      setFaceError('Please ensure your face is detected before answering');
      return;
    }

    const question = survey.questions[currentStep];
    
    // Stop recording
    const videoBlob = await stopRecording();
    
    // Capture snapshot
    const snapshot = await captureSnapshot();
    
    // Upload video
    const videoFormData = new FormData();
    videoFormData.append('file', videoBlob, `q${currentStep + 1}.webm`);
    videoFormData.append('media_type', 'video');
    videoFormData.append('question_order', String(currentStep + 1));
    
    await fetch(`http://localhost:8000/api/submissions/${submissionId}/media`, {
      method: 'POST',
      body: videoFormData
    });
    
    // Upload snapshot
    if (snapshot) {
      console.log(snapshot,typeof snapshot);
      const imageFormData = new FormData();
      imageFormData.append('file', snapshot, `q${currentStep + 1}_face.png`);
      imageFormData.append('media_type', 'image');
      imageFormData.append('question_order', String(currentStep + 1));
      
      await fetch(`http://localhost:8000/api/submissions/${submissionId}/media`, {
        method: 'POST',
        body: imageFormData
      });
    }
    
    // Save answer
    await fetch(`http://localhost:8000/api/submissions/${submissionId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question_id: question.id,
        answer,
        face_detected: true,
        face_score: currentFaceScore,
        face_image_path: `media/images/${submissionId}_q${currentStep + 1}_face.png`
      })
    });
    
    // Update state
    setAnswers({ ...answers, [question.id]: answer });
    setFaceScores({ ...faceScores, [question.id]: currentFaceScore });
    
    // Move to next question or complete
    if (currentStep < survey.questions.length - 1) {
      setCurrentStep(currentStep + 1);
      setCurrentFaceScore(null);
      startRecording();
    } else {
      // Complete submission
      await fetch(`http://localhost:8000/api/submissions/${submissionId}/complete`, {
        method: 'POST'
      });
      setIsCompleted(true);
    }
  };

  useEffect(() => {
    if (!isLoading && !isCompleted && survey) {
      startRecording();
    }
  }, [currentStep, isLoading, isCompleted, survey]);

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Loading survey...</div>;
  }

  if (error) {
    return <div className="flex items-center justify-center h-screen text-red-600">{error}</div>;
  }

  if (isCompleted) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <h1 className="text-3xl font-bold mb-4">Thank you!</h1>
        <p className="text-gray-600">Your survey has been submitted successfully.</p>
      </div>
    );
  }

  if (!survey) return null;

  const question = survey.questions[currentStep];
  const progress = ((currentStep + 1) / survey.questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Question {currentStep + 1} of {survey.questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Video Feed */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="relative">
            <video
              ref={videoRef}
              autoPlay
              muted
              className=""
            />
            <canvas
              ref={canvasRef}
              className="absolute top-0 left-0 w-full h-full"
            />
          </div>
          
          {/* Face Detection Status */}
          <div className="mt-4 p-4 rounded-lg bg-gray-50">
            {faceError ? (
              <div className="text-red-600 font-semibold">{faceError}</div>
            ) : currentFaceScore !== null ? (
              <div className="text-green-600 font-semibold">
                Face detected - Quality: {currentFaceScore}%
              </div>
            ) : (
              <div className="text-gray-600">Detecting face...</div>
            )}
          </div>
        </div>

        {/* Question */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold mb-6">{question.question_text}</h2>
          
          <div className="flex gap-4">
            <button
              onClick={() => handleAnswer('Yes')}
              disabled={currentFaceScore === null}
              className="flex-1 bg-green-600 text-white py-4 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
              Yes
            </button>
            <button
              onClick={() => handleAnswer('No')}
              disabled={currentFaceScore === null}
              className="flex-1 bg-red-600 text-white py-4 rounded-lg font-semibold hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
              No
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}