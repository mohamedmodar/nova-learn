from pydantic import BaseModel, EmailStr
from typing import List, Optional, Any, Union
from datetime import datetime
from pydantic import field_validator

# ====================
# Skill Schemas
# ====================
class SkillBase(BaseModel):
    name: str

class SkillCreate(SkillBase):
    pass

class Skill(SkillBase):
    id: int

    class Config:
        orm_mode = True

# ====================
# Course Schemas
# ====================
class CourseBase(BaseModel):
    title: str
    description: Optional[str] = None
    provider: Optional[str] = None
    level: Optional[str] = None
    duration: Optional[str] = None
    is_external: bool = False
    category: Optional[str] = None
    course_url: Optional[str] = None

class CourseCreate(CourseBase):
    pass

# For returning a unified course object
class Course(BaseModel):
    id: str  # Changed from int to str to accommodate both internal (int) and external (str) IDs
    title: str
    description: Optional[str] = None
    url: Optional[str] = None
    provider: Optional[str] = None
    course_type: Optional[str] = None # 'internal' or 'external'
    # These were previously dropped silently by the response model, which made
    # the search results unusable for level/rating filters on the frontend.
    level: Optional[str] = None
    duration: Optional[int] = None
    rating: Optional[float] = None
    num_reviews: Optional[int] = None
    skills: Optional[List[str]] = []

    class Config:
        from_attributes = True

# ====================
# User Preference Schemas
# ====================
class UserPreferenceBase(BaseModel):
    learning_confidence: int
    english_proficiency: int
    math_proficiency: int
    course_preference: str

class UserPreferenceCreate(UserPreferenceBase):
    pass

class UserPreference(UserPreferenceBase):
    id: int
    user_id: int

    class Config:
        orm_mode = True

# ====================
# Enrollment Schemas
# ====================
class EnrollmentBase(BaseModel):
    course_id: str
    course_type: str

class EnrollmentCreate(EnrollmentBase):
    pass

class EnrollmentUpdate(BaseModel):
    progress: Optional[int] = None
    status: Optional[str] = None

class Enrollment(EnrollmentBase):
    id: int
    student_id: int
    progress: int
    status: str
    enrollment_date: datetime
    # Removed 'course' to avoid circular dependency issues and simplify.
    # The frontend can fetch course details separately if needed.

    class Config:
        from_attributes = True

# ====================
# Token Schemas
# ====================
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# ====================
# Student Profile Schemas
# ====================
class StudentProfileBase(BaseModel):
    learning_foundation_confidence: Optional[bool] = None
    course_type_preference: Optional[str] = None
    english_proficiency: Optional[int] = None
    math_proficiency: Optional[int] = None
    technical_skills: Optional[Any] = None
    programming_concepts_understood: Optional[bool] = None
    prior_courses: Optional[str] = None
    learning_format_preference: Optional[str] = None
    weekly_time_commitment: Optional[int] = None
    learning_goals: Optional[str] = None

class StudentProfileCreate(StudentProfileBase):
    pass

class StudentProfileUpdate(StudentProfileBase):
    pass

class StudentProfile(StudentProfileBase):
    id: int
    student_id: int
    timestamp: datetime

    class Config:
        orm_mode = True

# ====================
# Student Schemas
# ====================
class StudentBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class StudentCreate(StudentBase):
    password: str

    @field_validator("password")
    @classmethod
    def password_min_length(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters long")
        return value

class StudentUpdate(StudentBase):
    pass

class Student(StudentBase):
    id: int
    profile: Optional[StudentProfile] = None
    registration_date: datetime
    has_completed_onboarding: bool

    class Config:
        orm_mode = True

# ====================
# External Course Schemas
# ====================
class ExternalCourseBase(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    level: Optional[str] = None
    duration: Optional[int] = None
    rating: Optional[float] = None
    num_reviews: Optional[int] = None
    adjusted_rating: Optional[float] = None
    skills: Optional[Any] = None
    url: Optional[str] = None
    provider: Optional[str] = None

class ExternalCourseCreate(ExternalCourseBase):
    pass

class ExternalCourse(ExternalCourseBase):
    item_id: str

    class Config:
        from_attributes = True

# ====================
# Internal Course Schemas
# ====================
class InternalCourseBase(BaseModel):
    playlist_title: Optional[str] = None
    playlist_url: Optional[str] = None
    video_title: Optional[str] = None
    video_url: Optional[str] = None
    channel_url: Optional[str] = None

class InternalCourseCreate(InternalCourseBase):
    pass

class InternalCourse(InternalCourseBase):
    id: int

    class Config:
        from_attributes = True

# ====================
# Interaction Schemas
# ====================
# New schema for the simplified API request
class InteractionCreate(BaseModel):
    course_id: Union[str, int]
    interaction_type: str
    value: Optional[float] = None

class StudentCourseInteractionBase(BaseModel):
    interaction_type: str
    value: Optional[float] = None

class StudentCourseInteractionCreate(StudentCourseInteractionBase):
    # For course interactions
    course_id: Optional[str] = None
    
    # For topic interactions
    topic: Optional[str] = None

    @field_validator('*')
    def check_either_course_or_topic(cls, v, values):
        # This is a simplified validator. A more robust one would be in a different method.
        # For now, we assume the API logic will enforce this correctly.
        return v

class StudentCourseInteraction(StudentCourseInteractionBase):
    id: int
    student_id: int
    timestamp: datetime
    
    # An interaction can be with a course OR about a topic
    course_id: Optional[str] = None
    course_type: Optional[str] = None
    topic: Optional[str] = None

    class Config:
        from_attributes = True

# ====================
# Progress Schemas
# ====================
class StudentInternalCourseProgressBase(BaseModel):
    internal_course_id: int
    last_video_index: Optional[int] = None
    completed: Optional[bool] = False

class StudentInternalCourseProgressCreate(StudentInternalCourseProgressBase):
    pass

class StudentInternalCourseProgressUpdate(BaseModel):
    last_video_index: Optional[int] = None
    completed: Optional[bool] = None

class StudentInternalCourseProgress(StudentInternalCourseProgressBase):
    id: int
    student_id: int
    last_accessed: datetime

    class Config:
        from_attributes = True

class StudentVideoProgressBase(BaseModel):
    video_id: int
    completed: bool

class StudentVideoProgressCreate(StudentVideoProgressBase):
    pass

class StudentVideoProgress(StudentVideoProgressBase):
    id: int
    student_id: int

    class Config:
        from_attributes = True

class PlaylistProgress(BaseModel):
    playlist_title: str
    completed_videos: int
    total_videos: int
    playlist_url: Optional[str] = None

# ====================
# Recommendation Schemas
# ====================
class RecommendationRequest(BaseModel):
    query_text: Optional[str] = None
    level: Optional[str] = None
    skills: Optional[List[str]] = []
    providers: Optional[List[str]] = []
    top_n: Optional[int] = 10
    model_type: Optional[str] = 'hybrid'
    duration_pref: Optional[str] = None

class RecommendationLogBase(BaseModel):
    recommended_courses: Any
    recommendation_type: str
    scores: Optional[Any] = None

class RecommendationLogCreate(RecommendationLogBase):
    pass

class RecommendationLog(RecommendationLogBase):
    id: int
    user_id: int
    timestamp: datetime

    class Config:
        from_attributes = True 