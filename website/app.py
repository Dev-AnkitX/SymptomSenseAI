from flask import Flask, render_template, request, jsonify
import joblib
import pandas as pd

app = Flask(__name__)

model = joblib.load("../models/disease_model.pkl")
symptoms = joblib.load("../models/symptoms.pkl")


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/prediction")
def prediction_page():
    return render_template("prediction.html")


@app.route("/predict", methods=["POST"])
def predict():
    selected_symptoms = request.form.getlist("symptoms")

    conflicting_pairs = [
        ("weight_gain", "weight_loss"),
        ("increased_appetite", "loss_of_appetite"),
        ("constipation", "diarrhoea")
    ]

    for symptom1, symptom2 in conflicting_pairs:
        if symptom1 in selected_symptoms and symptom2 in selected_symptoms:
            return jsonify({
                "status": "warning",
                "title": "Conflicting Symptoms Detected",
                "message": f"'{symptom1.replace('_', ' ').title()}' and '{symptom2.replace('_', ' ').title()}' are conflicting symptoms. Please review your selection. If you are unsure, consult a qualified healthcare professional."
            })

    if len(selected_symptoms) < 4:
        return jsonify({
            "status": "warning",
            "title": "More Symptoms Needed",
            "message": "Please select at least 4 symptoms for a more meaningful prediction. If your symptoms are unclear, unusual, severe, or continuing, consult a qualified healthcare professional."
        })

    input_data = [1 if symptom in selected_symptoms else 0 for symptom in symptoms]
    input_df = pd.DataFrame([input_data], columns=symptoms)

    probabilities = model.predict_proba(input_df)[0]
    disease_names = model.classes_

    top_results_raw = sorted(
        zip(disease_names, probabilities),
        key=lambda x: x[1],
        reverse=True
    )[:3]

    highest_confidence = top_results_raw[0][1]

    risk_labels = [
        "Most Likely Disease",
        "Moderately Likely Disease",
        "Less Likely Disease"
    ]

    top_results = [
        {
            "rank": risk_labels[i],
            "disease": disease,
            "probability": round(float(probability) * 100, 2)
        }
        for i, (disease, probability) in enumerate(top_results_raw)
    ]

    warning_message = None

    if highest_confidence < 0.40:
        warning_message = (
            "The selected symptoms do not strongly match known disease patterns in this system. "
            "Please add more symptoms if possible. If symptoms are severe, unfamiliar, or continuing, consult a qualified healthcare professional."
        )

    return jsonify({
        "status": "success",
        "title": "Prediction Result",
        "top_results": top_results,
        "selected_symptoms": selected_symptoms,
        "warning_message": warning_message,
        "disclaimer": "This prediction is based on symptom patterns learned by a machine learning model. It is not a confirmed medical diagnosis. Please consult a qualified healthcare professional for proper diagnosis and treatment."
    })


if __name__ == "__main__":
    app.run(debug=True)