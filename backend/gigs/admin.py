from django.contrib import admin
from .models import Gig, Review


@admin.register(Gig)
class GigAdmin(admin.ModelAdmin):
    list_display = ('title', 'studio', 'freelancer', 'category', 'price', 'rating', 'availability', 'is_featured')
    list_filter = ('category', 'availability', 'is_featured')
    list_editable = ('price', 'availability', 'is_featured')
    search_fields = ('title', 'studio', 'freelancer__username')
    autocomplete_fields = ('freelancer',)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('gig', 'user', 'rating', 'created_at')
    list_filter = ('rating',)
    search_fields = ('gig__title', 'user__username', 'comment')