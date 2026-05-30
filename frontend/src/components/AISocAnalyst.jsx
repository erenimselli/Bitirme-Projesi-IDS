import { useEffect, useState } from "react";
import API from "../api/api";

function AISocAnalyst({ messages, setMessages }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [livePackets, setLivePackets] = useState([]);

  useEffect(() => {
    const fetchPackets = async () => {
      try {
        const response = await API.get("/ids/live-packets");
        setLivePackets(response.data || []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchPackets();
    const interval = setInterval(fetchPackets, 2000);

    return () => clearInterval(interval);
  }, []);

  const sendQuestion = async () => {
    if (!question.trim() || loading) return;

    const userQuestion = question;

    setMessages((prev) => [...prev, { sender: "user", text: userQuestion }]);
    setQuestion("");
    setLoading(true);

    try {
      const response = await API.post("/ai/ask", {
        question: userQuestion,
        packets: livePackets,
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: response.data.answer,
        },
      ]);
    } catch (error) {
      console.error(error);

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "AI SOC Analisti şu anda cevap veremedi. Backend veya API key bağlantısını kontrol et.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleQuestions = [
    "Son 20 canlı paketi özetle.",
    "Son kritik paketi açıkla.",
    "En yüksek riskli paketin packet ID değeri nedir?",
    "PKT-000001 numaralı paketi açıkla.",
    "Geo IP kayıtlarına göre trafik nerelerden geliyor?",
    "Hangi model canlı trafikte daha agresif davranıyor?",
  ];

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>AI SOC Analisti</h2>

      <p style={{ color: "#94a3b8" }}>
        OpenAI destekli SOC asistanı; canlı sniffing paketlerini, packet ID
        bilgilerini, model kararlarını, geo IP verilerini ve yüz giriş loglarını analiz eder.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <MiniStat title="Canlı Paket" value={livePackets.length} color="#60a5fa" />
        <MiniStat
          title="Kritik Risk"
          value={livePackets.filter((p) => Number(p.risk_score || 0) >= 85).length}
          color="#ef4444"
        />
        <MiniStat
          title="Geo IP"
          value={livePackets.filter((p) => p.geo).length}
          color="#22c55e"
        />
        <MiniStat
          title="Son Paket"
          value={livePackets[0]?.packet_id || "-"}
          color="#facc15"
        />
      </div>

      <div
        style={{
          background: "#020617",
          border: "1px solid rgba(148,163,184,0.15)",
          borderRadius: "20px",
          padding: "20px",
          height: "420px",
          overflowY: "auto",
          marginBottom: "18px",
        }}
      >
        {messages.map((msg, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              justifyContent: msg.sender === "user" ? "flex-end" : "flex-start",
              marginBottom: "14px",
            }}
          >
            <div
              style={{
                maxWidth: "75%",
                background:
                  msg.sender === "user"
                    ? "rgba(37,99,235,0.9)"
                    : "rgba(30,41,59,0.95)",
                color: "white",
                padding: "14px 16px",
                borderRadius: "16px",
                lineHeight: "1.5",
                whiteSpace: "pre-wrap",
              }}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ color: "#94a3b8" }}>
            AI SOC Analisti canlı sistem verilerini inceliyor...
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: "12px" }}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendQuestion();
          }}
          placeholder="Örn: PKT-000154 numaralı paketi açıkla"
          style={{
            flex: 1,
            padding: "15px",
            borderRadius: "12px",
            border: "1px solid #334155",
            background: "#020617",
            color: "white",
            outline: "none",
            fontSize: "15px",
          }}
        />

        <button
          onClick={sendQuestion}
          disabled={loading}
          style={{
            padding: "15px 24px",
            background: loading ? "#334155" : "#2563eb",
            color: "white",
            border: "none",
            borderRadius: "12px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "bold",
          }}
        >
          {loading ? "Analiz..." : "Gönder"}
        </button>
      </div>

      <div
        style={{
          marginTop: "18px",
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "12px",
        }}
      >
        {sampleQuestions.map((sample) => (
          <button
            key={sample}
            onClick={() => setQuestion(sample)}
            style={{
              textAlign: "left",
              padding: "13px",
              borderRadius: "12px",
              border: "1px solid rgba(148,163,184,0.15)",
              background: "rgba(15,23,42,0.75)",
              color: "#cbd5e1",
              cursor: "pointer",
            }}
          >
            {sample}
          </button>
        ))}
      </div>
    </div>
  );
}

function MiniStat({ title, value, color }) {
  return (
    <div
      style={{
        background: "rgba(15,23,42,0.88)",
        border: `1px solid ${color}33`,
        borderRadius: "16px",
        padding: "14px",
      }}
    >
      <p style={{ color: "#94a3b8", margin: 0, fontSize: "13px" }}>{title}</p>
      <h3 style={{ color, margin: "8px 0 0", fontSize: "22px" }}>{value}</h3>
    </div>
  );
}

export default AISocAnalyst;