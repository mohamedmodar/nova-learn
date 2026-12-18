import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, Clock, Star, ExternalLink, ThumbsDown } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/lib/api';

// Adjusted Course type to be more flexible
export interface Course {
  id: number | string;
  item_id: string;
  title: string;
  description?: string | null;
  provider?: string | null;
  url: string;
  level?: string | null;
  skills?: string[] | string | null;
  duration?: number | null;
  rating?: number | null;
}

interface CourseCardProps {
  course: Course;
  onLike?: (courseId: string) => void;
  onDislike?: (courseId: string) => void;
  /** Optional recommendation rank, shown as a numbered marker that matches the home map. */
  rank?: number;
}

// Helper to safely get properties
const getSafe = <T, K extends keyof T>(obj: T, key: K, defaultValue: any = ''): any => {
    return obj && typeof obj === 'object' && key in obj ? obj[key] : defaultValue;
};

// Helper function to log interactions
const logInteraction = async (courseId: string, interactionType: string, value?: number) => {
  try {
    const token = localStorage.getItem('novalearn_token');
    if (!token) return; // Don't log if user is not authenticated

    await fetch(`${API_BASE_URL}/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ 
        course_id: courseId, 
        interaction_type: interactionType,
        value: value 
      }),
    });
  } catch (error) {
    console.error('Failed to log interaction:', error);
  }
};

const CourseCard: React.FC<CourseCardProps> = ({ course, onLike, onDislike, rank }) => {
  const navigate = useNavigate();
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  if (!course || !course.item_id) {
    console.error("CourseCard received an invalid course object:", course);
    return (
        <div className="border rounded-lg p-4 text-red-500">
            Invalid course data provided.
        </div>
    );
  }

  const title = getSafe(course, 'title', 'No Title');
  const description = getSafe(course, 'description', 'No description available.');
  const provider = getSafe(course, 'provider');
  const level = getSafe(course, 'level');
  const rating = getSafe(course, 'rating', 0);
  const duration = getSafe(course, 'duration');
  
  // Safely handle skills, which could be an array or a comma-separated string
  let skills: string[] = [];
  const rawSkills = getSafe(course, 'skills');
  if (Array.isArray(rawSkills)) {
    skills = rawSkills;
  } else if (typeof rawSkills === 'string' && rawSkills.length > 0) {
    skills = rawSkills.split(',').map(s => s.trim());
  }

  // Determine the correct ID to use for navigation and actions
  const courseId = course.id || course.item_id;
  const isExternal = course.course_type === 'external';

  const handleMouseEnter = () => {
    // Log hover after 3 seconds of hovering (increased from 2 seconds)
    hoverTimeoutRef.current = setTimeout(() => {
      if (courseId) {
        logInteraction(String(courseId), 'hover');
      }
    }, 3000); // Increased to 3 seconds for more meaningful interaction
  };

  const handleMouseLeave = () => {
    // Clear hover timeout if mouse leaves before 3 seconds
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const handleCardClick = () => {
    // Log click interaction
    if (courseId) {
      logInteraction(String(courseId), 'click');
    }

    if (isExternal && course.url) {
      window.open(course.url, '_blank', 'noopener,noreferrer');
    } else if (course.playlist_title) {
      navigate(`/playlist/${encodeURIComponent(course.playlist_title)}`);
    }
  };
  
  const handleLikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click when liking
    if (courseId) {
      // Use custom onLike callback if provided, otherwise use default API call
      if (onLike) {
        onLike(String(courseId));
      } else {
        try {
          const token = localStorage.getItem('novalearn_token');
          if (!token) {
            toast.error("You must be logged in to like a course.");
            return;
          }
          const response = await fetch(`${API_BASE_URL}/interactions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ course_id: String(courseId), interaction_type: 'like' }),
          });
          if (!response.ok) {
            throw new Error("Failed to save like.");
          }
          toast.success("Thanks for your feedback!");
        } catch (error: any) {
          toast.error(error.message || "Could not save feedback.");
        }
      }
    }
  };

  const handleDislikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click when disliking
    if (courseId) {
      // Use custom onDislike callback if provided, otherwise use default API call
      if (onDislike) {
        onDislike(String(courseId));
      } else {
        try {
          const token = localStorage.getItem('novalearn_token');
          if (!token) {
            toast.error("You must be logged in to dislike a course.");
            return;
          }
          const response = await fetch(`${API_BASE_URL}/interactions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ course_id: String(courseId), interaction_type: 'dislike' }),
          });
          if (!response.ok) {
            throw new Error("Failed to save dislike.");
          }
          toast.success("Feedback saved!");
        } catch (error: any) {
          toast.error(error.message || "Could not save feedback.");
        }
      }
    }
  };

  const skillsToDisplay = skills.slice(0, 4);

  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick();
    }
  };

  return (
    <Card
      className="group relative flex w-full cursor-pointer flex-col rounded-2xl border-gray-200 shadow-none transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_18px_40px_-24px_rgba(22,26,51,0.45)] focus-visible:border-blue-400"
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      tabIndex={0}
      aria-label={`${title || course.playlist_title}${isExternal ? ' (opens in a new tab)' : ''}`}
    >
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-grow items-start gap-3">
            {rank !== undefined && (
              <span
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-nova font-display text-sm font-bold text-ink"
                aria-label={`Rank ${rank}`}
              >
                {rank}
              </span>
            )}
            <CardTitle className="font-display text-lg font-semibold leading-snug tracking-tight text-gray-900">
              {title || course.playlist_title}
            </CardTitle>
          </div>
          <div className="-mr-2 -mt-1 flex flex-shrink-0 gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLikeClick}
              className="h-9 w-9 rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500"
              aria-label="Like course"
            >
              <Heart className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDislikeClick}
              className="h-9 w-9 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              aria-label="Dislike course"
            >
              <ThumbsDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <CardDescription className="line-clamp-2 text-[0.94rem] leading-relaxed text-gray-600">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-grow flex-col justify-between">
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
                {provider && (
                  <span className="font-semibold text-gray-800">{provider}</span>
                )}
                {provider && <span className="h-1 w-1 rounded-full bg-gray-300" aria-hidden="true" />}
                <span className="text-gray-600">{level || 'All Levels'}</span>
            </div>

            <div className="flex min-h-[22px] flex-wrap gap-1.5">
                {skillsToDisplay.map((skill: string, index: number) => (
                <Badge key={`${skill}-${index}`} variant="secondary" className="rounded-full bg-blue-50 text-xs font-medium text-blue-800 hover:bg-blue-100">
                    {skill}
                </Badge>
                ))}
            </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
            <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>{duration ? `${duration} hrs` : 'N/A'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-nova text-nova" aria-hidden="true" />
                <span>{rating ? rating.toFixed(1) : 'N/A'}</span>
                </div>
            </div>
            {isExternal && (
                <ExternalLink className="h-4 w-4 text-blue-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            )}
        </div>
      </CardContent>
    </Card>
  );
};

export default CourseCard;
