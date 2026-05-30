import pandas as pd
import joblib

from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score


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

TRAIN_PATH = "data/NSL_KDD/KDDTrain+.txt"
TEST_PATH = "data/NSL_KDD/KDDTest+.txt"


def load_data(path):
    df = pd.read_csv(path, header=None)

    if df.shape[1] == 43:
        df.columns = COLUMN_NAMES
        df = df.drop("difficulty", axis=1)
    elif df.shape[1] == 42:
        df.columns = COLUMN_NAMES[:-1]
    else:
        raise ValueError(f"Beklenmeyen kolon sayısı: {df.shape[1]}")

    return df


def prepare_data():
    print("NSL-KDD veri seti yükleniyor...")

    train_df = load_data(TRAIN_PATH)
    test_df = load_data(TEST_PATH)

    train_df["label"] = train_df["label"].apply(
        lambda x: "normal" if str(x).strip() == "normal" else "attack"
    )

    test_df["label"] = test_df["label"].apply(
        lambda x: "normal" if str(x).strip() == "normal" else "attack"
    )

    categorical_cols = ["protocol_type", "service", "flag"]
    encoders = {}

    for col in categorical_cols:
        encoder = LabelEncoder()

        train_df[col] = train_df[col].astype(str)
        test_df[col] = test_df[col].astype(str)

        all_values = pd.concat([train_df[col], test_df[col]], axis=0)
        encoder.fit(all_values)

        train_df[col] = encoder.transform(train_df[col])
        test_df[col] = encoder.transform(test_df[col])

        encoders[col] = encoder

    label_encoder = LabelEncoder()
    label_encoder.fit(["normal", "attack"])

    train_df["label"] = label_encoder.transform(train_df["label"])
    test_df["label"] = label_encoder.transform(test_df["label"])

    X_train = train_df.drop("label", axis=1)
    y_train = train_df["label"]

    X_test = test_df.drop("label", axis=1)
    y_test = test_df["label"]

    return X_train, X_test, y_train, y_test, encoders, label_encoder


def train():
    X_train, X_test, y_train, y_test, encoders, label_encoder = prepare_data()

    models = {
        "Random Forest": RandomForestClassifier(
            n_estimators=120,
            random_state=42,
            n_jobs=-1
        ),
        "Logistic Regression": LogisticRegression(
            max_iter=1000,
            n_jobs=-1
        ),
        "Linear SVM": LinearSVC(
            max_iter=5000
        )
    }

    results = []

    for name, model in models.items():
        print(f"\nModel eğitiliyor: {name}")

        model.fit(X_train, y_train)
        preds = model.predict(X_test)

        result = {
            "model": name,
            "accuracy": round(accuracy_score(y_test, preds), 4),
            "precision": round(precision_score(y_test, preds, zero_division=0), 4),
            "recall": round(recall_score(y_test, preds, zero_division=0), 4),
            "f1_score": round(f1_score(y_test, preds, zero_division=0), 4)
        }

        results.append(result)
        print(result)

        file_name = name.lower().replace(" ", "_").replace("linear_", "")
        joblib.dump(model, f"app/models/{file_name}.pkl")

    joblib.dump(encoders, "app/models/encoders.pkl")
    joblib.dump(label_encoder, "app/models/label_encoder.pkl")
    joblib.dump(results, "app/models/model_results.pkl")

    print("\nTüm modeller ayrı ayrı kaydedildi.")
    print("Random Forest, Logistic Regression ve SVM hazır.")


if __name__ == "__main__":
    train()