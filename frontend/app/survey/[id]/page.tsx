import SurveyTaker from '@/components/SurveyTaker';
import { Metadata } from 'next';

// Define the type for the params prop
interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// The page component - must be async to await params
export default async function SurveyPage({ params }: PageProps) {
  // Unwrap the Promise to get the actual id value
  const { id } = await params;
  
  // Now we can safely pass id to our component
  return <SurveyTaker surveyId={id} />;
}

// Generate dynamic metadata (optional but good for SEO)
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  
  return {
    title: `Survey ${id} - Video Survey Platform`,
    description: 'Complete this video survey with real-time face detection',
  };
}