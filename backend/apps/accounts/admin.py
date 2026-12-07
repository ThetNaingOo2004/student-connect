from django.contrib import admin
from .models import Follow, Interest, RoleOption, Skill, StudentProfile, StudentSkill, User

admin.site.register(User)
admin.site.register(StudentProfile)
admin.site.register(Skill)
admin.site.register(StudentSkill)
admin.site.register(Interest)
admin.site.register(RoleOption)
admin.site.register(Follow)
