from django.contrib import admin
from .models import (
    Project,
    ProjectCategory,
    ProjectExperienceTarget,
    ProjectRequiredSkill,
    ProjectRole,
    TeamMember,
)

admin.site.register(ProjectCategory)
admin.site.register(Project)
admin.site.register(ProjectRequiredSkill)
admin.site.register(ProjectRole)
admin.site.register(ProjectExperienceTarget)
admin.site.register(TeamMember)
