import { useEffect, useState } from "react";
import API from "../api/api";

function ModelPerformance() {
  const [results, setResults] = useState([]);
  const [livePackets, setLivePackets] = useState([]);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await API.get("/ids/model-results");
        setResults(response.data || []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchResults();
  }, []);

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
    const interval = setInterval(fetchLivePackets, 1500);

    return () => clearInterval(interval);
  }, []);

  const liveStats = calculateLiveStats(livePackets);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Model Performans ve Canlı Telemetri</h2>

      <p style={{ color: "#94a3b8" }}>
        Üst bölüm NSL-KDD test sonuçlarını, alt bölüm ise canlı sniffing sırasında
        modellerin anlık karar davranışını gösterir.
      </p>

      <h3 style={{ marginTop: "28px" }}>Eğitim Sonrası Sabit Test Sonuçları</h3>

      <div style={grid3}>
        {results.map((model) => (
          <PerformanceCard key={model.model} model={model} />
        ))}
      </div>

      <h3 style={{ marginTop: "36px", color: "#86efac" }}>
        Canlı Sniffing Telemetrisi
      </h3>

      <div style={grid3}>
        {Object.entries(liveStats).map(([modelName, stat]) => {
          const attackRatio = stat.total === 0 ? 0 : stat.attack / stat.total;
          const normalRatio = stat.total === 0 ? 0 : stat.normal / stat.total;
          const consensusRatio =
            stat.total === 0 ? 0 : stat.consensusAgree / stat.total;

          return (
            <TelemetryCard
              key={modelName}
              modelName={modelName}
              stat={stat}
              attackRatio={attackRatio}
              normalRatio={normalRatio}
              consensusRatio={consensusRatio}
            />
          );
        })}
      </div>
    </div>
  );
}

function calculateLiveStats(packets) {
  const stats = {
    "Random Forest": {
      attack: 0,
      normal: 0,
      total: 0,
      consensusAgree: 0,
    },
    SVM: {
      attack: 0,
      normal: 0,
      total: 0,
      consensusAgree: 0,
    },
    "Logistic Regression": {
      attack: 0,
      normal: 0,
      total: 0,
      consensusAgree: 0,
    },
  };

  packets.forEach((packet) => {
    const models = packet.models || {};
    const attackVotes = Object.values(models).filter(
      (m) => m.prediction === "Saldırı"
    ).length;

    const consensusPrediction = attackVotes >= 2 ? "Saldırı" : "Normal";

    Object.keys(stats).forEach((modelName) => {
      const result = models[modelName];

      if (!result) return;

      stats[modelName].total += 1;

      if (result.prediction === "Saldırı") {
        stats[modelName].attack += 1;
      } else {
        stats[modelName].normal += 1;
      }

      if (result.prediction === consensusPrediction) {
        stats[modelName].consensusAgree += 1;
      }
    });
  });

  return stats;
}

function TelemetryCard({
  modelName,
  stat,
  attackRatio,
  normalRatio,
  consensusRatio,
}) {
  return (
    <div style={telemetryCardStyle}>
      <h3 style={{ marginTop: 0, fontSize: "22px" }}>{modelName}</h3>

      <div style={miniGrid3}>
        <MiniBox label="Toplam Analiz" value={stat.total} color="#60a5fa" />
        <MiniBox label="Saldırı" value={stat.attack} color="#f87171" />
        <MiniBox label="Normal" value={stat.normal} color="#86efac" />
      </div>

      <Metric label="Saldırı Tahmin Oranı" value={attackRatio} color="#ef4444" />
      <Metric label="Normal Tahmin Oranı" value={normalRatio} color="#22c55e" />
      <Metric label="Consensus Uyum Oranı" value={consensusRatio} color="#38bdf8" />

      <p style={{ color: "#94a3b8", marginTop: "14px", lineHeight: "1.5" }}>
        Bu model canlı trafikte son {stat.total} paketi analiz etti;{" "}
        {stat.attack} paketi saldırı, {stat.normal} paketi normal olarak
        yorumladı.
      </p>
    </div>
  );
}

function PerformanceCard({ model }) {
  return (
    <div style={performanceCardStyle}>
      <h3 style={{ marginTop: 0, fontSize: "24px" }}>{model.model}</h3>

      <Metric label="Accuracy" value={model.accuracy} color="#22c55e" />
      <Metric label="Precision" value={model.precision} color="#38bdf8" />
      <Metric label="Recall" value={model.recall} color="#facc15" />
      <Metric label="F1-Score" value={model.f1_score} color="#a78bfa" />
    </div>
  );
}

function MiniBox({ label, value, color }) {
  return (
    <div
      style={{
        background: "rgba(2,6,23,0.55)",
        border: `1px solid ${color}33`,
        borderRadius: "14px",
        padding: "12px",
      }}
    >
      <p style={{ color: "#94a3b8", margin: 0, fontSize: "13px" }}>{label}</p>
      <h3 style={{ color, margin: "8px 0 0", fontSize: "22px" }}>{value}</h3>
    </div>
  );
}

function Metric({ label, value, color = "#22c55e" }) {
  const percent = Math.round(value * 100);

  return (
    <div style={{ marginTop: "15px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "7px",
        }}
      >
        <span style={{ color: "#cbd5e1" }}>{label}</span>
        <span style={{ color, fontWeight: "bold" }}>%{percent}</span>
      </div>

      <div
        style={{
          height: "9px",
          background: "#020617",
          borderRadius: "999px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${percent}%`,
            background: color,
            borderRadius: "999px",
          }}
        />
      </div>
    </div>
  );
}

const grid3 = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: "18px",
  marginTop: "16px",
};

const miniGrid3 = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: "12px",
  marginBottom: "16px",
};

const performanceCardStyle = {
  background: "rgba(15,23,42,0.88)",
  border: "1px solid rgba(148,163,184,0.12)",
  borderRadius: "22px",
  padding: "24px",
};

const telemetryCardStyle = {
  background: "rgba(15,23,42,0.88)",
  border: "1px solid rgba(34,197,94,0.25)",
  borderRadius: "22px",
  padding: "24px",
};

export default ModelPerformance;