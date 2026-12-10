from django.contrib import admin
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'total_price', 'payment_method', 'status', 'is_paid', 'created_at')
    list_filter = ('status', 'payment_method', 'is_paid')
    search_fields = ('user__username',)
    inlines = [OrderItemInline]