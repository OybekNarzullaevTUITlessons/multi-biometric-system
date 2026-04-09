import os
import torch
import torchaudio
import librosa
import numpy as np
import json
from deepface import DeepFace

# --- FFmpeg YO'LINI TIZIMGA QO'SHISH ---
# Siz ko'rsatgan manzilni tizim o'zgaruvchilariga qo'shamiz
ffmpeg_bin_path = r"C:\ffmpeg\bin" 
if os.path.exists(ffmpeg_bin_path):
    if ffmpeg_bin_path not in os.environ["PATH"]:
        os.environ["PATH"] += os.pathsep + ffmpeg_bin_path
else:
    print(f"DIQQAT: {ffmpeg_bin_path} manzili topilmadi. FFmpeg ishlamasligi mumkin!")

# --- SPEECHBRAIN VA TORCHAUDIO MONKEY PATCH ---
if not hasattr(torchaudio, "set_audio_backend"):
    def set_backend(backend): pass
    torchaudio.set_audio_backend = set_backend

if not hasattr(torchaudio, "get_audio_backend"):
    def get_backend(): return "soundfile"
    torchaudio.get_audio_backend = get_backend
# ----------------------------------------------------------------------

from speechbrain.pretrained import SpeakerRecognition

# 1. Ovoz modelini yuklash
try:
    voice_model = SpeakerRecognition.from_hparams(
        source="speechbrain/spkrec-ecapa-voxceleb", 
        savedir="pretrained_models/spkrec-ecapa-voxceleb"
    )
    print("Ovoz modeli muvaffaqiyatli tayyor!")
except Exception as e:
    print(f"Ovoz modelini yuklashda xatolik: {e}")

# ==============================================================================
# 2. YUZ BIOMETRIYASI FUNKSIYALARI
# ==============================================================================

def extract_face_embedding(image_path):
    try:
        embedding_objs = DeepFace.represent(img_path=image_path, model_name="Facenet")
        return embedding_objs[0]["embedding"]
    except Exception as e:
        raise ValueError(f"Yuzni aniqlab bo'lmadi: {str(e)}")

def verify_face_match(img1_path, img2_path):
    try:
        result = DeepFace.verify(img1_path=img1_path, img2_path=img2_path, model_name="Facenet")
        distance, threshold = result["distance"], result["threshold"]
        score = max(0.0, 100.0 - (distance / threshold * 50.0)) 
        return min(100.0, score)
    except Exception as e:
        print(f"Yuz solishtirishda xato: {e}")
        return 0.0

# ==============================================================================
# 3. OVOV FUNKSIYALARI (FFmpeg va Librosa bilan)
# ==============================================================================

def extract_voice_embedding(voice_path):
    """Ovoz faylidan FFmpeg yordamida embedding ajratib oladi."""
    try:
        # Librosa FFmpeg yordamida audio faylni ochadi va 16kHz Mono holatga keltiradi
        signal_array, sr = librosa.load(voice_path, sr=16000)
        
        # Audio signalni tensorga o'tkazamiz
        signal = torch.tensor(signal_array, dtype=torch.float32).unsqueeze(0)
        
        with torch.no_grad():
            emb = voice_model.encode_batch(signal)
            
        return emb.squeeze().tolist()
    except Exception as e:
        print(f"DEBUG: FFmpeg orqali o'qishda xato -> {str(e)}")
        raise ValueError(f"Ovoz faylini o'qib bo'lmadi. FFmpeg sozlamalarini tekshiring.")

def verify_voice_match(voice1_path, voice2_vector):
    """Yangi ovozni tayyor vektor bilan solishtiradi."""
    try:
        # Kirish ovozini o'qiymiz
        signal_array, sr = librosa.load(voice1_path, sr=16000)
        signal = torch.tensor(signal_array, dtype=torch.float32).unsqueeze(0)
        
        with torch.no_grad():
            emb1 = voice_model.encode_batch(signal).squeeze()
        
        # Agar baza JSON string qaytarsa, uni listga o'giramiz
        if isinstance(voice2_vector, str):
            voice2_vector = json.loads(voice2_vector)
            
        emb2 = torch.tensor(voice2_vector, dtype=torch.float32)

        # O'xshashlikni hisoblash (Cosine Similarity)
        similarity = torch.nn.functional.cosine_similarity(emb1, emb2, dim=0)
        raw_score = similarity.item()
        
        # -1...1 diapazonni 0...100 foizga o'tkazish
        normalized_score = ((raw_score + 1.0) / 2.0) * 100.0
        return min(100.0, max(0.0, normalized_score))
        
    except Exception as e:
        print(f"Ovoz solishtirishda xato: {e}")
        return 0.0