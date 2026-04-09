# api/models.py
from django.db import models
from django.contrib.auth.models import User

class BiometricProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='biometric_profile')
    
    # Asl fayllarni saqlash (ixtiyoriy, tekshirish yoki arxiv uchun)
    reference_face = models.ImageField(upload_to='references/faces/', blank=True, null=True)
    reference_voice = models.FileField(upload_to='references/voices/', blank=True, null=True)
    
    # Biometrik raqamli xususiyatlar (vektorlar) - tahlilni tezlashtirish uchun
    face_embedding = models.JSONField(blank=True, null=True)
    voice_embedding = models.JSONField(blank=True, null=True)

    def __str__(self):
        return f"{self.user.username} - Biometrik Profil"
    
