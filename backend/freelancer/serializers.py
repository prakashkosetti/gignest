from rest_framework import serializers
from gigs.models import Gig
from orders.models import OrderItem

NEXT = {'placed': 'shipped', 'shipped': 'delivered'}


class FreelancerGigSerializer(serializers.ModelSerializer):
    image_url = serializers.CharField(source='imageUrl')  # the server renames a field on the way out

    class Meta:
        model = Gig
        fields = ['id', 'title', 'studio', 'delivery_days', 'revisions', 'category', 'price',
                  'image_url', 'rating', 'total_reviews', 'availability', 'is_featured']


class FreelancerOrderItemSerializer(serializers.ModelSerializer):
    order_id = serializers.IntegerField(read_only=True)
    amount = serializers.SerializerMethodField()
    next_status = serializers.SerializerMethodField()
    created_at = serializers.DateTimeField(source='order.created_at', read_only=True)
    buyer = serializers.CharField(source='order.user.username', read_only=True)
    brief = serializers.CharField(source='order.brief', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'order_id', 'title', 'quantity', 'amount', 'status', 'next_status', 'created_at', 'buyer', 'brief']

    def get_amount(self, item):
        return f'{item.price * item.quantity:.2f}'

    def get_next_status(self, item):
        return NEXT.get(item.status)
