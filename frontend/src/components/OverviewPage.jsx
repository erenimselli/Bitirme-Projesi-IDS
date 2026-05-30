import { useEffect, useState } from "react";
import API from "../api/api";

function OverviewPage() {
  const [packets, setPackets] = useState([]);
  const [faceLogs, setFaceLogs] = useState([]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const packetResponse = await API.get("/ids/live-packets");
      setPackets(packetResponse.data || []);

      const faceResponse = await API.get("/auth/face-logs");
      setFaceLogs(faceResponse.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const totalPackets = packets.length;
  const attackPackets = packets.filter((p) => p.final_prediction === "Saldırı");
  const geoPackets = packets.filter((p) => p.geo);
  const avgRisk =
    totalPackets === 0
      ? 0
      : Math.round(
          packets.reduce((sum, p) => sum + Number(p.risk_score || 0), 0) /
            totalPackets
        );

  const lastCritical = [...packets]
    .filter((p) => Number(p.risk_score || 0) >= 85)
    .sort((a, b) => Number(b.risk_score || 0) - Number(a.risk_score || 0))[0];

  const successLogCount = faceLogs.filter(
    (log) => log.status === "SUCCESS" || log.status === "Başarılı"
  ).length;

  const failedLogCount = faceLogs.length - successLogCount;

  const modelStats = calculateModelStats(packets);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Genel Bakış</h2>

      <p style={{ color: "#94a3b8" }}>
        Canlı sniffing, model kararları, geo IP istihbaratı ve yüz doğrulama
        loglarının tek ekranda özetlendiği SOC paneli.
      </p>



      <div style={mainGrid}>
        <section style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>Canlı SOC Durumu</h3>

          <StatusLine
            label="Sniffing Kaynağı"
            value="LIVE_SNIFFING"
            color="#60a5fa"
          />

          <StatusLine
            label="Son Kritik Packet ID"
            value={lastCritical?.packet_id || "Kritik kayıt yok"}
            color={lastCritical ? "#ef4444" : "#94a3b8"}
          />

          <StatusLine
            label="Son Kritik Geo"
            value={
              lastCritical?.geo
                ? `${lastCritical.geo.country} / ${lastCritical.geo.city}`
                : "Geo kayıt yok"
            }
            color="#22c55e"
          />
        </section>

        <section style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>Model Davranış Özeti</h3>

          {Object.entries(modelStats).map(([model, stat]) => (
            <div key={model} style={{ marginBottom: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{model}</strong>
                <span style={{ color: "#94a3b8" }}>
                  {stat.attack} saldırı / {stat.normal} normal
                </span>
              </div>

              <div style={barBg}>
                <div
                  style={{
                    ...barFill,
                    width: `${stat.total === 0 ? 0 : (stat.attack / stat.total) * 100}%`,
                    background: "#ef4444",
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        <section style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>Yüz Doğrulama Özeti</h3>

          <StatusLine label="Başarılı Giriş" value={successLogCount} color="#22c55e" />
          <StatusLine label="Başarısız Giriş" value={failedLogCount} color="#ef4444" />
          <StatusLine
            label="Son Giriş"
            value={faceLogs[0]?.created_at || "Kayıt yok"}
            color="#60a5fa"
          />
        </section>

        <section style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>Son Canlı Paketler</h3>

          {packets.slice(0, 5).map((packet) => (
            <div key={packet.packet_id} style={packetRowStyle}>
              <strong>{packet.packet_id || "-"}</strong>
              <span>{packet.final_prediction}</span>
              <span style={{ color: "#facc15" }}>%{packet.risk_score}</span>
            </div>
          ))}

          {packets.length === 0 && (
            <p style={{ color: "#94a3b8" }}>
              Henüz canlı paket yok.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function calculateModelStats(packets) {
  const stats = {
    "Random Forest": { attack: 0, normal: 0, total: 0 },
    SVM: { attack: 0, normal: 0, total: 0 },
    "Logistic Regression": { attack: 0, normal: 0, total: 0 },
  };

  packets.forEach((packet) => {
    Object.keys(stats).forEach((modelName) => {
      const result = packet.models?.[modelName];
      if (!result) return;

      stats[modelName].total += 1;

      if (result.prediction === "Saldırı") {
        stats[modelName].attack += 1;
      } else {
        stats[modelName].normal += 1;
      }
    });
  });

  return stats;
}

function SummaryCard({ title, value, color }) {
  return (
    <div style={{ ...summaryCard, border: `1px solid ${color}33` }}>
      <p style={{ color: "#94a3b8", margin: 0 }}>{title}</p>
      <h2 style={{ color, margin: "10px 0 0", fontSize: "32px" }}>{value}</h2>
    </div>
  );
}

function StatusLine({ label, value, color }) {
  return (
    <div style={statusLine}>
      <span style={{ color: "#94a3b8" }}>{label}</span>
      <strong style={{ color }}>{value}</strong>
    </div>
  );
}

const summaryGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: "16px",
  marginTop: "22px",
};

const summaryCard = {
  background: "rgba(15,23,42,0.88)",
  borderRadius: "20px",
  padding: "20px",
};

const mainGrid = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "18px",
  marginTop: "20px",
};

const panelStyle = {
  background: "rgba(15,23,42,0.88)",
  border: "1px solid rgba(148,163,184,0.12)",
  borderRadius: "22px",
  padding: "22px",
};

const statusLine = {
  display: "flex",
  justifyContent: "space-between",
  padding: "12px 0",
  borderBottom: "1px solid rgba(148,163,184,0.10)",
};

const barBg = {
  marginTop: "8px",
  height: "9px",
  borderRadius: "999px",
  background: "#020617",
  overflow: "hidden",
};

const barFill = {
  height: "100%",
  borderRadius: "999px",
};

const packetRowStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr 70px",
  gap: "10px",
  padding: "10px 0",
  borderBottom: "1px solid rgba(148,163,184,0.10)",
  color: "#cbd5e1",
};

export default OverviewPage;