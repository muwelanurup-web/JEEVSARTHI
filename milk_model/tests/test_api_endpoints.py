import unittest

from fastapi.testclient import TestClient

from main import app


class ApiEndpointsTest(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_root_health(self):
        r = self.client.get("/")
        self.assertEqual(r.status_code, 200)
        j = r.json()
        self.assertEqual(j.get("status"), "ok")

    def test_predict_endpoint(self):
        payload = {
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
            "infection_type": "Mastitis",
        }

        r = self.client.post("/predict", json=payload)
        self.assertEqual(r.status_code, 200)
        j = r.json()
        self.assertIn("prediction", j)
        self.assertIsInstance(j["prediction"], float)


if __name__ == "__main__":
    unittest.main()
