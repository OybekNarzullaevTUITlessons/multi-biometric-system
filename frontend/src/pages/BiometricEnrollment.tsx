import React, { useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import axios, { AxiosError } from "axios";

// API'dan keladigan xatolik formati uchun interfeys
interface ApiErrorResponse {
  error: string;
}

const BiometricEnrollment: React.FC = () => {
  // State'lar uchun tiplarni belgilash
  const [username, setUsername] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  // Ref'lar uchun tiplarni belgilash
  const webcamRef = useRef<Webcam>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Base64 rasmni File formatiga o'tkazish funksiyasi
  const dataURLtoFile = (dataurl: string, filename: string): File => {
    const arr = dataurl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);

    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  };

  // Rasmga olish
  const captureFace = useCallback(() => {
    // Optional chaining (?) orqali null qiymatlarning oldi olinadi
    const imageSrc = webcamRef.current?.getScreenshot();

    if (imageSrc) {
      const file = dataURLtoFile(imageSrc, "face.jpg");
      setImageFile(file);
      setStatusMessage("Yuz rasmi muvaffaqiyatli olindi!");
    }
  }, [webcamRef]);

  // Ovoz yozishni boshlash/to'xtatish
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

        // BlobEvent tipidan foydalanamiz
        mediaRecorderRef.current.ondataavailable = (event: BlobEvent) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorderRef.current.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: "audio/wav" });
          setAudioBlob(blob);
          setStatusMessage("Ovoz namunasi muvaffaqiyatli yozib olindi!");
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
        setStatusMessage("Ovoz yozilmoqda... Qizil tugmani yana bosing.");
      } catch (err) {
        console.error("Mikrofonga ulanib bo'lmadi:", err);
        setStatusMessage("Mikrofonga ruxsat berilmagan!");
      }
    }
  };

  // Ma'lumotlarni Django backendga yuborish (MouseEvent tipi)
  const handleSubmit = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    if (!username || !imageFile || !audioBlob) {
      setStatusMessage(
        "Iltimos, barcha maydonlarni to'ldiring (Ism, Rasm, Ovoz).",
      );
      return;
    }

    const formData = new FormData();
    formData.append("username", username);
    formData.append("face_image", imageFile);
    formData.append("voice_audio", audioBlob, "voice.wav");

    try {
      setStatusMessage("Ma'lumotlar yuborilmoqda...");

      const response = await axios.post(
        "http://localhost:8000/api/auth/enroll/",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      setStatusMessage(response.data.message);

      // Muvaffaqiyatli yuborilgach, formani tozalash
      setUsername("");
      setImageFile(null);
      setAudioBlob(null);
    } catch (error) {
      // Axios xatoligini to'g'ri tiplash
      const axiosError = error as AxiosError<ApiErrorResponse>;
      setStatusMessage(
        axiosError.response?.data?.error || "Kutilmagan xatolik yuz berdi",
      );
    }
  };

  return (
    <div
      style={{ maxWidth: "500px", margin: "0 auto", fontFamily: "sans-serif" }}
    >
      <h2>Biometrik Ma'lumotlarni Yig'ish</h2>

      <div style={{ marginBottom: "15px" }}>
        <input
          type="text"
          placeholder="Foydalanuvchi nomi"
          value={username}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setUsername(e.target.value)
          }
          style={{ padding: "8px", width: "100%", boxSizing: "border-box" }}
        />
      </div>

      <div style={{ marginBottom: "15px" }}>
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          width="100%"
        />
        <button
          onClick={captureFace}
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "5px",
            cursor: "pointer",
          }}
        >
          Rasmga Olish
        </button>
      </div>

      <div style={{ marginBottom: "15px" }}>
        <button
          onClick={toggleRecording}
          style={{
            width: "100%",
            padding: "10px",
            backgroundColor: isRecording ? "#dc3545" : "#28a745",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          {isRecording
            ? "Yozishni to'xtatish"
            : "Ovozni yozib olish (O'z ismingizni ayting)"}
        </button>
      </div>

      <button
        onClick={handleSubmit}
        style={{
          width: "100%",
          padding: "15px",
          backgroundColor: "#007bff",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
          fontWeight: "bold",
        }}
      >
        Bazaga Saqlash (Enroll)
      </button>

      {statusMessage && (
        <div
          style={{
            marginTop: "15px",
            padding: "10px",
            backgroundColor: "#f8f9fa",
            borderLeft: "4px solid #007bff",
            borderRadius: "4px",
          }}
        >
          <strong>Holat: </strong> {statusMessage}
        </div>
      )}
    </div>
  );
};

export default BiometricEnrollment;
