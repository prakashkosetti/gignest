from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    TYPES = [('client', 'client'), ('freelancer', 'freelancer')]
    user_type = models.CharField(max_length=10, choices=TYPES, default='client')
