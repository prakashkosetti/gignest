from django.urls import include, path

urlpatterns = [
    path('api/users/', include('users.urls')),
    path('api/gigs/', include('gigs.urls')),
    path('api/cart/', include('cart.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/freelancer/', include('freelancer.urls')),
]
