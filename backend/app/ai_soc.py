from fastapi import APIRouter
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv
import sqlite3
import joblib
import os
import re

load_dotenv()

router = APIRouter(prefix="/ai", tags=["AI SOC Analyst"])
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

DB_PATH = "database/ids_logs.db"


class AskRequest(BaseModel):
    question: str
    packets: list = []


def get_face_logs():
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        cursor.execute("""
            SELECT id, status, message, confidence, image_path, created_at
            FROM face_login_logs
            ORDER BY id DESC
            LIMIT 10
        """)

        logs = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return logs

    except Exception:
        return []


def get_model_results():
    try:
        return joblib.load("app/models/model_results.pkl")

    except Exception:
        return []


def is_unrelated_question(question):
    unrelated_keywords = [
        "anne",
        "baba",
        "sevgili",
        "aşk",
        "hava",
        "burç",
        "film",
        "şarkı",
        "futbol",
        "galatasaray",
        "fenerbahçe",
        "beşiktaş",
        "kim daha iyi",
        "ben mi",
        "oyun",
        "yemek",
        "kaç derece",
    ]

    question_lower = question.lower()

    return any(keyword in question_lower for keyword in unrelated_keywords)


def find_packet_by_id(packets, question):
    match = re.search(r"PKT-\d+", question.upper())

    if not match:
        return None

    packet_id = match.group(0)

    for packet in packets:
        if str(packet.get("packet_id", "")).upper() == packet_id:
            return packet

    return None


def get_last_critical_packet(packets):
    critical_packets = [
        packet for packet in packets
        if NumberSafe(packet.get("risk_score")) >= 85
        or packet.get("final_prediction") == "Saldırı"
    ]

    if not critical_packets:
        return None

    return critical_packets[0]


def NumberSafe(value):
    try:
        return float(value)
    except Exception:
        return 0


def summarize_packets(packets):
    total = len(packets)

    final_attacks = [
        p for p in packets
        if p.get("final_prediction") == "Saldırı"
    ]

    normal_packets = [
        p for p in packets
        if p.get("final_prediction") == "Normal"
    ]

    geo_packets = [
        p for p in packets
        if p.get("geo")
    ]

    critical_packets = [
        p for p in packets
        if NumberSafe(p.get("risk_score")) >= 85
    ]

    model_stats = {
        "Random Forest": {
            "attack": 0,
            "normal": 0,
            "total": 0,
        },
        "SVM": {
            "attack": 0,
            "normal": 0,
            "total": 0,
        },
        "Logistic Regression": {
            "attack": 0,
            "normal": 0,
            "total": 0,
        },
    }

    risky_services = {}
    geo_countries = {}
    top_risky_packets = sorted(
        packets,
        key=lambda p: NumberSafe(p.get("risk_score")),
        reverse=True
    )[:10]

    for packet in packets:
        service = packet.get("service", "unknown")
        risky_services[service] = risky_services.get(service, 0) + 1

        geo = packet.get("geo")
        if geo:
            country = geo.get("country", "Bilinmiyor")
            geo_countries[country] = geo_countries.get(country, 0) + 1

        for model_name in model_stats:
            result = packet.get("models", {}).get(model_name)

            if not result:
                continue

            model_stats[model_name]["total"] += 1

            if result.get("prediction") == "Saldırı":
                model_stats[model_name]["attack"] += 1
            else:
                model_stats[model_name]["normal"] += 1

    avg_risk = (
        round(
            sum(NumberSafe(p.get("risk_score")) for p in packets) / total,
            2
        )
        if total > 0
        else 0
    )

    return {
        "total_packets": total,
        "final_attack_packets": len(final_attacks),
        "normal_packets": len(normal_packets),
        "geo_packet_count": len(geo_packets),
        "critical_packet_count": len(critical_packets),
        "average_risk": avg_risk,
        "model_live_behavior": model_stats,
        "risky_services": risky_services,
        "geo_countries": geo_countries,
        "last_packets": packets[:10],
        "top_risky_packets": top_risky_packets,
    }


@router.post("/ask")
def ask_ai_soc(request: AskRequest):

    if is_unrelated_question(request.question):
        return {
            "answer": "Bu soru mevcut SOC/IDS veritabanı ve güvenlik sistemi kapsamında değil."
        }

    face_logs = get_face_logs()
    model_results = get_model_results()
    packet_summary = summarize_packets(request.packets)

    selected_packet = find_packet_by_id(
        request.packets,
        request.question
    )

    last_critical_packet = get_last_critical_packet(
        request.packets
    )

    system_prompt = """
Sen bir Türkçe konuşan AI SOC analistisin.

Bu sistem:
- IDS (Intrusion Detection System)
- NSL-KDD veri setiyle eğitilmiş makine öğrenmesi modelleri
- canlı Scapy/Npcap ağ sniffing
- Random Forest / SVM / Logistic Regression model kararları
- packet_id tabanlı canlı paket takibi
- gerçek public IP geo-location çözümleme
- yüz doğrulama giriş sistemi
- SQLite güvenlik logları
- siber harita ve canlı model telemetrisi

üzerine kurulmuş bir bitirme projesidir.

KURALLAR:
- SADECE verilen sistem verileri hakkında konuş.
- "http_443" servisini HTTPS/TLS trafiği olarak yorumla.
- Risk açıklamalarında doğrudan heuristik kuralları referans al.
- Teknik açıklamalarda uydurma güvenlik yorumu yapma.
- Geo IP yoğunluğunu doğrudan saldırı olarak yorumlama.
- CDN, cloud ve büyük servis sağlayıcı trafiğinin United States kaynaklı olabileceğini dikkate al.
- Kesin saldırı iddiası yerine risk ve anomali dili kullan.
- "http_443" için "güvensiz HTTP" ifadesini kullanma.
- Packet analizlerinde risk skorunu, model oylarını, heuristik nedenleri ve servis tipini ayrı ayrı açıkla.
- Canlı trafikte gerçek etiket bilinmediği için "accuracy" iddiası üretme.
- Canlı trafik için "model davranışı", "tahmin", "risk skoru", "geo IP", "packet_id" kavramlarını kullan.
- Kullanıcı PKT-xxxxxx gibi bir packet_id sorarsa özellikle selected_packet verisini açıkla.
- Kullanıcı "son kritik paket" derse last_critical_packet verisini açıkla.
- Packet bulunamazsa açıkça "Bu packet_id mevcut canlı kayıtlar içinde bulunamadı." de.
- Veri yoksa açıkça "bu konuda yeterli kayıt yok" de.
- Uydurma IP, saldırı, ülke, oran veya log üretme.
- Teknik ama anlaşılır Türkçe kullan.
- Cevapları kısa, net ve sunumda kullanılabilir şekilde ver.
- Siber güvenlik, IDS, model performansı, yüz logları ve canlı trafik dışındaki sorulara cevap verme.
"""

    user_context = {
        "user_question": request.question,
        "packet_summary": packet_summary,
        "selected_packet": selected_packet,
        "last_critical_packet": last_critical_packet,
        "model_test_results": model_results,
        "face_login_logs": face_logs,
    }

    response = client.responses.create(
        model="gpt-4o-mini",
        input=[
            {
                "role": "system",
                "content": system_prompt,
            },
            {
                "role": "user",
                "content": f"""
Sistem verileri:

{user_context}

Kullanıcı sorusu:
{request.question}
""",
            },
        ],
    )

    return {
        "answer": response.output_text
    }