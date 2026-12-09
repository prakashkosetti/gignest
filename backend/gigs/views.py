from django_filters import rest_framework as df
from django.db.models import Avg
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from config.permissions import IsFreelancer, IsOwner
from .models import Gig, Review
from .serializers import GigSerializer, ReviewSerializer

def can_see_featured(user):
    """The one small function that says who sees what. Featured = members only."""
    return bool(user and user.is_authenticated)


class GigFilter(df.FilterSet):
    rating = df.NumberFilter(field_name='rating', lookup_expr='gte')  # rating=4 means 4 and up

    class Meta:
        model = Gig
        fields = ['category', 'studio', 'is_featured']


class GigViewSet(viewsets.ModelViewSet):
    serializer_class = GigSerializer
    filter_backends = [df.DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = GigFilter
    search_fields = ['title', 'studio']
    ordering_fields = ['price', 'rating', 'created_at']
    ordering = ['id']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
            if self.action == 'reviews':   # anyone can read reviews, any logged-in user can write one
                return [AllowAny()] if self.request.method == 'GET' else [IsAuthenticated()]
        return [IsFreelancer(), IsOwner()]

    # get_queryset (not queryset): it runs on every request, so it can know who is asking.
    def get_queryset(self):
        wants_featured = self.request.query_params.get('is_featured', '').lower() in ('true', '1')
        if self.action == 'list' and wants_featured and not can_see_featured(self.request.user):
            raise NotAuthenticated('Log in to see Featured Gigs.')
        return Gig.objects.all()

    def retrieve(self, request, *args, **kwargs):
        gig = self.get_object()
        if gig.is_featured and not can_see_featured(request.user):
            raise NotAuthenticated('Log in to see Featured Gigs.')
        return Response(self.get_serializer(gig).data)

    def perform_create(self, serializer):
        serializer.save(freelancer=self.request.user)  # taken from the token, never sent by React

    @action(detail=True, methods=['get', 'post', 'delete'])
    def reviews(self, request, pk=None):
        gig = Gig.objects.filter(pk=pk).first()
        if gig is None:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if gig.is_featured and not can_see_featured(request.user):
            raise NotAuthenticated('Log in to see Featured Gigs.')

        if request.method == 'GET':
            rows = gig.reviews.select_related('user')
            data = ReviewSerializer(rows, many=True, context={'request': request}).data
            return Response({'count': len(data), 'average': round(gig.rating, 1), 'results': data})

        if request.method == 'DELETE':
            gig.reviews.filter(user=request.user).delete()
            self._refresh_rating(gig)
            return Response(status=status.HTTP_204_NO_CONTENT)

        if gig.freelancer_id == request.user.id:
            return Response({'detail': 'You cannot review your own gig.'}, status=status.HTTP_403_FORBIDDEN)
        existing = gig.reviews.filter(user=request.user).first()
        serializer = ReviewSerializer(existing, data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save(gig=gig, user=request.user)   # gig and user come from the URL and token, never from React
        self._refresh_rating(gig)
        return Response(serializer.data, status=status.HTTP_200_OK if existing else status.HTTP_201_CREATED)

    @staticmethod
    def _refresh_rating(gig):
        """Keep the gig's star average and review count in step with the reviews."""
        count = gig.reviews.count()
        if count:   # with zero reviews we keep the starting rating from the seed data
            gig.rating = round(gig.reviews.aggregate(a=Avg('rating'))['a'], 1)
            gig.total_reviews = count
            gig.save(update_fields=['rating', 'total_reviews'])