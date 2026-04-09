# api/urls.py
from django.urls import path
from .views import BiometricAuthView, BiometricEnrollView

urlpatterns = [
    path('auth/enroll/', BiometricEnrollView.as_view(), name='biometric-enroll'), # Dataset yig'ish uchun
    path('auth/verify/', BiometricAuthView.as_view(), name='biometric-verify'),   # Tekshirish uchun
]