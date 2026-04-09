from django.contrib import admin
from .models import BiometricProfile

@admin.register(BiometricProfile)
class BiometricProfileAdmin(admin.ModelAdmin):
    # Admin panel ro'yxatida ko'rinadigan ustunlar
    list_display = ('user', 'has_face', 'has_voice')
    # Qidiruv tizimini qo'shish (foydalanuvchi nomi bo'yicha)
    search_fields = ('user__username',)
    # Vektor ma'lumotlarini admin panelda faqat o'qish uchun qilib qo'yamiz
    # chunki ularni qo'lda tahrirlash mantiqqa to'g'ri kelmaydi
    readonly_fields = ('face_embedding', 'voice_embedding')

    # Rasm mavjudligini tekshiruvchi funksiya
    def has_face(self, obj):
        return bool(obj.reference_face)
    has_face.boolean = True # Belgini True/False "pichka" ko'rinishiga o'tkazish
    has_face.short_description = 'Yuz rasmi'

    # Ovoz mavjudligini tekshiruvchi funksiya
    def has_voice(self, obj):
        return bool(obj.reference_voice)
    has_voice.boolean = True
    has_voice.short_description = 'Ovoz yozuvi'