import pandas as pd
import joblib
import random
from datetime import datetime
GEO_LOCATIONS = [
    {
        "country": "Rusya",
        "city": "Moskova",
        "coords": [55.7558, 37.6173],
        "ip_prefix": "185.22",
    },
    {
        "country": "Çin",
        "city": "Pekin",
        "coords": [39.9042, 116.4074],
        "ip_prefix": "101.6",
    },
    {
        "country": "ABD",
        "city": "Washington",
        "coords": [38.9072, -77.0369],
        "ip_prefix": "34.201",
    },
    {
        "country": "Almanya",
        "city": "Berlin",
        "coords": [52.52, 13.405],
        "ip_prefix": "91.198",
    },
    {
        "country": "İran",
        "city": "Tahran",
        "coords": [35.6892, 51.389],
        "ip_prefix": "5.160",
    },
    {
        "country": "Hindistan",
        "city": "Yeni Delhi",
        "coords": [28.6139, 77.209],
        "ip_prefix": "103.21",
    },
    {
        "country": "Brezilya",
        "city": "São Paulo",
        "coords": [-23.5505, -46.6333],
        "ip_prefix": "177.54",
    },
    {
        "country": "Türkiye",
        "city": "İstanbul",
        "coords": [41.0082, 28.9784],
        "ip_prefix": "88.255",
    },
]


def generate_geo_source():
    geo = random.choice(GEO_LOCATIONS)

    source_ip = (
        f"{geo['ip_prefix']}."
        f"{random.randint(1, 254)}."
        f"{random.randint(1, 254)}"
    )

    return {
        "source_ip": source_ip,
        "geo": {
            "country": geo["country"],
            "city": geo["city"],
            "lat": geo["coords"][0],
            "lng": geo["coords"][1],
        },
    }

COLUMN_NAMES = [
    "duration","protocol_type","service","flag","src_bytes","dst_bytes","land",
    "wrong_fragment","urgent","hot","num_failed_logins","logged_in",
    "num_compromised","root_shell","su_attempted","num_root","num_file_creations",
    "num_shells","num_access_files","num_outbound_cmds","is_host_login",
    "is_guest_login","count","srv_count","serror_rate","srv_serror_rate",
    "rerror_rate","srv_rerror_rate","same_srv_rate","diff_srv_rate",
    "srv_diff_host_rate","dst_host_count","dst_host_srv_count",
    "dst_host_same_srv_rate","dst_host_diff_srv_rate",
    "dst_host_same_src_port_rate","dst_host_srv_diff_host_rate",
    "dst_host_serror_rate","dst_host_srv_serror_rate",
    "dst_host_rerror_rate","dst_host_srv_rerror_rate",
    "label","difficulty"
]

TEST_PATH = "data/NSL_KDD/KDDTest+.txt"

models = {
    "Random Forest": joblib.load("app/models/random_forest.pkl"),
    "SVM": joblib.load("app/models/svm.pkl"),
    "Logistic Regression": joblib.load("app/models/logistic_regression.pkl"),
}

encoders = joblib.load("app/models/encoders.pkl")
label_encoder = joblib.load("app/models/label_encoder.pkl")

test_df = pd.read_csv(TEST_PATH, header=None)

if test_df.shape[1] == 43:
    test_df.columns = COLUMN_NAMES
    test_df = test_df.drop("difficulty", axis=1)
else:
    test_df.columns = COLUMN_NAMES[:-1]


def predict_random_packet():
    row = test_df.sample(1).iloc[0].copy()

    real_label = "Normal" if str(row["label"]).strip() == "normal" else "Saldırı"
    attack_name = str(row["label"]).strip()

    features = row.drop("label").to_frame().T

    for col in ["protocol_type", "service", "flag"]:
        features[col] = features[col].astype(str)
        features[col] = encoders[col].transform(features[col])

    model_predictions = {}

    attack_votes = 0

    for model_name, model in models.items():
        pred = model.predict(features)[0]
        label = label_encoder.inverse_transform([pred])[0]

        human_label = "Saldırı" if label == "attack" else "Normal"

        is_correct = human_label == real_label

        model_predictions[model_name] = {
            "prediction": human_label,
            "correct": is_correct
        }

        if human_label == "Saldırı":
            attack_votes += 1

    final_prediction = "Saldırı" if attack_votes >= 2 else "Normal"

    risk_score = random.randint(65, 98) if final_prediction == "Saldırı" else random.randint(5, 30)
    geo_source = generate_geo_source()
    return {
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "source_ip": geo_source["source_ip"],
        "geo": geo_source["geo"],
        "destination_ip": f"10.0.0.{random.randint(2,254)}",
        "protocol": row["protocol_type"],
        "service": row["service"],
        "flag": row["flag"],
        "src_bytes": int(row["src_bytes"]),
        "dst_bytes": int(row["dst_bytes"]),
        "real_label": real_label,
        "attack_name": attack_name,
        "final_prediction": final_prediction,
        "risk_score": risk_score,
        "action": "Karantinaya Alındı" if final_prediction == "Saldırı" else "İzin Verildi",
        "models": model_predictions
    }