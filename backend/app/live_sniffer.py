import requests
import ipaddress
from scapy.all import sniff
from scapy.layers.inet import IP, TCP, UDP, ICMP
from datetime import datetime
import pandas as pd
import joblib
import random
import warnings

warnings.filterwarnings("ignore", category=UserWarning)

captured_packets = []

PACKET_SAMPLE_RATE = 2
packet_counter = 0
analyzed_packet_id = 0

geo_cache = {}

models = {
    "Random Forest": joblib.load("app/models/random_forest.pkl"),
    "SVM": joblib.load("app/models/svm.pkl"),
    "Logistic Regression": joblib.load("app/models/logistic_regression.pkl"),
}

encoders = joblib.load("app/models/encoders.pkl")
label_encoder = joblib.load("app/models/label_encoder.pkl")

FEATURE_COLUMNS = [
    "duration",
    "protocol_type",
    "service",
    "flag",
    "src_bytes",
    "dst_bytes",
    "land",
    "wrong_fragment",
    "urgent",
    "hot",
    "num_failed_logins",
    "logged_in",
    "num_compromised",
    "root_shell",
    "su_attempted",
    "num_root",
    "num_file_creations",
    "num_shells",
    "num_access_files",
    "num_outbound_cmds",
    "is_host_login",
    "is_guest_login",
    "count",
    "srv_count",
    "serror_rate",
    "srv_serror_rate",
    "rerror_rate",
    "srv_rerror_rate",
    "same_srv_rate",
    "diff_srv_rate",
    "srv_diff_host_rate",
    "dst_host_count",
    "dst_host_srv_count",
    "dst_host_same_srv_rate",
    "dst_host_diff_srv_rate",
    "dst_host_same_src_port_rate",
    "dst_host_srv_diff_host_rate",
    "dst_host_serror_rate",
    "dst_host_srv_serror_rate",
    "dst_host_rerror_rate",
    "dst_host_srv_rerror_rate",
]


def is_public_ip(ip):
    try:
        ip_obj = ipaddress.ip_address(ip)
        return ip_obj.is_global
    except Exception:
        return False


def get_ip_geo(ip):
    if not is_public_ip(ip):
        return None

    if ip in geo_cache:
        return geo_cache[ip]

    try:
        url = (
            f"http://ip-api.com/json/{ip}"
            f"?fields=status,country,city,lat,lon,query,isp,org"
        )

        response = requests.get(url, timeout=2)
        data = response.json()

        if data.get("status") != "success":
            geo_cache[ip] = None
            return None

        geo = {
            "ip": data.get("query"),
            "country": data.get("country") or "Bilinmiyor",
            "city": data.get("city") or "Bilinmiyor",
            "lat": data.get("lat"),
            "lng": data.get("lon"),
            "isp": data.get("isp") or "Bilinmiyor",
            "org": data.get("org") or "Bilinmiyor",
        }

        geo_cache[ip] = geo
        return geo

    except Exception:
        geo_cache[ip] = None
        return None


def detect_service(port):
    services = {
        20: "ftp_data",
        21: "ftp",
        22: "ssh",
        23: "telnet",
        25: "smtp",
        53: "domain_u",
        80: "http",
        110: "pop_3",
        143: "imap4",
        443: "http_443",
    }

    return services.get(port, "private")


def detect_protocol(packet):
    if packet.haslayer(TCP):
        return "tcp"

    if packet.haslayer(UDP):
        return "udp"

    if packet.haslayer(ICMP):
        return "icmp"

    return "tcp"


def detect_flag(packet):
    if packet.haslayer(TCP):
        flags = str(packet[TCP].flags)

        if "S" in flags and "A" not in flags:
            return "S0"

        if "R" in flags:
            return "REJ"

        if "F" in flags or "A" in flags:
            return "SF"

    return "SF"


def safe_encode(column, value):
    encoder = encoders[column]
    value = str(value)

    if value not in encoder.classes_:
        value = encoder.classes_[0]

    return encoder.transform([value])[0]


def build_feature_row(packet):
    protocol = detect_protocol(packet)

    port = 0

    if packet.haslayer(TCP):
        port = packet[TCP].dport

    elif packet.haslayer(UDP):
        port = packet[UDP].dport

    service = detect_service(port)
    flag = detect_flag(packet)

    src_bytes = len(packet)
    dst_bytes = 0

    row = {col: 0 for col in FEATURE_COLUMNS}

    row["duration"] = 0
    row["protocol_type"] = protocol
    row["service"] = service
    row["flag"] = flag
    row["src_bytes"] = src_bytes
    row["dst_bytes"] = dst_bytes

    row["land"] = (
        1 if packet[IP].src == packet[IP].dst else 0
    )

    row["count"] = random.randint(1, 20)
    row["srv_count"] = random.randint(1, 20)
    row["same_srv_rate"] = 1.0
    row["diff_srv_rate"] = 0.0
    row["dst_host_count"] = random.randint(1, 255)
    row["dst_host_srv_count"] = random.randint(1, 255)

    df = pd.DataFrame([row], columns=FEATURE_COLUMNS)

    for col in ["protocol_type", "service", "flag"]:
        df[col] = safe_encode(col, df[col].iloc[0])

    return df, protocol, service, flag, src_bytes


