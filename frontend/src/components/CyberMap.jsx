import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Polyline,
} from "react-leaflet";
import { useEffect, useState } from "react";
import API from "../api/api";
import "leaflet/dist/leaflet.css";

function CyberMap() {
  const [packets, setPackets] = useState([]);

  useEffect(() => {
    const fetchPackets = async () => {
      try {
        const response = await API.get("/ids/live-packets");
        setPackets(response.data || []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchPackets();

    const interval = setInterval(fetchPackets, 2000);

    return () => clearInterval(interval);
  }, []);

  const iskenderunSOC = [36.5872, 36.1735];

  const mappedAttacks = packets
    .filter((packet) => packet.geo && packet.geo.lat && packet.geo.lng)
    .sort((a, b) => Number(b.risk_score || 0) - Number(a.risk_score || 0))
    .slice(0, 40);

  return (
    <div>
      <style>
        {`
          .leaflet-container {
            background: #020617;
            filter: saturate(0.85) contrast(1.05);
          }

          .leaflet-control-attribution {
            background: rgba(2, 6, 23, 0.75) !important;
            color: #94a3b8 !important;
          }

          .leaflet-popup-content-wrapper {
            background: #020617;
            color: #e2e8f0;
            border: 1px solid rgba(148,163,184,0.25);
            border-radius: 14px;
          }

          .leaflet-popup-tip {
            background: #020617;
          }

          .attack-line {
            animation: dashMove 1.1s linear infinite;
          }

          @keyframes dashMove {
            from { stroke-dashoffset: 48; }
            to { stroke-dashoffset: 0; }
          }
        `}
      </style>

      <h2 style={{ marginTop: 0 }}>Siber Harita</h2>

      <p style={{ color: "#94a3b8" }}>
        Canlı sniffing ile yakalanan public IP trafiği, gerçek geo-location
        bilgileriyle dünya haritası üzerinde görselleştirilir.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.5fr 420px",
          gap: "20px",
          marginTop: "24px",
        }}
      >
        <div
          style={{
            position: "relative",
            height: "680px",
            borderRadius: "26px",
            overflow: "hidden",
            border: "1px solid rgba(148,163,184,0.15)",
            boxShadow: "0 0 80px rgba(37,99,235,0.16)",
          }}
        >
          <MapContainer
            center={[28, 15]}
            zoom={2}
            minZoom={2}
            style={{ width: "100%", height: "100%" }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <CircleMarker
              center={iskenderunSOC}
              radius={16}
              pathOptions={{
                color: "#22c55e",
                fillColor: "#22c55e",
                fillOpacity: 0.9,
                weight: 3,
              }}
            >
              <Popup>
                <strong>Hatay / İskenderun SOC Merkezi</strong>
                <br />
                Ana Savunma Ağı
              </Popup>
            </CircleMarker>

            <CircleMarker
              center={iskenderunSOC}
              radius={30}
              pathOptions={{
                color: "#22c55e",
                fillColor: "#22c55e",
                fillOpacity: 0.08,
                weight: 1,
              }}
            />

            {mappedAttacks.map((attack, index) => {
              const coords = [attack.geo.lat, attack.geo.lng];
              const riskColor = getRiskColor(attack.risk_score);

              return (
                <div key={`${attack.geo.ip}-${index}`}>
                  <Polyline
                    positions={[coords, iskenderunSOC]}
                    pathOptions={{
                      color: riskColor,
                      weight: Number(attack.risk_score || 0) >= 85 ? 4 : 2.5,
                      opacity: 0.8,
                      dashArray: "8 10",
                      className: "attack-line",
                    }}
                  />

                  <CircleMarker
                    center={coords}
                    radius={Number(attack.risk_score || 0) >= 85 ? 13 : 10}
                    pathOptions={{
                      color: riskColor,
                      fillColor: riskColor,
                      fillOpacity: 0.9,
                      weight: 3,
                    }}
                  >
                    <Popup>
                      <div style={{ minWidth: "240px" }}>
                        <h3 style={{ marginTop: 0, color: riskColor }}>
                          Canlı IP Trafiği
                        </h3>

                        <p><strong>Geo IP:</strong> {attack.geo.ip}</p>
                        <p><strong>Kaynak IP:</strong> {attack.source_ip}</p>
                        <p><strong>Hedef IP:</strong> {attack.destination_ip}</p>
                        <p><strong>Ülke:</strong> {attack.geo.country}</p>
                        <p><strong>Şehir:</strong> {attack.geo.city}</p>
                        <p><strong>ISP:</strong> {attack.geo.isp}</p>
                        <p><strong>Servis:</strong> {attack.service}</p>
                        <p><strong>Risk:</strong> %{attack.risk_score}</p>
                        <p><strong>Final Karar:</strong> {attack.final_prediction}</p>
                      </div>
                    </Popup>
                  </CircleMarker>

                  <CircleMarker
                    center={coords}
                    radius={Number(attack.risk_score || 0) >= 85 ? 26 : 20}
                    pathOptions={{
                      color: riskColor,
                      fillColor: riskColor,
                      fillOpacity: 0.08,
                      weight: 1,
                    }}
                  />
                </div>
              );
            })}
          </MapContainer>

          <div
            style={{
              position: "absolute",
              left: "22px",
              bottom: "22px",
              zIndex: 500,
              background: "rgba(2,6,23,0.86)",
              border: "1px solid rgba(148,163,184,0.18)",
              borderRadius: "18px",
              padding: "14px 16px",
              color: "#cbd5e1",
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              style={{
                color: "#f8fafc",
                fontWeight: "bold",
                marginBottom: "8px",
              }}
            >
              Harita Katmanı
            </div>

            <LegendItem color="#ef4444" text="Kritik Risk" />
            <LegendItem color="#f97316" text="Yüksek Risk" />
            <LegendItem color="#eab308" text="Orta Risk" />
            <LegendItem color="#22c55e" text="İskenderun SOC" />
          </div>
        </div>

        <div
          style={{
            background: "rgba(15,23,42,0.88)",
            border: "1px solid rgba(148,163,184,0.12)",
            borderRadius: "26px",
            padding: "24px",
            height: "680px",
            overflowY: "auto",
          }}
        >
          <h2 style={{ marginTop: 0 }}>Canlı Geo Threat Feed</h2>

          <p style={{ color: "#94a3b8" }}>
            Geo-location bilgisi çözümlenen public IP trafiği.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: "12px",
              marginTop: "18px",
              marginBottom: "20px",
            }}
          >
            <MiniStat
              title="Geo IP Kaydı"
              value={mappedAttacks.length}
              color="#60a5fa"
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {mappedAttacks.length === 0 && (
              <div style={{ color: "#94a3b8", lineHeight: "1.6" }}>
                Henüz geo-location çözümlenmiş public IP paketi yok.
                YouTube, Speedtest veya birkaç farklı site açıp tekrar bekle.
              </div>
            )}

            {mappedAttacks.map((attack, index) => {
              const riskColor = getRiskColor(attack.risk_score);

              return (
                <div
                  key={`${attack.geo.ip}-${index}`}
                  style={{
                    background: "rgba(2,6,23,0.75)",
                    border: `1px solid ${riskColor}44`,
                    borderRadius: "18px",
                    padding: "16px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "10px",
                    }}
                  >
                    <strong style={{ color: riskColor }}>
                      {attack.geo.country} / {attack.geo.city}
                    </strong>

                    <span style={{ color: "#94a3b8", fontSize: "13px" }}>
                      {attack.timestamp}
                    </span>
                  </div>

                  <p style={infoText}>🌐 Geo IP: {attack.geo.ip}</p>
                  <p style={infoText}>📡 ISP: {attack.geo.isp}</p>
                  <p style={infoText}>🛰️ Servis: {attack.service}</p>
                  <p style={infoText}>⚠️ Risk Skoru: %{attack.risk_score}</p>
                  <p style={infoText}>🧠 Final Karar: Şüpheli Trafik </p>
                  <p style={infoText}>🎯 Hedef: Hatay / İskenderun SOC</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function getRiskColor(score) {
  if (score >= 85) return "#ef4444";
  if (score >= 70) return "#f97316";
  return "#eab308";
}

function LegendItem({ color, text }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "9px",
        marginTop: "6px",
      }}
    >
      <span
        style={{
          width: "11px",
          height: "11px",
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 12px ${color}`,
        }}
      />
      <span style={{ fontSize: "13px" }}>{text}</span>
    </div>
  );
}

function MiniStat({ title, value, color }) {
  return (
    <div
      style={{
        background: "rgba(2,6,23,0.62)",
        border: `1px solid ${color}33`,
        borderRadius: "16px",
        padding: "14px",
      }}
    >
      <p style={{ color: "#94a3b8", margin: 0, fontSize: "13px" }}>{title}</p>
      <h2 style={{ color, margin: "8px 0 0", fontSize: "26px" }}>
        {value}
      </h2>
    </div>
  );
}

const infoText = {
  color: "#cbd5e1",
  margin: "7px 0",
};

export default CyberMap;