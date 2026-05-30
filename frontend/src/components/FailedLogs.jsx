import { useEffect, useState } from "react";
import API from "../api/api";

function FailedLogs() {
  const [logs, setLogs] = useState([]);
  const [open, setOpen] = useState(false);

  const fetchLogs = async () => {
    const response = await API.get("/auth/face-logs");
    setLogs(response.data);
  };

  const deleteLog = async (id) => {
    if (!confirm("Bu kayıt silinsin mi?")) return;
    await API.delete(`/auth/face-logs/${id}`);
    fetchLogs();
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <>
      <button
        onClick={() => {
          fetchLogs();
          setOpen(true);
        }}
        style={{
          marginTop: "25px",
          padding: "14px 28px",
          borderRadius: "12px",
          border: "1px solid rgba(239,68,68,0.35)",
          background: "rgba(239,68,68,0.12)",
          color: "#fecaca",
          fontWeight: "bold",
          cursor: "pointer",
        }}
      >
        Yetkisiz Girişleri Görüntüle ({logs.length})
      </button>

      {open && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999,
            padding: "30px",
          }}
        >
          <div
            style={{
              width: "1100px",
              maxWidth: "95vw",
              maxHeight: "88vh",
              overflowY: "auto",
              background: "#020617",
              border: "1px solid #334155",
              borderRadius: "24px",
              padding: "28px",
              boxShadow: "0 0 80px rgba(37,99,235,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "25px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: "white", fontSize: "28px" }}>
                  Yetkisiz Giriş Kayıtları
                </h2>
                <p style={{ color: "#94a3b8" }}>
                  Başarısız yüz doğrulama denemeleri ve yakalanan görüntüler.
                </p>
              </div>

              <button
                onClick={() => setOpen(false)}
                style={{
                  background: "#334155",
                  color: "white",
                  border: "none",
                  padding: "12px 18px",
                  borderRadius: "10px",
                  cursor: "pointer",
                }}
              >
                Kapat
              </button>
            </div>

            {logs.length === 0 ? (
              <p style={{ color: "#94a3b8" }}>Kayıt bulunamadı.</p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                  gap: "18px",
                }}
              >
                {logs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      background: "#0f172a",
                      border: "1px solid rgba(239,68,68,0.35)",
                      borderRadius: "18px",
                      padding: "16px",
                    }}
                  >
                    {log.image_path && (
                      <img
                        src={log.image_path}
                        alt="Yetkisiz giriş"
                        style={{
                          width: "100%",
                          height: "190px",
                          objectFit: "cover",
                          borderRadius: "14px",
                          marginBottom: "14px",
                          border: "1px solid #334155",
                        }}
                      />
                    )}

                    <span
                      style={{
                        display: "inline-block",
                        background: "rgba(239,68,68,0.15)",
                        color: "#fca5a5",
                        padding: "6px 10px",
                        borderRadius: "999px",
                        fontSize: "13px",
                        marginBottom: "10px",
                      }}
                    >
                      Yetkisiz Deneme
                    </span>

                    <p style={{ color: "#e2e8f0" }}>
                      <b>Sonuç:</b> {log.message}
                    </p>

                    <p style={{ color: "#94a3b8" }}>
                      <b>Zaman:</b> {log.created_at}
                    </p>

                    <button
                      onClick={() => deleteLog(log.id)}
                      style={{
                        width: "100%",
                        marginTop: "10px",
                        padding: "11px",
                        background: "#dc2626",
                        color: "white",
                        border: "none",
                        borderRadius: "10px",
                        cursor: "pointer",
                      }}
                    >
                      Kaydı Sil
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default FailedLogs;