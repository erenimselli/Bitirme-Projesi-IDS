from fastapi import APIRouter
from pydantic import BaseModel
from app.detector import predict_random_packet
from app.live_sniffer import captured_packets
import joblib

router = APIRouter(prefix="/ids", tags=["IDS"])


class ExplainRequest(BaseModel):
    model_name: str
    packet: dict


@router.get("/packet")
def get_packet():
    return predict_random_packet()


@router.get("/model-results")
def get_model_results():
    results = joblib.load("app/models/model_results.pkl")
    return results


@router.get("/live-packets")
def get_live_packets():
    return captured_packets


def format_service(service):
    service_map = {
        "http_443": "HTTPS/TLS",
        "domain_u": "DNS",
        "private": "Private / Other",
        "http": "HTTP",
        "telnet": "Telnet",
        "ftp": "FTP",
        "ssh": "SSH",
    }

    return service_map.get(service, service)


@router.post("/explain")
def explain_decision(request: ExplainRequest):
    packet = request.packet
    model_name = request.model_name

    model_result = packet.get("models", {}).get(model_name, {})
    prediction = model_result.get("prediction", "Bilinmiyor")
    correct = model_result.get("correct", None)

    packet_id = packet.get("packet_id", "Bilinmiyor")
    service = packet.get("service", "bilinmiyor")
    protocol = packet.get("protocol", "bilinmiyor")
    src_bytes = packet.get("src_bytes", 0)
    dst_bytes = packet.get("dst_bytes", 0)
    real_label = packet.get("real_label", "Bilinmiyor")
    risk_score = packet.get("risk_score", 0)
    heuristic_reasons = packet.get("heuristic_reasons", [])

    readable_service = format_service(service)

    reasons = []

    if heuristic_reasons:
      reasons.extend(heuristic_reasons)

    if service in ["telnet", "ftp", "shell", "login"]:
        reasons.append(
            f"{readable_service} servisi güvenlik açısından daha dikkatli izlenmesi gereken bir servis olabilir."
        )

    if service == "private":
        reasons.append(
            "Servis tipi belirli standart portlardan biriyle eşleşmediği için Private / Other olarak sınıflandırılmıştır."
        )

    if service == "http_443":
        reasons.append(
            "Paket HTTPS/TLS trafiği olarak yorumlanmıştır."
        )

    if service == "domain_u":
        reasons.append(
            "Paket DNS trafiği olarak yorumlanmıştır."
        )

    if src_bytes > 3000:
        reasons.append(
            "Kaynak taraftan gönderilen veri miktarı normalden yüksek görünüyor."
        )

    if dst_bytes > 3000:
        reasons.append(
            "Hedef sistemden dönen veri miktarı yüksek olduğu için trafik dikkat çekici görünüyor."
        )

    if not reasons:
        reasons.append(
            "Paket davranışı mevcut canlı trafik profiline yakın göründüğü için model düşük riskli yorumlamış olabilir."
        )

    if real_label == "Bilinmiyor":
        result_text = (
            f"{model_name} modeli {packet_id} paketini canlı trafik üzerinde "
            f"'{prediction}' olarak yorumladı."
        )
    else:
        if correct:
            result_text = (
                f"{model_name} modeli {packet_id} paketini veri seti etiketine uygun şekilde sınıflandırdı."
            )
        else:
            result_text = (
                f"{model_name} modeli {packet_id} paketini veri seti etiketinden farklı yorumladı. "
                f"Gerçek etiket: {real_label}, model tahmini: {prediction}."
            )

    explanation = (
        f"{result_text}\n\n"
        f"Paket Özeti:\n"
        f"- Packet ID: {packet_id}\n"
        f"- Model Tahmini: {prediction}\n"
        f"- Risk Skoru: %{risk_score}\n"
        f"- Protokol: {str(protocol).upper()}\n"
        f"- Servis: {readable_service}\n"
        f"- Kaynak Byte: {src_bytes}\n"
        f"- Hedef Byte: {dst_bytes}\n\n"
        f"Kararı etkileyebilecek noktalar:\n"
        + "\n".join([f"- {reason}" for reason in reasons])
        + "\n\nNot: Canlı sniffing verilerinde gerçek etiket bulunmadığı için bu açıklama model tahmini, risk skoru ve heuristik göstergelere dayanır."
    )

    return {
        "model": model_name,
        "prediction": prediction,
        "correct": correct,
        "explanation": explanation
    }