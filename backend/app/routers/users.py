from fastapi import APIRouter, Depends

from .. import schemas, models
from ..dependencies import get_current_student

# NOTE: this router is a legacy alias of GET /students/me. It used to import
# ``get_current_user`` and ``schemas.User`` which never existed, so importing it
# raised ImportError. It is intentionally NOT mounted in main.py; keep it either
# consistent or delete it, but do not mount it twice.
router = APIRouter(
    prefix="/users",
    tags=["Users"],
    dependencies=[Depends(get_current_student)],
)


@router.get("/me", response_model=schemas.Student)
def read_users_me(current_user: models.Student = Depends(get_current_student)):
    return current_user
