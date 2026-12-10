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


MAX_QTY = 99   # one row can never hold more than this many packages


def as_quantity(value):
    try:
        n = int(value)
    except (TypeError, ValueError):
        return None
    return n if 1 <= n <= MAX_QTY else None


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
            return Response({'quantity': [f'Must be between 1 and {MAX_QTY}.']}, status=status.HTTP_400_BAD_REQUEST)
        if gig.freelancer_id == request.user.id:
            return Response({'detail': 'You cannot buy your own gig.'}, status=status.HTTP_400_BAD_REQUEST)
        if gig.availability != 'Available':
            return Response({'detail': 'This gig is busy right now. Please check back later.'}, status=status.HTTP_400_BAD_REQUEST)
        cart = my_cart(request.user)
        item, created = CartItem.objects.get_or_create(cart=cart, gig=gig, defaults={'quantity': qty})
        if not created:
            item.quantity = min(item.quantity + qty, MAX_QTY)
            item.save()
        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)


class CartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):  # PATCH sets the quantity, it does not add to it
        item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
        qty = as_quantity(request.data.get('quantity'))
        if qty is None:
            return Response({'quantity': [f'Must be between 1 and {MAX_QTY}.']}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = qty
        item.save()
        return Response(CartSerializer(item.cart).data)

    def delete(self, request, pk):
        get_object_or_404(CartItem, pk=pk, cart__user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)