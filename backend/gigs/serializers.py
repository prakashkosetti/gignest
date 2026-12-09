from rest_framework import serializers
from .models import Gig, Review


class GigSerializer(serializers.ModelSerializer):
    freelancer_name = serializers.CharField(source='freelancer.username', read_only=True)

    class Meta:
        model = Gig
        exclude = ['created_at']
        read_only_fields = ['rating', 'total_reviews', 'freelancer']


class ReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    verified = serializers.SerializerMethodField()
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'username', 'rating', 'comment', 'created_at', 'verified', 'mine']
        read_only_fields = ['id', 'created_at']

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value

    def get_verified(self, review):   # did this person actually buy the gig?
        from orders.models import OrderItem
        return OrderItem.objects.filter(order__user=review.user, gig=review.gig).exists()

    def get_mine(self, review):
        request = self.context.get('request')
        return bool(request and request.user.is_authenticated and request.user.id == review.user_id)