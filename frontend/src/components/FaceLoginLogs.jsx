import { useEffect, useState } from "react";
import API from "../api/api";

function FaceLoginLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await API.get("/auth/face-logs");
      setLogs(response.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const deleteLog = async (id) => {
    const ok = window.confirm("Bu yüz giriş kaydı silinsin mi?");
    if (!ok) return;

    try {
      await API.delete(`/auth/face-logs/${id}`);
      setLogs((prev) => prev.filter((log) => log.id !== id));
    } catch (error) {
      console.error(error);
      alert("Kayıt silinemedi.");
    }
  };

  const deleteAllLogs = async () => {
    const ok = window.confirm("Tüm yüz giriş kayıtları silinsin mi?");
    if (!ok) return;

    try {
      await API.delete("/auth/face-logs");
      setLogs([]);
    } catch (error) {
      console.error(error);
      alert("Kayıtlar silinemedi.");
    }
  };

  const downloadImage = async (imageUrl, id) => {
    if (!imageUrl) return;

    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = `face_log_${id}.jpg`;
      document.body.appendChild(a);
      a.click();

      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      alert("Fotoğraf indirilemedi.");
    }
  };

  const successLogs = logs.filter((log) => isSuccess(log.status));
  const failedLogs = logs.filter((log) => !isSuccess(log.status));

  return (
    <div>
      <div style={headerStyle}>
        <div>
          <h2 style={{ marginTop: 0 }}>Yüz Giriş Kayıtları</h2>
          <p style={{ color: "#94a3b8" }}>
            Başarılı ve başarısız yüz doğrulama giriş denemeleri ayrı olarak listelenir.
          </p>
        </div>

        <button onClick={deleteAllLogs} style={deleteAllButtonStyle}>
          Tüm Kayıtları Sil
        </button>
      </div>

      <div style={gridStyle}>
        <LogColumn
          title="Başarılı Girişler"
          logs={successLogs}
          color="#22c55e"
          emptyText="Henüz başarılı giriş kaydı yok."
          deleteLog={deleteLog}
          downloadImage={downloadImage}
        />

        <LogColumn
          title="Başarısız Girişler"
          logs={failedLogs}
          color="#ef4444"
          emptyText="Henüz başarısız giriş kaydı yok."
          deleteLog={deleteLog}
          downloadImage={downloadImage}
        />
      </div>
    </div>
  );
}

function LogColumn({ title, logs, color, emptyText, deleteLog, downloadImage }) {
  return (
    <div style={columnStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
        <h3 style={{ margin: 0, color }}>{title}</h3>
        <span style={{ color: "#94a3b8" }}>{logs.length} kayıt</span>
      </div>

      {logs.length === 0 && <div style={emptyStyle}>{emptyText}</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {logs.map((log) => {
          const imageSrc = getImageSrc(log.image_path);

          return (
            <div key={log.id} style={{ ...cardStyle, border: `1px solid ${color}33` }}>
              <div style={{ display: "grid", gridTemplateColumns: "95px 1fr", gap: "14px" }}>
                {imageSrc ? (
                  <img src={imageSrc} alt="face log" style={{ ...imageStyle, border: `2px solid ${color}` }} />
                ) : (
                  <div style={noImageStyle}>Görsel yok</div>
                )}

                <div>
                  <h4 style={{ margin: 0, color }}>
                    {isSuccess(log.status) ? "✅ Başarılı Giriş" : "❌ Başarısız Giriş"}
                  </h4>

                  <p style={{ color: "#94a3b8", margin: "8px 0" }}>{log.message}</p>

                  <InfoLine label="Confidence" value={normalizeConfidence(log.confidence)} />
                  <InfoLine label="Tarih/Saat" value={log.created_at} />
                  <InfoLine label="Kayıt ID" value={log.id} />
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
                <button
                  onClick={() => downloadImage(imageSrc, log.id)}
                  disabled={!imageSrc}
                  style={downloadButtonStyle}
                >
                  Fotoğrafı İndir
                </button>

                <button onClick={() => deleteLog(log.id)} style={deleteButtonStyle}>
                  Kaydı Sil
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function isSuccess(status) {
  return status === "SUCCESS" || status === "Başarılı";
}

function normalizeConfidence(confidence) {
  if (!confidence) return "Bilinmiyor";
  return String(confidence).replace("%%", "%");
}

function getImageSrc(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith("http")) return imagePath;
  return `http://127.0.0.1:8000/${imagePath}`;
}

function InfoLine({ label, value }) {
  return (
    <p style={{ margin: "5px 0", color: "#cbd5e1", fontSize: "14px" }}>
      <span style={{ color: "#94a3b8" }}>{label}: </span>
      {value}
    </p>
  );
}

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "22px",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "20px",
};

const columnStyle = {
  background: "rgba(15,23,42,0.88)",
  border: "1px solid rgba(148,163,184,0.12)",
  borderRadius: "24px",
  padding: "22px",
  minHeight: "560px",
};

const cardStyle = {
  background: "rgba(2,6,23,0.72)",
  borderRadius: "18px",
  padding: "14px",
};

const imageStyle = {
  width: "95px",
  height: "95px",
  objectFit: "cover",
  borderRadius: "15px",
};

const noImageStyle = {
  width: "95px",
  height: "95px",
  borderRadius: "15px",
  background: "#020617",
  color: "#94a3b8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "13px",
  textAlign: "center",
};

const emptyStyle = {
  color: "#94a3b8",
  background: "rgba(2,6,23,0.55)",
  borderRadius: "16px",
  padding: "18px",
};

const deleteAllButtonStyle = {
  background: "#ef4444",
  color: "white",
  border: "none",
  borderRadius: "12px",
  padding: "12px 18px",
  cursor: "pointer",
  fontWeight: "bold",
};

const downloadButtonStyle = {
  flex: 1,
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "10px",
  padding: "10px",
  cursor: "pointer",
  fontWeight: "bold",
};

const deleteButtonStyle = {
  flex: 1,
  background: "#dc2626",
  color: "white",
  border: "none",
  borderRadius: "10px",
  padding: "10px",
  cursor: "pointer",
  fontWeight: "bold",
};

export default FaceLoginLogs;