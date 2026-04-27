"""Quick diagnostic: test Gemini API directly with the uploaded prescription."""
import os, sys, time, json
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
IMAGE_PATH     = os.path.join(os.path.dirname(__file__), "uploads",
                              "76a939c9-bbaf-4993-92bb-61fe846e209e_1-1-1532370847.jpg")

print(f"API key present : {bool(GEMINI_API_KEY)}")
print(f"API key prefix  : {GEMINI_API_KEY[:12]}..." if GEMINI_API_KEY else "NO KEY")
print(f"Image exists    : {os.path.exists(IMAGE_PATH)}")
print()

# ── 1. import google.generativeai ──────────────────────────────────────────────
print("Importing google.generativeai...")
try:
    import google.generativeai as genai
    print(f"  OK — version: {getattr(genai, '__version__', 'unknown')}")
except Exception as e:
    print(f"  FAIL: {e}")
    sys.exit(1)

# ── 2. configure ──────────────────────────────────────────────────────────────
print("Configuring API key...")
genai.configure(api_key=GEMINI_API_KEY)
print("  OK")

# ── 3. list available models to verify key + check for flash ──────────────────
print("\nFetching available models (timeout 15s)...")
try:
    models = [m.name for m in genai.list_models()]
    flash_models = [m for m in models if "flash" in m.lower()]
    print(f"  Total models  : {len(models)}")
    print(f"  Flash models  : {flash_models}")
except Exception as e:
    print(f"  FAIL listing models: {e}")

# ── 4. try creating the model with the configured name ────────────────────────
MODEL_NAME = "gemini-flash-latest"
print(f"\nCreating GenerativeModel('{MODEL_NAME}')...")
try:
    model = genai.GenerativeModel(MODEL_NAME)
    print("  OK (model object created)")
except Exception as e:
    print(f"  FAIL: {e}")
    sys.exit(1)

# ── 5. call generate_content with image ───────────────────────────────────────
from PIL import Image
print(f"\nOpening image: {os.path.basename(IMAGE_PATH)}")
img = Image.open(IMAGE_PATH)
print(f"  Size: {img.size}, mode: {img.mode}")

PROMPT = "List the medications visible in this prescription image. Return JSON with key 'medications' as a list of strings."

print(f"\nCalling generate_content (model={MODEL_NAME})...")
print("  (waiting — will print elapsed every 10s)")
start = time.time()

try:
    response = model.generate_content([PROMPT, img])
    elapsed  = time.time() - start
    print(f"  Response received in {elapsed:.1f}s")
    print(f"  Response text:\n{response.text[:500]}")
except Exception as e:
    elapsed = time.time() - start
    print(f"  FAIL after {elapsed:.1f}s: {type(e).__name__}: {e}")

# ── 6. retry with a known-good model name if first failed ─────────────────────
fallback = "gemini-1.5-flash"
if MODEL_NAME != fallback:
    print(f"\nRetrying with fallback model '{fallback}'...")
    try:
        model2   = genai.GenerativeModel(fallback)
        start    = time.time()
        response2 = model2.generate_content([PROMPT, img])
        elapsed   = time.time() - start
        print(f"  Response received in {elapsed:.1f}s")
        print(f"  Response text:\n{response2.text[:500]}")
    except Exception as e:
        elapsed = time.time() - start
        print(f"  FAIL after {elapsed:.1f}s: {type(e).__name__}: {e}")
