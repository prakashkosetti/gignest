from django.conf import settings
from django.db import models

STATUSES = [(s, s) for s in ['placed', 'shipped', 'delivered', 'cancelled']]


class Order(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='orders')
    payment_method = models.CharField(max_length=10, choices=[('COD', 'COD'), ('ONLINE', 'ONLINE')])
    brief = models.TextField(blank=True)
    address = models.JSONField()
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=10, choices=STATUSES, default='placed')
    is_paid = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def recompute(self):
        """The order moves at the pace of its slowest row."""
        live = [i.status for i in self.items.all() if i.status != 'cancelled']
        if not live:
            self.status = 'cancelled'
        elif all(s == 'delivered' for s in live):
            self.status = 'delivered'
        elif any(s in ('shipped', 'delivered') for s in live):
            self.status = 'shipped'
        else:
            self.status = 'placed'
        self.is_paid = self.payment_method == 'ONLINE' or (self.payment_method == 'COD' and self.status == 'delivered')
        self.save()


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    # The order COPIES the gig, so old bills never change and deleted gigs don't empty orders.
    gig = models.ForeignKey('gigs.Gig', on_delete=models.SET_NULL, null=True, blank=True)
    freelancer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sold_items')
    title = models.CharField(max_length=150)
    studio = models.CharField(max_length=100)
    delivery_days = models.PositiveIntegerField()
    image_url = models.URLField(max_length=500, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=10, choices=STATUSES, default='placed')

    class Meta:
        ordering = ['id']
