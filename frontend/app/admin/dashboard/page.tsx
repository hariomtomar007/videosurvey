'use client';

import React, { useState, useEffect } from 'react';
import { Download, Eye, Calendar, MapPin, Monitor, Globe } from 'lucide-react';

interface Submission {
  id: string;
  survey_id: string;
  ip_address: string;
  device: string;
  browser: string;
  os: string;
  location: string;
  started_at: string;
  completed_at: string;
  overall_score: number;
}

interface Survey {
  id: string;
  title: string;
  is_active: boolean;
  created_at: string;
}

export default function AdminDashboard() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all surveys and submissions
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch surveys
      const surveysResponse = await fetch('http://localhost:8000/api/surveys');
      const surveysData = await surveysResponse.json();
      setSurveys(surveysData);

      // Fetch submissions
      const submissionsResponse = await fetch('http://localhost:8000/api/submissions');
      const submissionsData = await submissionsResponse.json();
      setSubmissions(submissionsData);

      setIsLoading(false);
    } catch (err) {
      setError('Failed to fetch data');
      setIsLoading(false);
    }
  };

  const handleExport = async (submissionId: string) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/submissions/${submissionId}/export`
      );
      
      if (!response.ok) {
        throw new Error('Export failed');
      }

      // Create a blob from the response
      const blob = await response.blob();
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `submission_${submissionId}.zip`;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      alert('Export downloaded successfully!');
    } catch (err) {
      alert('Failed to export submission');
      console.error(err);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">View and export survey submissions</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Surveys</p>
                <p className="text-3xl font-bold text-blue-600">{surveys.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Globe className="text-blue-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Submissions</p>
                <p className="text-3xl font-bold text-green-600">{submissions.length}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Eye className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Avg. Score</p>
                <p className="text-3xl font-bold text-purple-600">
                  {submissions.length > 0
                    ? Math.round(
                        submissions.reduce((acc, s) => acc + s.overall_score, 0) /
                          submissions.length
                      )
                    : 0}
                  %
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Download className="text-purple-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Demo: Manual Export Section */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold mb-4">Export Submission</h2>
          <p className="text-gray-600 mb-6">
            Enter a submission ID to download the complete data package (videos, images, and metadata)
          </p>

          <div className="flex gap-4">
            <input
              type="text"
              placeholder="Enter submission ID (e.g., abc-123-def-456)"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              id="submissionIdInput"
            />
            <button
              onClick={() => {
                const input = document.getElementById('submissionIdInput') as HTMLInputElement;
                const submissionId = input.value.trim();
                if (submissionId) {
                  handleExport(submissionId);
                } else {
                  alert('Please enter a submission ID');
                }
              }}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition flex items-center gap-2"
            >
              <Download size={20} />
              Export
            </button>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800">
              <strong>Export includes:</strong> metadata.json, video recordings for each question, 
              and face snapshot images. All packaged in a convenient ZIP file.
            </p>
          </div>
        </div>

        {/* Sample Submissions Table */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-2xl font-bold">Recent Submissions</h2>
            <p className="text-gray-600 mt-1">
              View and export submission data
            </p>
          </div>

          <div className="overflow-x-auto">
            {submissions.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Eye className="text-gray-400" size={32} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No Submissions Yet
                </h3>
                <p className="text-gray-600 mb-6">
                  Submissions will appear here once users complete surveys
                </p>
                <a
                  href="/admin/create"
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Create New Survey
                </a>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Submission ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Device Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Completed
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {submissions.map((submission) => (
                    <tr key={submission.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-mono text-gray-900">
                          {submission.id.substring(0, 8)}...
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm">
                          <Monitor size={16} className="text-gray-400" />
                          <div>
                            <div className="text-gray-900">{submission.device}</div>
                            <div className="text-gray-500">{submission.browser}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-900">
                          <MapPin size={16} className="text-gray-400" />
                          {submission.location}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          {Math.round(submission.overall_score)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Calendar size={16} className="text-gray-400" />
                          {formatDate(submission.completed_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleExport(submission.id)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                        >
                          <Download size={16} />
                          Export
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* How to Get Submission ID */}
        <div className="mt-8 bg-yellow-50 border-l-4 border-yellow-400 p-6 rounded-lg">
          <h3 className="font-bold text-yellow-800 mb-2">How to Get Submission IDs</h3>
          <div className="text-sm text-yellow-700 space-y-2">
            <p><strong>Option 1:</strong> Check your backend logs when a user completes a survey</p>
            <p><strong>Option 2:</strong> Query the database directly:</p>
            <code className="block bg-yellow-100 p-2 rounded mt-2 font-mono text-xs">
              docker-compose exec db psql -U user -d videosurvey -c "SELECT id, completed_at FROM survey_submissions WHERE completed_at IS NOT NULL;"
            </code>
            <p className="mt-2"><strong>Option 3:</strong> Add a "list submissions" API endpoint (recommended for production)</p>
          </div>
        </div>
      </div>
    </div>
  );
}