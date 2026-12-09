from rest_framework import serializers
from .models import Order, OrderItem

ADDRESS_FIELDS = ['full_name', 'phone', 'address', 'city', 'state', 'pincode']


class OrderItemSerializer(serializers.ModelSerializer):
    gig = serializers.IntegerField(source='gig_id', read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ['id', 'gig', 'title', 'studio', 'delivery_days', 'image_url', 'price', 'quantity', 'status', 'subtotal']

    def get_subtotal(self, item):
        return f'{item.price * item.quantity:.2f}'


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    items_count = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ['id', 'created_at', 'status', 'total_price', 'payment_method', 'is_paid',
                  'brief', 'address', 'items_count', 'can_cancel', 'items']

    def get_items_count(self, order):
        return sum(i.quantity for i in order.items.all())

    def get_can_cancel(self, order):
        return order.status == 'placed'


class CheckoutSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=['COD', 'ONLINE'])
    brief = serializers.CharField(allow_blank=True, trim_whitespace=False, required=False, default='')
    address = serializers.JSONField()

    def validate_address(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Address must be an object.')
        missing = [f for f in ADDRESS_FIELDS if not str(value.get(f, '')).strip()]
        if missing:
            raise serializers.ValidationError(f'Missing: {", ".join(missing)}')
        return {f: str(value[f]).strip() for f in ADDRESS_FIELDS}
