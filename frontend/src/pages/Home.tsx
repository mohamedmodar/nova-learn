import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Layout from '../components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Heart, BookOpen, Clock, Star, ExternalLink } from 'lucide-react';
import CourseCard, { Course } from '../components/shared/CourseCard';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import LearningMap from '../components/shared/LearningMap';

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);

  const fetchRecommendations = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('novalearn_token');
      const response = await fetch(`${API_BASE_URL}/recommendations/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ top_n: 6 }), // Fetch 6 recommendations for the homepage
      });

      if (!response.ok) {
        throw new Error('Failed to fetch recommendations');
      }

      const data = await response.json();
      
      const transformedCourses: Course[] = data.map((c: any) => ({
        ...c,
        id: c.item_id || c.id.toString(),
        course_type: 'external' // Recommendations are currently only external
      }));
      
      setRecommendations(transformedCourses);

    } catch (error) {
      console.error("Failed to fetch recommendations:", error);
      toast.error("Could not load recommendations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
        fetchRecommendations();
    } else {
        setLoading(false);
    }
  }, [user]);

  const handleCourseClick = (courseId: string, url?: string, isExternal?: boolean) => {
    if (isExternal && url) {
      window.open(url, '_blank');
    } else {
      navigate(`/course/${courseId}`);
    }
  };

  const handleLike = async (courseId: string) => {
    const token = localStorage.getItem('novalearn_token');
    if (!token) {
      toast.error("You must be logged in to like a course.");
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/interactions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ course_id: courseId, interaction_type: 'like' }),
      });
      if (!response.ok) {
        throw new Error("Failed to save like.");
      }
      toast.success("Thanks for your feedback! Updating recommendations...");
      
      // Refresh recommendations after like
      fetchRecommendations();
    } catch (error: any) {
      toast.error(error.message || "Could not save feedback.");
    }
  };

  const handleDislike = async (courseId: string) => {
    const token = localStorage.getItem('novalearn_token');
    if (!token) {
      toast.error("You must be logged in to dislike a course.");
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/interactions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ course_id: courseId, interaction_type: 'dislike' }),
      });
      if (!response.ok) {
        throw new Error("Failed to save dislike.");
      }
      toast.success("Feedback saved! Updating recommendations...");
      
      // Refresh recommendations after dislike
      fetchRecommendations();
    } catch (error: any) {
      toast.error(error.message || "Could not save feedback.");
    }
  };

  const firstName = (user?.full_name || '').trim().split(/\s+/)[0];
  const picks = recommendations.map((c) => ({ id: String(c.id), title: c.title || 'Untitled course' }));
  const hasPicks = !loading && recommendations.length > 0;

  return (
    <Layout>
      <div className="space-y-12 md:space-y-16">
        {/* Hero: the learner's map */}
        <section
          className="bg-ink relative isolate overflow-hidden rounded-2xl md:rounded-[1.75rem] shadow-[0_30px_80px_-40px_rgba(22,26,51,0.7)]"
          aria-labelledby="home-title"
        >
          <div className="absolute inset-0 -z-10 opacity-60 md:opacity-100 md:left-[30%]">
            <LearningMap picks={hasPicks ? picks : []} activeId={activeId} />
          </div>
          {/* keep text legible where it overlaps the map */}
          <div className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full bg-gradient-to-r from-ink via-ink/80 to-transparent md:w-3/5" />

          <div className="flex min-h-[26rem] flex-col justify-between gap-10 px-6 py-10 sm:px-10 md:min-h-[32rem] md:py-14 lg:px-14">
            <div className="max-w-xl animate-in fade-in slide-in-from-bottom-3 duration-700">
              <h1 id="home-title" className="display-xl text-fog">
                Welcome back{firstName ? `, ${firstName}` : ''}.
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-gray-300 measure">
                {loading
                  ? 'Finding the courses closest to your goals…'
                  : hasPicks
                    ? `These ${recommendations.length} courses sit closest to your goals and skills right now. Each one is a numbered star on your map.`
                    : 'Your map is still empty. Add your goals and skills to your profile and we will place the closest courses here.'}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {hasPicks || loading ? (
                  <Button asChild size="lg" className="rounded-full bg-nova px-6 text-ink hover:bg-nova-soft">
                    <a href="#picks">See your picks</a>
                  </Button>
                ) : (
                  <Button asChild size="lg" className="rounded-full bg-nova px-6 text-ink hover:bg-nova-soft">
                    <Link to="/profile">Complete your profile</Link>
                  </Button>
                )}
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="rounded-full border-ink-line bg-transparent px-6 text-fog hover:bg-ink-soft hover:text-fog"
                >
                  <Link to="/courses">Browse all courses</Link>
                </Button>
              </div>
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-300" aria-label="Map legend">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFF6E5] ring-2 ring-nova" /> You
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-nova" /> Picked for you
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-200" /> Other courses
              </li>
            </ul>
          </div>
        </section>

        {/* Recommendations */}
        <section id="picks" aria-labelledby="picks-title" className="scroll-mt-24">
          <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="picks-title" className="text-3xl font-bold text-gray-900 md:text-4xl">
                Picked for you
              </h2>
              <p className="mt-2 text-gray-600 measure">
                Ranked by how well each course matches your profile. Like or dislike a course and the next set
                adjusts.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading recommendations">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex h-64 flex-col gap-4 rounded-2xl border bg-card p-6">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <div className="mt-auto flex gap-2">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : recommendations.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((course, index) => (
                <div
                  key={course.id}
                  className="flex"
                  onMouseEnter={() => setActiveId(String(course.id))}
                  onMouseLeave={() => setActiveId(null)}
                  onFocusCapture={() => setActiveId(String(course.id))}
                  onBlurCapture={() => setActiveId(null)}
                >
                  <CourseCard
                    course={course}
                    rank={index + 1}
                    onLike={handleLike}
                    onDislike={handleDislike}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-card px-6 py-14 text-center">
              <h3 className="text-xl font-semibold text-gray-900">No picks yet</h3>
              <p className="mx-auto mt-2 max-w-md text-gray-600">
                Recommendations come from your goals, skills and the courses you interact with. Fill in your profile
                to get your first set.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild className="rounded-full px-6">
                  <Link to="/profile">Complete your profile</Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full px-6">
                  <Link to="/courses">Browse all courses</Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Home;