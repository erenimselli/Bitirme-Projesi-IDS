import { useEffect, useState } from "react";
import API from "../api/api";

function LiveTraffic() {
  const [livePackets, setLivePackets] = useState([]);
  const [explanation, setExplanation] = useState(null);

  useEffect(() => {
    const fetchLivePackets = async () => {
      try {
        const response = await API.get("/ids/live-packets");
        setLivePackets(response.data || []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchLivePackets();
    const interval = setInterval(fetchLivePackets, 2000);

    return () => clearInterval(interval);
  }, []);

  const explainModel = async (packet, modelName) => {
    try {
      const response = await API.post("/ids/explain", {
        packet,
        model_name: modelName,
      });

      setExplanation(response.data);
    } catch (error) {
      console.error(error);
      alert("Açıklama alınamadı.");
    }
  };

  return (
    <div>
      <div style={headerStyle}>
        <div>
          <h2 style={{ margin: 0 }}>Canlı Gerçek Ağ Trafiği</h2>

          <p style={{ color: "#94a3b8" }}>
            Npcap + Scapy ile yakalanan gerçek ağ paketleri, NSL-KDD formatına
            yaklaştırılarak üç makine öğrenmesi modeliyle yorumlanır.
          </p>
        </div>

        <div style={statusBox}>
          <span style={liveDot} />
          Live Sniffing Aktif
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {livePackets.length === 0 && (
          <div style={emptyBox}>
            Henüz canlı paket yakalanmadı. Tarayıcıdan birkaç site aç veya ağ
            trafiği oluştur.
          </div>
        )}

        {livePackets.slice(0, 15).map((packet, index) => {
          const isAttack = packet.final_prediction === "Saldırı";
          const risk = Number(packet.risk_score || 0);
          const riskColor = getRiskColor(risk);

          return (
            <div
              key={packet.packet_id || index}
              style={{
                background: isAttack
                  ? "linear-gradient(135deg, rgba(127,29,29,0.28), rgba(15,23,42,0.92))"
                  : "linear-gradient(135deg, rgba(20,83,45,0.20), rgba(15,23,42,0.92))",
                border: `1px solid ${isAttack ? "rgba(248,113,113,0.22)" : "rgba(134,239,172,0.18)"}`,
                borderRadius: "22px",
                padding: "18px",
              }}
            >
              <div style={topRowStyle}>
                <div>
                  <div style={packetIdStyle}>{packet.packet_id || "PKT-UNKNOWN"}</div>

                  <h3
                    style={{
                      margin: "8px 0 0",
                      fontSize: "20px",
                      color: isAttack ? "#fca5a5" : "#86efac",
                    }}
                  >
                    {isAttack ? "Şüpheli Trafik" : "Normal Trafik"}
                  </h3>

                  <p style={ipTextStyle}>
                    {packet.source_ip} → {packet.destination_ip}
                  </p>

                  <p style={timeTextStyle}>{packet.timestamp}</p>
                </div>

                <div style={{ textAlign: "right", minWidth: "190px" }}>
                  <div
                    style={{
                      ...finalBadgeStyle,
                      background: isAttack
                        ? "rgba(220,38,38,0.18)"
                        : "rgba(22,163,74,0.16)",
                      color: isAttack ? "#fca5a5" : "#86efac",
                      border: `1px solid ${isAttack ? "rgba(248,113,113,0.25)" : "rgba(134,239,172,0.22)"}`,
                    }}
                  >
                    {isAttack ? "SALDIRI" : "NORMAL"}
                  </div>

                  <div style={riskBoxStyle}>
                    <span style={{ color: "#94a3b8" }}>Risk</span>
                    <strong style={{ color: riskColor }}>%{risk}</strong>
                  </div>

                  <RiskBar risk={risk} />
                </div>
              </div>

              <div style={modelGridStyle}>
                <CompactModelCard
                  shortName="RF"
                  title="Random Forest"
                  data={packet.models?.["Random Forest"]}
                  onExplain={() => explainModel(packet, "Random Forest")}
                />

                <CompactModelCard
                  shortName="SVM"
                  title="SVM"
                  data={packet.models?.["SVM"]}
                  onExplain={() => explainModel(packet, "SVM")}
                />

                <CompactModelCard
                  shortName="LR"
                  title="Logistic Regression"
                  data={packet.models?.["Logistic Regression"]}
                  onExplain={() => explainModel(packet, "Logistic Regression")}
                />
              </div>

              <div style={detailGridStyle}>
                <InfoBadge label="Kaynak" value="LIVE_SNIFFING" />
                <InfoBadge label="Protokol" value={String(packet.protocol || "-").toUpperCase()} />
                <InfoBadge label="Servis" value={formatService(packet.service)} />
                <InfoBadge label="Flag" value={packet.flag || "-"} />
                <InfoBadge label="Byte" value={packet.src_bytes || 0} />
                <InfoBadge
                  label="Geo"
                  value={
                    packet.geo
                      ? `${packet.geo.country || "-"} / ${packet.geo.city || "-"}`
                      : "Yok"
                  }
                />
              </div>
            </div>
          );
        })}
      </div>

      {explanation && (
        <div onClick={() => setExplanation(null)} style={modalOverlayStyle}>
          <div onClick={(e) => e.stopPropagation()} style={modalBoxStyle}>
            <h2 style={{ marginTop: 0 }}>AI Karar Açıklayıcı</h2>

            <p style={{ color: "#93c5fd", fontWeight: "bold" }}>
              Model: {explanation.model} | Tahmin: {explanation.prediction}
            </p>

            <pre style={explanationTextStyle}>{explanation.explanation}</pre>

            <button onClick={() => setExplanation(null)} style={closeButtonStyle}>
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CompactModelCard({ shortName, title, data, onExplain }) {
  if (!data) {
    return (
      <div style={compactModelCardStyle}>
        <span style={modelShortNameStyle}>{shortName}</span>
        <span style={{ color: "#94a3b8" }}>Veri yok</span>
      </div>
    );
  }

  const isAttack = data.prediction === "Saldırı";

  return (
    <div style={compactModelCardStyle}>
      <div>
        <span style={modelShortNameStyle}>{shortName}</span>

        <span style={{ color: "#94a3b8", marginLeft: "10px", fontSize: "13px" }}>
          {title}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <strong style={{ color: isAttack ? "#fca5a5" : "#86efac" }}>
          {data.prediction}
        </strong>

        <button
          onClick={onExplain}
          title="Model kararını açıkla"
          style={questionButtonStyle}
        >
          ?
        </button>
      </div>
    </div>
  );
}

function RiskBar({ risk }) {
  return (
    <div style={riskBarBg}>
      <div
        style={{
          ...riskBarFill,
          width: `${Math.min(100, Math.max(0, risk))}%`,
          background: getRiskColor(risk),
        }}
      />
    </div>
  );
}

function InfoBadge({ label, value }) {
  return (
    <div style={infoBadgeStyle}>
      <span style={{ color: "#94a3b8" }}>{label}: </span>
      <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function formatService(service) {
  const map = {
    http_443: "HTTPS/TLS",
    domain_u: "DNS",
    private: "Private / Other",
    http: "HTTP",
    telnet: "Telnet",
    ftp: "FTP",
    ssh: "SSH",
  };

  return map[service] || service || "-";
}

function getRiskColor(risk) {
  if (risk >= 85) return "#ef4444";
  if (risk >= 60) return "#f97316";
  if (risk >= 35) return "#facc15";
  return "#22c55e";
}

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "22px",
};

const statusBox = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  background: "rgba(22,163,74,0.12)",
  border: "1px solid rgba(134,239,172,0.25)",
  color: "#86efac",
  padding: "12px 16px",
  borderRadius: "999px",
  fontWeight: "bold",
};

const liveDot = {
  width: "10px",
  height: "10px",
  borderRadius: "50%",
  background: "#22c55e",
  boxShadow: "0 0 14px #22c55e",
};

const topRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "22px",
  alignItems: "flex-start",
  marginBottom: "14px",
};

const packetIdStyle = {
  display: "inline-flex",
  padding: "6px 10px",
  borderRadius: "999px",
  background: "rgba(37,99,235,0.18)",
  border: "1px solid rgba(147,197,253,0.25)",
  color: "#93c5fd",
  fontWeight: "bold",
  fontSize: "13px",
};

const ipTextStyle = {
  color: "#cbd5e1",
  marginTop: "7px",
  marginBottom: 0,
  fontSize: "15px",
};

const timeTextStyle = {
  color: "#94a3b8",
  marginTop: "5px",
  marginBottom: 0,
  fontSize: "13px",
};

const finalBadgeStyle = {
  display: "inline-flex",
  justifyContent: "center",
  alignItems: "center",
  minWidth: "110px",
  padding: "10px 14px",
  borderRadius: "999px",
  fontWeight: "900",
  letterSpacing: "0.5px",
  fontSize: "14px",
};

const riskBoxStyle = {
  display: "flex",
  justifyContent: "space-between",
  marginTop: "13px",
  marginBottom: "7px",
  fontSize: "14px",
};

const riskBarBg = {
  width: "100%",
  height: "9px",
  background: "rgba(2,6,23,0.95)",
  borderRadius: "999px",
  overflow: "hidden",
};

const riskBarFill = {
  height: "100%",
  borderRadius: "999px",
};

const modelGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 1fr)",
  gap: "10px",
  marginBottom: "14px",
};

const compactModelCardStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  background: "rgba(2,6,23,0.65)",
  border: "1px solid rgba(148,163,184,0.14)",
  borderRadius: "14px",
  padding: "11px 12px",
  minHeight: "44px",
};

const modelShortNameStyle = {
  color: "#e2e8f0",
  fontWeight: "900",
  fontSize: "15px",
};

const detailGridStyle = {
  display: "flex",
  gap: "9px",
  flexWrap: "wrap",
};

const infoBadgeStyle = {
  background: "rgba(15,23,42,0.72)",
  border: "1px solid rgba(148,163,184,0.12)",
  padding: "8px 10px",
  borderRadius: "10px",
  fontSize: "13px",
};

const questionButtonStyle = {
  width: "23px",
  height: "23px",
  borderRadius: "50%",
  border: "1px solid rgba(147,197,253,0.35)",
  background: "rgba(37,99,235,0.18)",
  color: "#93c5fd",
  cursor: "pointer",
  fontWeight: "bold",
  fontSize: "12px",
};

const emptyBox = {
  background: "rgba(15,23,42,0.88)",
  border: "1px solid rgba(148,163,184,0.12)",
  borderRadius: "20px",
  padding: "25px",
  color: "#94a3b8",
};

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.75)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 999,
  padding: "30px",
};

const modalBoxStyle = {
  width: "650px",
  maxWidth: "95vw",
  background: "#020617",
  border: "1px solid rgba(147,197,253,0.25)",
  borderRadius: "24px",
  padding: "28px",
  boxShadow: "0 0 80px rgba(37,99,235,0.25)",
};

const explanationTextStyle = {
  whiteSpace: "pre-wrap",
  color: "#cbd5e1",
  lineHeight: "1.6",
  background: "rgba(15,23,42,0.75)",
  borderRadius: "16px",
  padding: "18px",
};

const closeButtonStyle = {
  width: "100%",
  marginTop: "18px",
  padding: "13px",
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "12px",
  cursor: "pointer",
  fontWeight: "bold",
};

export default LiveTraffic;