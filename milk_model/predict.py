from predict_utils import make_prediction


def predict(data_dict: dict):
    """Convenience wrapper — expects the strict schema described in README.

    The function will raise ValueError on missing/extra keys or type errors.
    """
    return make_prediction(data_dict)


if __name__ == "__main__":
    # Example using the schema required by this project
    sample = {
        "breed": "Holstein",
        "weight_kg": 500.0,
        "age_years": 4.5,
        "lactation_stage": "mid",

        "drug_name": "Enrofloxacin",
        "dose_mg_per_kg": 5.0,
        "number_of_doses": 3,
        "dose_interval_h": 12.0,
        "total_dose_mg": 7500.0,

        "animal_type": "cow",
        "infection_type": "mastitis"
    }

    try:
        pred = predict(sample)
        print("Prediction:", pred)
    except Exception as e:
        print("Error when predicting:", e)
