from datetime import timedelta
from decimal import Decimal
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters, status
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView
from config.permissions import IsFreelancer
from gigs.models import Gig
from orders.models import OrderItem
from .serializers import NEXT, FreelancerGigSerializer, FreelancerOrderItemSerializer


class FreelancerGigListView(ListAPIView):
    permission_classes = [IsFreelancer]
    serializer_class = FreelancerGigSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'studio']

    def get_queryset(self):
        return Gig.objects.filter(freelancer=self.request.user).order_by('-id')


class FreelancerOrderListView(ListAPIView):
    permission_classes = [IsFreelancer]
    serializer_class = FreelancerOrderItemSerializer

    def get_queryset(self):
        qs = OrderItem.objects.filter(freelancer=self.request.user).select_related('order', 'order__user')
        st = self.request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        return qs.order_by('-order__created_at', '-id')


class FreelancerOrderAdvanceView(APIView):
    """PATCH {"status": "shipped"} - a row only ever moves one step forward."""
    permission_classes = [IsFreelancer]

    def patch(self, request, pk):
        item = get_object_or_404(OrderItem, pk=pk, freelancer=request.user)
        new = request.data.get('status')
        if NEXT.get(item.status) != new:
            return Response({'detail': f'A {item.status} row cannot move to {new}.'}, status=status.HTTP_400_BAD_REQUEST)
        item.status = new
        item.save()
        item.order.recompute()
        return Response(FreelancerOrderItemSerializer(item).data)


class DashboardView(APIView):
    permission_classes = [IsFreelancer]

    def get(self, request):
        items = list(OrderItem.objects.filter(freelancer=request.user).select_related('order'))
        live = [i for i in items if i.status != 'cancelled']
        today = timezone.localdate()
        days = {today - timedelta(days=n): {'orders': 0, 'revenue': Decimal('0')} for n in range(6, -1, -1)}
        top = {}
        for i in live:
            amount = i.price * i.quantity
            d = timezone.localtime(i.order.created_at).date()
            if d in days:
                days[d]['orders'] += 1
                days[d]['revenue'] += amount
            t = top.setdefault(i.title, {'title': i.title, 'quantity': 0, 'revenue': Decimal('0')})
            t['quantity'] += i.quantity
            t['revenue'] += amount
        return Response({
            'total_gigs': Gig.objects.filter(freelancer=request.user).count(),
            'total_orders': len({i.order_id for i in live}),
            'items_sold': sum(i.quantity for i in live),
            'total_revenue': f'{sum((i.price * i.quantity for i in live), Decimal("0")):.2f}',
            'still_to_start': sum(1 for i in items if i.status == 'placed'),
            'last_7_days': [{'date': d.isoformat(), 'orders': v['orders'], 'revenue': f'{v["revenue"]:.2f}'}
                            for d, v in days.items()],
            'top_gigs': [{**t, 'revenue': f'{t["revenue"]:.2f}'}
                         for t in sorted(top.values(), key=lambda t: -t['revenue'])[:5]],
            'items_by_status': {s: sum(1 for i in items if i.status == s)
                                for s in ['placed', 'shipped', 'delivered', 'cancelled']},
        })
