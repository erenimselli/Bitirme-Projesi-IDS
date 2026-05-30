function Sidebar({ activePage, setActivePage }) {
const menuItems = [
  "Genel Bakış",
  "Canlı Trafik",
  "Model Performansı",
  "Siber Harita",
  "AI SOC Analisti",
  "Yüz Giriş Kayıtları",
];

  return (
    <div
      style={{
        width: "280px",
        background: "rgba(2,6,23,0.95)",
        borderRight: "1px solid rgba(148,163,184,0.12)",
        padding: "30px 20px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ marginBottom: "35px" }}>
        <h2 style={{ color: "white", margin: 0 }}>
          IDS AI PLATFORM
        </h2>

        <p
          style={{
            color: "#94a3b8",
            marginTop: "10px",
            fontSize: "14px",
          }}
        >
          Siber Savunma Merkezi
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {menuItems.map((item) => (
          <button
            key={item}
            onClick={() => setActivePage(item)}
            style={{
              padding: "15px",
              borderRadius: "12px",
              border:
                activePage === item
                  ? "1px solid #2563eb"
                  : "1px solid transparent",

              background:
                activePage === item
                  ? "rgba(37,99,235,0.15)"
                  : "transparent",

              color:
                activePage === item
                  ? "#93c5fd"
                  : "#e2e8f0",

              textAlign: "left",
              cursor: "pointer",
              fontSize: "15px",
              transition: "0.2s",
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <div
        style={{
          marginTop: "auto",
          padding: "18px",
          borderRadius: "16px",
          background: "rgba(22,163,74,0.12)",
          border: "1px solid rgba(134,239,172,0.2)",
        }}
      >
        <p
          style={{
            color: "#86efac",
            margin: 0,
            fontWeight: "bold",
          }}
        >
          Sistem Durumu: Aktif
        </p>
      </div>
    </div>
  );
}

export default Sidebar;