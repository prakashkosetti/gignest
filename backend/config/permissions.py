from rest_framework.permissions import BasePermission


class IsFreelancer(BasePermission):
    message = 'Only freelancers can do this.'

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.user_type == 'freelancer')


class IsOwner(BasePermission):
    message = 'This gig belongs to another freelancer.'

    def has_object_permission(self, request, view, obj):
        return obj.freelancer_id == request.user.id


class IsClient(BasePermission):
    message = 'Only clients can review gigs.'

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.user_type == 'client')