import { useRef, useState } from "react";
import API from "../api/api";

function FaceLogin({ onLoginSuccess }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [status, setStatus] = useState("");

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      setCameraOpen(true);
      setStatus("Kamera aktif.");
    } catch (error) {
      setStatus("Kamera açılamadı.");
      console.error(error);
    }
  };

  const captureAndSend = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      const formData = new FormData();
      formData.append("image", blob, "face.jpg");

      try {
        setStatus("Yüz doğrulanıyor...");

        const response = await API.post("/auth/face-login", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        setStatus(response.data.message);

        if (response.data.success) {
          onLoginSuccess();
        }
      } catch (error) {
        setStatus("Backend bağlantı hatası.");
        console.error(error);
      }
    }, "image/jpeg");
  };

  return (
    <div style={{ marginTop: "30px", textAlign: "center" }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        style={{
          width: "420px",
          height: "300px",
          background: "#111827",
          border: "2px solid #2563eb",
          borderRadius: "18px",
          objectFit: "cover",
          display: cameraOpen ? "block" : "none",
        }}
      />

      <canvas ref={canvasRef} style={{ display: "none" }} />

      <div>
        <button
          onClick={openCamera}
          style={{
            marginTop: "25px",
            padding: "15px 35px",
            background: "#2563eb",
            border: "none",
            borderRadius: "10px",
            color: "white",
            fontSize: "16px",
            cursor: "pointer",
            marginRight: "10px",
          }}
        >
          Kamerayı Aç
        </button>

        <button
          onClick={captureAndSend}
          disabled={!cameraOpen}
          style={{
            marginTop: "25px",
            padding: "15px 35px",
            background: cameraOpen ? "#16a34a" : "#334155",
            border: "none",
            borderRadius: "10px",
            color: "white",
            fontSize: "16px",
            cursor: cameraOpen ? "pointer" : "not-allowed",
          }}
        >
          Yüzü Doğrula
        </button>
      </div>

      <p style={{ marginTop: "18px", color: "#94a3b8" }}>{status}</p>
    </div>
  );
}

export default FaceLogin;