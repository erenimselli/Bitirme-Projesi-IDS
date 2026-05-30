import { useState } from "react";
import Sidebar from "../components/Sidebar";
import OverviewPage from "../components/OverviewPage";
import LiveTraffic from "../components/LiveTraffic";
import ModelPerformance from "../components/ModelPerformance";
import CyberMap from "../components/CyberMap";
import AISocAnalyst from "../components/AISocAnalyst";
import FaceLoginLogs from "../components/FaceLoginLogs";

function PlaceholderPage({ title }) {
  return (
    <div
      style={{
        background: "rgba(15,23,42,0.78)",
        border: "1px solid rgba(148,163,184,0.12)",
        borderRadius: "24px",
        padding: "25px",
        minHeight: "500px",
      }}
    >
      <h2>{title}</h2>
      <p style={{ color: "#94a3b8" }}>
        Bu bölüm için özel içerik burada tasarlanacak.
      </p>
    </div>
  );
}

function DashboardContent({ activePage, aiMessages, setAiMessages }) {
  if (activePage === "Genel Bakış") {
    return <OverviewPage />;
  }

  if (activePage === "Canlı Trafik") {
    return <LiveTraffic />;
  }

  if (activePage === "Model Performansı") {
    return <ModelPerformance />;
  }

  if (activePage === "Siber Harita") {
    return <CyberMap />;
  }

  if (activePage === "AI SOC Analisti") {
    return (
      <AISocAnalyst
        messages={aiMessages}
        setMessages={setAiMessages}
      />
    );
  }

  if (activePage === "Yüz Giriş Kayıtları") {
    return <FaceLoginLogs />;
  }

  return <PlaceholderPage title={activePage} />;
}

function Dashboard() {
  const [activePage, setActivePage] = useState("Genel Bakış");

  const [aiMessages, setAiMessages] = useState([
    {
      sender: "ai",
      text: "Merhaba, ben AI SOC Analisti. Canlı trafik, model sonuçları, geo IP kayıtları ve yüz giriş logları hakkında soru sorabilirsin.",
    },
  ]);

  return (
    <div
      style={{
        display: "flex",
        width: "100vw",
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, #1e3a8a 0%, #020617 40%, #000 100%)",
        color: "white",
      }}
    >
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <main style={{ flex: 1, padding: "35px" }}>

        <DashboardContent
          activePage={activePage}
          aiMessages={aiMessages}
          setAiMessages={setAiMessages}
        />
      </main>
    </div>
  );
}

export default Dashboard;