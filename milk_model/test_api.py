import requests

data = {
    "breed": "HolsteinFriesian",
    "weight_kg": 500.0,
    "age_years": 4.5,
    "lactation_stage": "mid",
    "drug_name": "Enrofloxacin",
    "dose_mg_per_kg": 5.0,
    "number_of_doses": 3,
    "dose_interval_h": 12.0,
    "total_dose_mg": 7500.0,
    "animal_type": "Cow",
    "infection_type": "Mastitis"
}

try:
    response = requests.post("http://127.0.0.1:8000/predict", json=data)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
