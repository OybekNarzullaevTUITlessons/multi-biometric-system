from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from django.contrib.auth.models import User
from django.core.files.storage import default_storage
import os
import json

from .models import BiometricProfile
from .ai_services import (
    extract_face_embedding, 
    extract_voice_embedding, 
    verify_face_match, 
    verify_voice_match
)

class BiometricEnrollView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        username = request.data.get('username')
        face_file = request.FILES.get('face_image')
        voice_file = request.FILES.get('voice_audio')

        if not all([username, face_file, voice_file]):
            return Response({'error': "Ma'lumotlar to'liq emas!"}, status=status.HTTP_400_BAD_REQUEST)

        user, created = User.objects.get_or_create(username=username)
        if not created and hasattr(user, 'biometric_profile'):
             return Response({'error': "Foydalanuvchi allaqachon ro'yxatdan o'tgan!"}, status=status.HTTP_400_BAD_REQUEST)

        face_path = default_storage.save(f'tmp/enroll_{username}_face.jpg', face_file)
        voice_path = default_storage.save(f'tmp/enroll_{username}_voice.wav', voice_file)
        full_face_path = os.path.join(default_storage.location, face_path)
        full_voice_path = os.path.join(default_storage.location, voice_path)

        try:
            # AI tahlil (Librosa WebM ni ham o'qiydi)
            face_vector = extract_face_embedding(full_face_path)
            voice_vector = extract_voice_embedding(full_voice_path) 
            
            BiometricProfile.objects.create(
                user=user,
                reference_face=face_file,
                reference_voice=voice_file,
                face_embedding=json.dumps(face_vector),
                voice_embedding=json.dumps(voice_vector)
            )

            return Response({'status': 'success', 'message': f'{username} saqlandi!'}, status=status.HTTP_201_CREATED)
        except Exception as e:
            if created: user.delete()
            return Response({'error': f"Xatolik: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        finally:
            if os.path.exists(full_face_path): os.remove(full_face_path)
            if os.path.exists(full_voice_path): os.remove(full_voice_path)

class BiometricAuthView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        username = request.data.get('username')
        face_file = request.FILES.get('face_image')
        voice_file = request.FILES.get('voice_audio')

        try:
            user = User.objects.get(username=username)
            profile = user.biometric_profile
        except:
            return Response({'error': "Foydalanuvchi topilmadi!"}, status=status.HTTP_404_NOT_FOUND)

        face_path = default_storage.save(f'tmp/auth_{username}_face.jpg', face_file)
        voice_path = default_storage.save(f'tmp/auth_{username}_voice.wav', voice_file)
        full_face_path = os.path.join(default_storage.location, face_path)
        full_voice_path = os.path.join(default_storage.location, voice_path)

        try:
            # AI Tahlil
            face_score = verify_face_match(full_face_path, profile.reference_face.path)
            saved_voice_vector = json.loads(profile.voice_embedding)
            voice_score = verify_voice_match(full_voice_path, saved_voice_vector)

            final_score = (face_score * 0.6) + (voice_score * 0.4)
            
            # MUHIM: Kalit so'zlarni Frontend kodi bilan bir xil qilamiz
            res = {
                'final_score': round(final_score, 2),
                'details': {
                    'face_match_score': round(face_score, 2), # 'face' emas
                    'voice_match_score': round(voice_score, 2) # 'voice' emas
                }
            }

            if final_score >= 70.0:
                return Response({**res, 'status': 'success', 'message': 'Ruxsat berildi!'}, status=status.HTTP_200_OK)
            
            # 401 qaytganda ham 'status' va 'message' ni qo'shib yuboramiz
            return Response({**res, 'status': 'failed', 'message': 'Rad etildi!'}, status=status.HTTP_401_UNAUTHORIZED)

        except Exception as e:
            return Response({'error': f"Tahlil xatosi: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        finally:
            if os.path.exists(full_face_path): os.remove(full_face_path)
            if os.path.exists(full_voice_path): os.remove(full_voice_path)