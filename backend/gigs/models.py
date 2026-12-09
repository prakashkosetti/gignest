from django.conf import settings
from django.db import models


class Gig(models.Model):
    CATEGORIES = [(c, c) for c in ['Design', 'Writing', 'Development', 'Video', 'Translation']]
    title = models.CharField(max_length=150)
    studio = models.CharField(max_length=100)
    delivery_days = models.PositiveIntegerField(default=3)
    revisions = models.PositiveIntegerField(default=1)
    category = models.CharField(max_length=20, choices=CATEGORIES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    imageUrl = models.URLField(max_length=500, blank=True)
    rating = models.FloatField(default=0)
    total_reviews = models.PositiveIntegerField(default=0)
    availability = models.CharField(max_length=10, choices=[('Available', 'Available'), ('Busy', 'Busy')], default='Available')
    is_featured = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    freelancer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='gigs')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Review(models.Model):
    gig = models.ForeignKey(Gig, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveSmallIntegerField()  # 1 to 5
    comment = models.TextField(blank=True, max_length=1000)
    created_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('gig', 'user')   # one review per person per gig (they can edit it)
        ordering = ['-created_at', '-id']