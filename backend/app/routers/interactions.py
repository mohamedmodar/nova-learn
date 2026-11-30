from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import schemas, crud, models
from ..dependencies import get_current_student
from ..database import get_db

router = APIRouter(
    prefix="/interactions",
    tags=["Interactions"],
    dependencies=[Depends(get_current_student)],
)

@router.post("/", response_model=schemas.StudentCourseInteraction)
def log_course_interaction(
    interaction_data: schemas.InteractionCreate,
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student),
):
    """
    Log a student's interaction with a course.

    The course type (internal/external) is resolved by looking the id up in
    both course tables instead of guessing it from the JSON type: the frontend
    serializes every id as a string, so a type check would treat internal
    course and playlist ids as external and return 404.
    """
    course_id = interaction_data.course_id
    if course_id is None or course_id == "":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="course_id is required.",
        )

    course, course_type = crud.get_course_by_id(db, course_id=str(course_id))
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Course with ID {course_id} not found.",
        )

    # Assign a default value if none provided, based on interaction type
    interaction_value = interaction_data.value
    if interaction_value is None:
        interaction_value = crud.get_interaction_value(interaction_data.interaction_type, course)

    # Construct the full interaction object for the database
    full_interaction = schemas.StudentCourseInteractionCreate(
        course_id=str(course_id),  # Ensure course_id is a string for the DB
        interaction_type=interaction_data.interaction_type,
        value=interaction_value,  # Now always has a meaningful value
    )

    return crud.create_student_course_interaction(
        db=db, student_id=current_student.id, interaction=full_interaction
    )
