import unittest

from predict import predict


class SmokePredictionTest(unittest.TestCase):
    def test_smoke_prediction(self):
        sample = {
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

        # Ensure predict runs without raising and returns a numeric value
        result = predict(sample)
        self.assertIsNotNone(result)
        self.assertTrue(isinstance(result, (int, float)))


if __name__ == "__main__":
    unittest.main()
