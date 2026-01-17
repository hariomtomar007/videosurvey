import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-12 text-white text-center">
            <h1 className="text-5xl font-bold mb-4">Video Survey Platform</h1>
            <p className="text-xl text-blue-100">
              Privacy-first surveys with real-time face detection
            </p>
          </div>

          <div className="p-12">
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <div className="text-center">
                <div className="text-center p-6 rounded-xl hover:bg-gray-50 transition" >
                <div className="w-[9%] h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                </div>
                <h3 className="text-xl font-bold mb-2">Video Recording</h3>
                <p className="text-gray-600">
                  Capture responses with video for each question
                </p>
              </div>

              <div className="text-center">
                <div className="w-[9%] h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2">Face Detection</h3>
                <p className="text-gray-600">
                  Real-time face detection with quality scoring
                </p>
              </div>

              <div className="text-center">
                <div className="w-[9%] h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2">Privacy First</h3>
                <p className="text-gray-600">
                  No personal identifiers collected
                </p>
              </div>

              <div className="text-center">
                <div className="w-[9%] h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-2">Easy Export</h3>
                <p className="text-gray-600">
                  Download complete data as ZIP file
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/admin/create"
                className="px-8 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition text-center"
              >
                Create Survey
              </Link>
               <Link
                href="/admin/dashboard"
                className="px-6 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition text-center"
              >
                View Submissions
              </Link>
              <a
                href="http://localhost:8000/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-4 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition text-center"
              >
                API Documentation
              </a>
            </div>
          </div>

          <div className="bg-gray-50 px-12 py-6 border-t">
            <div className="flex flex-wrap gap-4 justify-center text-sm text-gray-600">
              <span>✓ Real-time face detection</span>
              <span>✓ Video recording per question</span>
              <span>✓ Metadata capture</span>
              <span>✓ ZIP export</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}