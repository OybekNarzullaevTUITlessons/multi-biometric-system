from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # Agar shu yerda 'api/' yozilgan bo'lsa, 1-yechimni qiling.
    # Agar React'dagi manzil ishlashini xohlasangiz, uni bo'sh qoldiring:
    path('api/', include('api.urls')), 
]

# Rasm va audio fayllarni ko'rish uchun (Media marshrutlari)
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)