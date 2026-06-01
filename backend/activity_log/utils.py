from .models import ActivityLog


def log_action(user, action_type, model_instance, details=None):
    if not user or user.is_anonymous:
        return
    ActivityLog.objects.create(
        user=user,
        action_type=action_type,
        model_name=model_instance._meta.model_name,
        object_id=model_instance.pk,
        object_repr=str(model_instance),
        details=details or {},
    )
