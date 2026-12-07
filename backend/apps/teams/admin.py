from django.contrib import admin
from .models import TeamAnnouncement, TeamFile, TeamLink, TeamMessage, TeamTask

admin.site.register(TeamMessage)
admin.site.register(TeamTask)
admin.site.register(TeamFile)
admin.site.register(TeamLink)
admin.site.register(TeamAnnouncement)
