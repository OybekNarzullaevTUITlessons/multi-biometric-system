import React, { useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import axios, { AxiosError } from "axios";

// Interfacelar o'zgarishsiz qoladi
interface AuthResponse {
  status: string;
  message: string;
  final_score: number;
  details: {
    face_match_score: number;
    voice_match_score: number;
  };
}

const BiometricAuth: React.FC = () => {
  const [username, setUsername] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [authResult, setAuthResult] = useState<AuthResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const webcamRef = useRef<Webcam>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Base64 to File converter
  const dataURLtoFile = (dataurl: string, filename: string): File => {
    const arr = dataurl.split(",");
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new File([u8arr], filename, { type: "image/jpeg" });
  };

  const captureFace = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImagePreview(imageSrc);
      setImageFile(dataURLtoFile(imageSrc, "auth_face.jpg"));
      setErrorMessage("");
    }
  }, [webcamRef]);

  // WAV Converter (Sizning kodingiz barqaror holatda)
  const convertToWav = async (blob: Blob): Promise<Blob> => {
    const arrayBuffer = await blob.arrayBuffer();
    const audioContext = new (
      window.AudioContext || (window as any).webkitAudioContext
    )({ sampleRate: 16000 });
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const numOfChan = audioBuffer.numberOfChannels;
    const length = audioBuffer.length * numOfChan * 2 + 44;
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    let pos = 0;

    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };
    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };

    setUint32(0x46464952);
    setUint32(length - 8);
    setUint32(0x45564157);
    setUint32(0x20746d66);
    setUint32(16);
    setUint16(1);
    setUint16(numOfChan);
    setUint32(audioBuffer.sampleRate);
    setUint32(audioBuffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164);
    setUint32(length - pos - 4);

    for (let i = 0; i < audioBuffer.length; i++) {
      for (let channel = 0; channel < numOfChan; channel++) {
        let sample = audioBuffer.getChannelData(channel)[i];
        sample = Math.max(-1, Math.min(1, sample));
        view.setInt16(
          pos,
          sample < 0 ? sample * 0x8000 : sample * 0x7fff,
          true,
        );
        pos += 2;
      }
    }
    return new Blob([buffer], { type: "audio/wav" });
  };

  const toggleRecording = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mediaRecorderRef.current.ondataavailable = (e) =>
          audioChunksRef.current.push(e.data);
        mediaRecorderRef.current.onstop = async () => {
          const rawBlob = new Blob(audioChunksRef.current);
          const trueWavBlob = await convertToWav(rawBlob);
          setAudioBlob(trueWavBlob);
          setAudioUrl(URL.createObjectURL(trueWavBlob)); // Preview uchun
        };
        mediaRecorderRef.current.start();
        setIsRecording(true);
      } catch {
        setErrorMessage("Mikrofonga ruxsat berilmadi!");
      }
    }
  };

  const handleVerify = async () => {
    if (!username || !imageFile || !audioBlob) {
      setErrorMessage("Iltimos, barcha ma'lumotlarni kiriting!");
      return;
    }
    const formData = new FormData();
    formData.append("username", username);
    formData.append("face_image", imageFile);
    formData.append("voice_audio", audioBlob, "auth_voice.wav");

    try {
      setIsLoading(true);
      const response = await axios.post<AuthResponse>(
        "http://localhost:8000/api/auth/verify/",
        formData,
      );
      setAuthResult(response.data);
    } catch (error) {
      const axiosError = error as AxiosError<AuthResponse>; // ApiErrorResponse emas, AuthResponse qiling

      if (axiosError.response) {
        // Agar status 401 bo'lsa (Rad etildi), natijalarni UI ga chiqaramiz
        if (axiosError.response.status === 401) {
          setAuthResult(axiosError.response.data);
        } else {
          // Boshqa turdagi xatoliklar (404, 500)
          const data = axiosError.response.data as any;
          setErrorMessage(data.error || "Serverda kutilmagan xatolik");
        }
      } else {
        setErrorMessage("Serverga ulanib bo'lmadi");
      }
    }
  };

  return (
    <div
      style={{
        maxWidth: "500px",
        margin: "40px auto",
        padding: "20px",
        border: "1px solid #ddd",
        borderRadius: "12px",
        boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
      }}
    >
      <h2 style={{ textAlign: "center", color: "#333" }}>
        🛡️ Biometrik Kirish
      </h2>

      {/* Result UI */}
      {authResult && (
        <div
          style={{
            padding: "15px",
            borderRadius: "8px",
            backgroundColor:
              authResult.status === "success" ? "#e6fffa" : "#fff5f5",
            border: `1px solid ${authResult.status === "success" ? "#38b2ac" : "#f56565"}`,
            marginBottom: "20px",
          }}
        >
          <h3
            style={{
              margin: "0 0 10px 0",
              color: authResult.status === "success" ? "#234e52" : "#742a2a",
            }}
          >
            {authResult.message}
          </h3>
          <p>
            Umumiy Moslik: <strong>{authResult.final_score}%</strong>
          </p>
          <small>
            Yuz: {authResult.details.face_match_score}% | Ovoz:{" "}
            {authResult.details.voice_match_score}%
          </small>
        </div>
      )}

      {errorMessage && (
        <p style={{ color: "#e53e3e", fontWeight: "bold" }}>{errorMessage}</p>
      )}

      <input
        type="text"
        placeholder="Ismingizni kiriting"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        style={{
          width: "100%",
          padding: "12px",
          marginBottom: "15px",
          borderRadius: "6px",
          border: "1px solid #ccc",
        }}
      />

      <div style={{ position: "relative", marginBottom: "15px" }}>
        {imagePreview ? (
          <img
            src={imagePreview}
            alt="Preview"
            style={{ width: "100%", borderRadius: "8px" }}
          />
        ) : (
          <Webcam
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            style={{ width: "100%", borderRadius: "8px" }}
          />
        )}
        <button
          onClick={captureFace}
          style={{
            width: "100%",
            marginTop: "8px",
            padding: "10px",
            cursor: "pointer",
            backgroundColor: "#4a5568",
            color: "white",
            border: "none",
            borderRadius: "6px",
          }}
        >
          {imagePreview ? "Qayta rasmga olish" : "Yuzni suratga olish"}
        </button>
      </div>

      <div style={{ marginBottom: "20px" }}>
        <button
          onClick={toggleRecording}
          style={{
            width: "100%",
            padding: "12px",
            cursor: "pointer",
            backgroundColor: isRecording ? "#f56565" : "#3182ce",
            color: "white",
            border: "none",
            borderRadius: "6px",
          }}
        >
          {isRecording
            ? "🔴 To'xtatish..."
            : audioBlob
              ? "🎤 Ovoz yozildi (Qayta yozish)"
              : "🎤 Ovozni yozish"}
        </button>
        {audioUrl && (
          <audio
            src={audioUrl}
            controls
            style={{ width: "100%", marginTop: "10px" }}
          />
        )}
      </div>

      <button
        onClick={handleVerify}
        disabled={isLoading}
        style={{
          width: "100%",
          padding: "15px",
          backgroundColor: isLoading ? "#cbd5e0" : "#2f855a",
          color: "white",
          border: "none",
          borderRadius: "8px",
          fontSize: "18px",
          fontWeight: "bold",
          cursor: "pointer",
        }}
      >
        {isLoading ? "Tekshirilmoqda..." : "Tizimga Kirish"}
      </button>
    </div>
  );
};

export default BiometricAuth;
