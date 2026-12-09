from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from gigs.models import Gig
from .models import Cart, CartItem
from .serializers import CartSerializer


def my_cart(user):
    return Cart.objects.get_or_create(user=user)[0]


def as_quantity(value):
    try:
        n = int(value)
    except (TypeError, ValueError):
        return None
    return n if n >= 1 else None


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(CartSerializer(my_cart(request.user)).data)


class CartAddView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        gig = get_object_or_404(Gig, pk=request.data.get('gig'))
        qty = as_quantity(request.data.get('quantity', 1))
        if qty is None:
            return Response({'quantity': ['Must be 1 or more.']}, status=status.HTTP_400_BAD_REQUEST)
        cart = my_cart(request.user)
        item, created = CartItem.objects.get_or_create(cart=cart, gig=gig, defaults={'quantity': qty})
        if not created:
            item.quantity += qty
            item.save()
        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)


class CartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):  # PATCH sets the quantity, it does not add to it
        item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
        qty = as_quantity(request.data.get('quantity'))
        if qty is None:
            return Response({'quantity': ['Must be 1 or more.']}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = qty
        item.save()
        return Response(CartSerializer(item.cart).data)

    def delete(self, request, pk):
        get_object_or_404(CartItem, pk=pk, cart__user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
