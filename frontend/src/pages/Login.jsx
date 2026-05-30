import FaceLogin from "../components/FaceLogin";

function Login({ onLoginSuccess }) {
  return (
    <div
      style={{
        width: "100vw",
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, #1e3a8a 0%, #020617 38%, #000 100%)",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "30px",
      }}
    >
      <div
        style={{
          width: "1050px",
          maxWidth: "95vw",
          minHeight: "650px",
          background: "rgba(15,23,42,0.72)",
          border: "1px solid rgba(148,163,184,0.22)",
          borderRadius: "32px",
          boxShadow: "0 0 90px rgba(37,99,235,0.22)",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "55px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              color: "#93c5fd",
              background: "rgba(37,99,235,0.15)",
              border: "1px solid rgba(147,197,253,0.25)",
              padding: "8px 14px",
              borderRadius: "999px",
              width: "fit-content",
              marginBottom: "18px",
            }}
          >
            Biyometrik Yönetici Doğrulama
          </span>

          <h1 style={{ fontSize: "48px", margin: 0, lineHeight: "1.05" }}>
            IDS Yapay Zeka Güvenlik Platformu
          </h1>

          <p style={{ color: "#94a3b8", fontSize: "18px", marginTop: "20px" }}>
            Yönetim paneline erişim yalnızca kayıtlı admin yüz doğrulaması ile
            sağlanır.
          </p>

          <div style={{ marginTop: "30px" }}>
          </div>
        </div>

        <div
          style={{
            background: "rgba(2,6,23,0.75)",
            padding: "45px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            borderLeft: "1px solid rgba(148,163,184,0.12)",
          }}
        >
          <FaceLogin onLoginSuccess={onLoginSuccess} />
        </div>
      </div>
    </div>
  );
}

export default Login;