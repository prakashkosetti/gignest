from rest_framework.routers import SimpleRouter
from .views import GigViewSet

router = SimpleRouter()
router.register('', GigViewSet, basename='gig')
urlpatterns = router.urls
