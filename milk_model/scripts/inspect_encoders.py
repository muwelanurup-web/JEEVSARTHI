import joblib

enc = joblib.load('encoders.pkl')
print('encoder keys =', list(enc.keys()))
for k, v in enc.items():
    c = getattr(v, 'classes_', None)
    print(f"{k}: classes={c}")