def predict_with_models(features):
    model_predictions = {}

    attack_votes = 0

    for model_name, model in models.items():
        pred = model.predict(features)[0]

        label = label_encoder.inverse_transform([pred])[0]

        human_label = (
            "Saldırı"
            if label == "attack"
            else "Normal"
        )

        model_predictions[model_name] = {
            "prediction": human_label,
            "correct": None
        }

        if human_label == "Saldırı":
            attack_votes += 1

    final_prediction = (
        "Saldırı"
        if attack_votes >= 2
        else "Normal"
    )

    return (
        final_prediction,
        model_predictions,
        attack_votes
    )


def apply_heuristic_risk(
    protocol,
    service,
    src_bytes,
    attack_votes
):
    risk_score = min(
        98,
        25 + (attack_votes * 22) + random.randint(0, 10)
    )

    heuristic_reasons = []

    if protocol == "icmp":
        risk_score += 55

        heuristic_reasons.append(
            "ICMP trafiği keşif/ping davranışı gösterebilir."
        )

    if service == "telnet":
        risk_score += 25

        heuristic_reasons.append(
            "Telnet servisi eski ve riskli bir servis olarak değerlendirilir."
        )

    if src_bytes > 500:
        risk_score += 35

        heuristic_reasons.append(
            "Paket boyutu yüksek olduğu için anomali riski artmıştır."
        )

    if service == "http_443":
        risk_score += 25

        heuristic_reasons.append(
            "HTTPS trafiği canlı ağ davranışı içinde ayrıca risk skorlamasına dahil edilmiştir."
        )

    risk_score = min(98, risk_score)

    return risk_score, heuristic_reasons


def process_packet(packet):
    global packet_counter, analyzed_packet_id

    try:
        if not packet.haslayer(IP):
            return

        packet_counter += 1

        # Sampling
        if packet_counter % PACKET_SAMPLE_RATE != 0:
            return

        source_ip = packet[IP].src
        destination_ip = packet[IP].dst

        # Geo intelligence
        geo = get_ip_geo(source_ip)

        if geo is None:
            geo = get_ip_geo(destination_ip)

        (
            features,
            protocol,
            service,
            flag,
            src_bytes
        ) = build_feature_row(packet)

        (
            final_prediction,
            model_predictions,
            attack_votes
        ) = predict_with_models(features)

        (
            risk_score,
            heuristic_reasons
        ) = apply_heuristic_risk(
            protocol=protocol,
            service=service,
            src_bytes=src_bytes,
            attack_votes=attack_votes
        )

        if risk_score >= 45:
            final_prediction = "Saldırı"

        elif attack_votes < 2:
            final_prediction = "Normal"

            risk_score = min(
                risk_score,
                random.randint(5, 35)
            )
        analyzed_packet_id += 1
        packet_id = f"PKT-{analyzed_packet_id:06d}"
        packet_data = {
            "packet_id": packet_id,
            "timestamp": datetime.now().strftime("%H:%M:%S"),

            "source_ip": source_ip,
            "destination_ip": destination_ip,

            "geo": geo,

            "protocol": protocol,
            "service": service,
            "flag": flag,

            "src_bytes": int(src_bytes),
            "dst_bytes": 0,

            "real_label": "Bilinmiyor",

            "attack_name": "live_traffic",

            "final_prediction": final_prediction,

            "risk_score": risk_score,

            "action": (
                "Karantinaya Alındı"
                if final_prediction == "Saldırı"
                else "İzin Verildi"
            ),

            "models": model_predictions,

            "heuristic_reasons": heuristic_reasons,

            "sampling": (
                f"Her {PACKET_SAMPLE_RATE} paketten "
                f"1 tanesi analiz edildi"
            ),

            "source": "LIVE_SNIFFING"
        }

        captured_packets.insert(0, packet_data)

        # Sliding buffer
        if len(captured_packets) > 200:
            captured_packets.pop()

    except Exception as e:
        print("Packet processing error:", e)


def start_sniffing():
    try:
        sniff(
            iface="Wi-Fi",
            prn=process_packet,
            store=False
        )

    except Exception as e:
        print("Live sniffing başlatılamadı:", e)

        print(
            "Npcap kurulu değilse gerçek paket yakalama çalışmaz."
        )
    try:
        sniff(
            iface=None,
            prn=process_packet,
            store=False
        )

    except Exception as e:
        print("Live sniffing başlatılamadı:", e)

        print(
            "Npcap kurulu değilse gerçek paket yakalama çalışmaz."
        )
    try:
        sniff(
            prn=process_packet,
            store=False
        )

    except Exception as e:
        print("Live sniffing başlatılamadı:", e)

        print(
            "Npcap kurulu değilse gerçek paket yakalama çalışmaz."
        )