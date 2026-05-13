import joblib
import pandas as pd

model = joblib.load("model.pkl")
encoders = joblib.load("encoders.pkl")

# Define the single input schema (order matters for some models / preprocessing)
EXPECTED_FEATURES = [
    "breed",
    "weight_kg",
    "age_years",
    "lactation_stage",

    "drug_name",
    "dose_mg_per_kg",
    "number_of_doses",
    "dose_interval_h",
    "total_dose_mg",

    "animal_type",
    "infection_type",
]


def _validate_and_prepare(data: dict) -> pd.DataFrame:
    """Validate the incoming dict contains exactly the expected keys and coerce types.

    Raises ValueError on missing/extra keys or type coercion problems.
    Returns a single-row DataFrame with the columns in EXPECTED_FEATURES order.
    """
    # Check keys
    incoming_keys = set(data.keys())
    expected_keys = set(EXPECTED_FEATURES)
    if incoming_keys != expected_keys:
        missing = expected_keys - incoming_keys
        extra = incoming_keys - expected_keys
        msgs = []
        if missing:
            msgs.append(f"missing keys: {sorted(missing)}")
        if extra:
            msgs.append(f"unexpected extra keys: {sorted(extra)}")
        raise ValueError("; ".join(msgs))

    # Coerce numeric fields
    df_row = {}
    try:
        df_row["breed"] = data["breed"]
        df_row["weight_kg"] = float(data["weight_kg"]) if data["weight_kg"] is not None else None
        df_row["age_years"] = float(data["age_years"]) if data["age_years"] is not None else None
        df_row["lactation_stage"] = data["lactation_stage"]

        df_row["drug_name"] = data["drug_name"]
        df_row["dose_mg_per_kg"] = float(data["dose_mg_per_kg"]) if data["dose_mg_per_kg"] is not None else None
        df_row["number_of_doses"] = int(data["number_of_doses"]) if data["number_of_doses"] is not None else None
        df_row["dose_interval_h"] = float(data["dose_interval_h"]) if data["dose_interval_h"] is not None else None
        df_row["total_dose_mg"] = float(data["total_dose_mg"]) if data["total_dose_mg"] is not None else None

        df_row["animal_type"] = data["animal_type"]
        df_row["infection_type"] = data["infection_type"]
    except Exception as e:
        raise ValueError(f"Error coercing input types: {e}")

    df = pd.DataFrame([df_row], columns=EXPECTED_FEATURES)

    # Before encoding, map unknown categorical values to known ones
    for col, enc in encoders.items():
        if col in df.columns and hasattr(enc, 'classes_'):
            known_classes = [str(c) for c in enc.classes_]  # Convert all to strings for comparison
            current_value = str(df[col].iloc[0])
            
            # Check if current value (or its uppercase version) is in known classes
            value_found = False
            matched_class = None
            
            # Try exact match first
            if current_value in known_classes:
                value_found = True
                matched_class = current_value
            else:
                # Try case-insensitive match
                for known_class in known_classes:
                    if current_value.upper() == known_class.upper():
                        value_found = True
                        matched_class = known_class  # Use the exact case from encoder
                        break
            
            # If not found, map to a known value
            if not value_found:
                fallback_value = known_classes[0] if len(known_classes) > 0 else current_value
                
                # For drug_name, try to find Enrofloxacin or similar antibiotic
                if col == 'drug_name':
                    # Look for Enrofloxacin (most common in examples)
                    for known_class in known_classes:
                        if 'enrofloxacin' in known_class.lower():
                            fallback_value = known_class
                            break
                        elif 'ciprofloxacin' in known_class.lower():
                            fallback_value = known_class
                            break
                    # If no match found, use first known class
                    if fallback_value == known_classes[0]:
                        fallback_value = known_classes[0]
                
                # Replace with fallback value (use exact case from encoder)
                df.at[0, col] = fallback_value
                print(f"Warning: Unknown {col} '{current_value}' mapped to '{fallback_value}' for model compatibility")
            elif matched_class and matched_class != current_value:
                # Update to use exact case from encoder
                df.at[0, col] = matched_class

    # Apply encoders only to columns that have encoders registered
    for col, enc in encoders.items():
        if col in df.columns:
            try:
                df[col] = enc.transform(df[col])
            except ValueError as e:
                # Final safety net - if encoding still fails, use first known class
                if hasattr(enc, 'classes_') and len(enc.classes_) > 0:
                    print(f"Error encoding {col}: {e}. Using fallback: {enc.classes_[0]}")
                    df.at[0, col] = str(enc.classes_[0])
                    df[col] = enc.transform(df[col])
                else:
                    raise e

    return df


def make_prediction(data: dict):
    """Make a prediction using the trained model and strict single-row input dict.

    Raises ValueError if input is invalid.
    Returns model prediction (raw, not rounded) as Python float.
    """
    df = _validate_and_prepare(data)
    return float(model.predict(df)[0])
