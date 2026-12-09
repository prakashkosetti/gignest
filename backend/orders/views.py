from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from cart.models import Cart
from .models import Order, OrderItem
from .serializers import CheckoutSerializer, OrderSerializer


def my_orders(user):
    return Order.objects.filter(user=user).prefetch_related('items')


class OrderListCreateView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return my_orders(self.request.user)

    def post(self, request):
        s = CheckoutSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        cart = Cart.objects.filter(user=request.user).first()
        rows = list(cart.items.select_related('gig')) if cart else []
        if not rows:
            return Response({'detail': 'Your cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            # The total is worked out here from the server's own cart, never taken from the browser.
            total = sum(r.gig.price * r.quantity for r in rows)
            d = s.validated_data
            order = Order.objects.create(user=request.user, payment_method=d['payment_method'],
                                         brief=d['brief'], address=d['address'], total_price=total)
            OrderItem.objects.bulk_create([
                OrderItem(order=order, gig=r.gig, freelancer=r.gig.freelancer, title=r.gig.title,
                          studio=r.gig.studio, delivery_days=r.gig.delivery_days, image_url=r.gig.imageUrl,
                          price=r.gig.price, quantity=r.quantity) for r in rows])
            cart.items.all().delete()
            order.recompute()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):  # somebody else's order id -> 404
        return my_orders(self.request.user)


class OrderCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        order = get_object_or_404(my_orders(request.user), pk=pk)
        if order.status != 'placed':
            return Response({'detail': 'Work has already started - this order cannot be cancelled.'},
                            status=status.HTTP_400_BAD_REQUEST)
        order.items.update(status='cancelled')
        order.recompute()
        return Response(OrderSerializer(order).data)
