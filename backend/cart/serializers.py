from decimal import Decimal
from rest_framework import serializers
from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    gig_title = serializers.CharField(source='gig.title', read_only=True)
    gig_delivery_days = serializers.IntegerField(source='gig.delivery_days', read_only=True)
    gig_price = serializers.DecimalField(source='gig.price', max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'gig', 'gig_title', 'gig_delivery_days', 'gig_price', 'quantity']
        read_only_fields = ['gig']


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_items = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'items', 'total_items', 'total_price']

    def get_total_items(self, cart):
        return sum(i.quantity for i in cart.items.all())

    def get_total_price(self, cart):
        total = sum((i.gig.price * i.quantity for i in cart.items.select_related('gig')), Decimal('0'))
        return f'{total:.2f}'
