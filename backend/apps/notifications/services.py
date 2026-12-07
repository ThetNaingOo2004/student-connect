from .models import Notification


def create_notification(recipient, notification_type, title, message, related_type='', related_id=None):
    return Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        related_object_type=related_type,
        related_object_id=related_id,
    )
