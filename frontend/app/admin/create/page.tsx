'use client';

import React, { useState } from 'react';

export default function CreateSurvey() {
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState<string[]>(['', '', '', '', '']);
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQuestionChange = (index: number, value: string) => {
    const newQuestions = [...questions];
    newQuestions[index] = value;
    setQuestions(newQuestions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a survey title');
      return;
    }

    if (questions.some(q => !q.trim())) {
      setError('Please fill in all 5 questions');
      return;
    }

    try {
      // Create survey
      const surveyResponse = await fetch('http://localhost:8000/api/surveys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });

      if (!surveyResponse.ok) throw new Error('Failed to create survey');
      const surveyData = await surveyResponse.json();
      const newSurveyId = surveyData.id;
      setSurveyId(newSurveyId);

      // Add questions
      for (let i = 0; i < questions.length; i++) {
        await fetch(`http://localhost:8000/api/surveys/${newSurveyId}/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question_text: questions[i],
            order: i + 1
          })
        });
      }

      // Publish survey
      await fetch(`http://localhost:8000/api/surveys/${newSurveyId}/publish`, {
        method: 'POST'
      });

      setIsPublished(true);
    } catch (err) {
      setError('Failed to create survey. Please try again.');
      console.error(err);
    }
  };

  if (isPublished && surveyId) {
    const surveyUrl = `${window.location.origin}/survey/${surveyId}`;
    
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center mb-6">
              <div className="w-[9%]  h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Survey Published!</h1>
              <p className="text-gray-600">Your survey is now live and ready to share.</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Survey URL:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={surveyUrl}
                  readOnly
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-white font-mono text-sm"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(surveyUrl);
                    alert('URL copied to clipboard!');
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Copy
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm text-gray-600">
              <p><strong>Survey ID:</strong> {surveyId}</p>
              <p><strong>Questions:</strong> {questions.length}</p>
            </div>

            <button
              onClick={() => {
                setIsPublished(false);
                setSurveyId(null);
                setTitle('');
                setQuestions(['', '', '', '', '']);
              }}
              className="mt-6 w-full px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
            >
              Create Another Survey
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex justify-center">
      <div className="w-1/2 max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            Create New Survey
          </h1>

          {/* Error */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-20">
            {/* Survey Title */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Survey Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter survey title"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg
                  focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>

            {/* Questions */}
            <div className="flex flex-col gap-20">
              <label className="block text-sm font-semibold text-gray-700 mb-4">
                Questions (Yes/No) *
              </label>

              <div className="flex flex-col gap-[10px]">
                {questions.map((question, index) => (
                  <div key={index}>
                    <label className="block text-xs text-gray-600 mb-1">
                      Question {index + 1}
                    </label>
                    <input
                      type="text"
                      value={question}
                      onChange={(e) =>
                        handleQuestionChange(index, e.target.value)
                      }
                      placeholder={`Enter question ${index + 1}`}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 rounded-lg
                font-semibold hover:bg-blue-700 transition"
            >
              Create & Publish Survey
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}