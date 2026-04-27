"""
Test script for the MediScribe prescription analysis pipeline.
Tests each component individually and then the full pipeline.
"""

import os
import sys
import json
import traceback
from pathlib import Path

# Ensure we load .env from the correct location
from dotenv import load_dotenv
load_dotenv(dotenv_path=Path(__file__).parent / ".env")

# ── Test helpers ──────────────────────────────────────────────────────────────

PASS = "  [PASS]"
FAIL = "  [FAIL]"
INFO = "  [INFO]"


def section(title):
    print(f"\n{'='*60}")
    print(f" {title}")
    print('='*60)


# ── Get image path ────────────────────────────────────────────────────────────

UPLOADS_DIR = Path(__file__).parent / "uploads"
image_files = list(UPLOADS_DIR.glob("*.jpg")) + list(UPLOADS_DIR.glob("*.png")) + \
              list(UPLOADS_DIR.glob("*.jpeg")) + list(UPLOADS_DIR.glob("*.webp"))
TEST_IMAGE = str(image_files[0]) if image_files else None


# ═══════════════════════════════════════════════════════════════════
# TEST 1: Environment Variables
# ═══════════════════════════════════════════════════════════════════
section("TEST 1: Environment Variables")

gemini_key = os.getenv("GEMINI_API_KEY")
elevenlabs_key = os.getenv("ELEVENLABS_API_KEY")

if gemini_key:
    print(f"{PASS} GEMINI_API_KEY is set (starts with: {gemini_key[:8]}...)")
else:
    print(f"{FAIL} GEMINI_API_KEY is NOT set")

if elevenlabs_key:
    print(f"{PASS} ELEVENLABS_API_KEY is set (starts with: {elevenlabs_key[:8]}...)")
else:
    print(f"{FAIL} ELEVENLABS_API_KEY is NOT set")

if TEST_IMAGE:
    print(f"{PASS} Found test image: {os.path.basename(TEST_IMAGE)}")
else:
    print(f"{FAIL} No images found in uploads/ directory")
    sys.exit(1)


# ═══════════════════════════════════════════════════════════════════
# TEST 2: Import NLP_proj
# ═══════════════════════════════════════════════════════════════════
section("TEST 2: Import NLP_proj module")

try:
    import NLP_proj
    print(f"{PASS} NLP_proj imported successfully")
except Exception as e:
    print(f"{FAIL} Failed to import NLP_proj: {e}")
    traceback.print_exc()
    sys.exit(1)


# ═══════════════════════════════════════════════════════════════════
# TEST 3: Check Gemini model name
# ═══════════════════════════════════════════════════════════════════
section("TEST 3: Gemini Configuration")

gemini_model = NLP_proj.Config.GEMINI_MODEL
print(f"{INFO} GEMINI_MODEL = '{gemini_model}'")

# Verify model name against the live API
try:
    import google.generativeai as genai
    genai.configure(api_key=gemini_key)
    available = [m.name for m in genai.list_models()]
    # API returns "models/gemini-flash-latest"; also accept bare name
    fq_name = f"models/{gemini_model}"
    if gemini_model in available or fq_name in available:
        print(f"{PASS} Model '{gemini_model}' confirmed available via API")
    else:
        print(f"{FAIL} Model '{gemini_model}' not found in available models")
        print(f"       Flash models available:")
        for m in available:
            if "flash" in m.lower():
                print(f"       - {m}")
except Exception as e:
    print(f"{INFO} Could not verify model against API: {e}")


# ═══════════════════════════════════════════════════════════════════
# TEST 4: VisionAgent Initialization
# ═══════════════════════════════════════════════════════════════════
section("TEST 4: VisionAgent Initialization")

try:
    vision = NLP_proj.VisionAgent(api_key=gemini_key)
    print(f"{PASS} VisionAgent initialized")
except Exception as e:
    print(f"{FAIL} VisionAgent init failed: {e}")
    traceback.print_exc()
    vision = None


# ═══════════════════════════════════════════════════════════════════
# TEST 5: VisionAgent - Extract text from image
# ═══════════════════════════════════════════════════════════════════
section("TEST 5: VisionAgent - Extract text from prescription image")

vision_out = None
if vision:
    try:
        print(f"{INFO} Processing image: {os.path.basename(TEST_IMAGE)}")
        vision_out = vision.extract_text_from_image(TEST_IMAGE)
        print(f"{PASS} Text extraction succeeded")
        print(f"{INFO} Raw text (first 200 chars):")
        print(f"       {str(vision_out.get('raw_text', ''))[:200]}")
        print(f"{INFO} Medications found: {len(vision_out.get('medications', []))}")
        for i, med in enumerate(vision_out.get('medications', []), 1):
            print(f"       {i}. {med.get('name')} | {med.get('dose')} | {med.get('schedule')} [{med.get('confidence')}]")
        print(f"{INFO} Patient info: {vision_out.get('patient_info', {})}")
    except Exception as e:
        print(f"{FAIL} Text extraction failed: {e}")
        traceback.print_exc()
else:
    print(f"{INFO} Skipped (VisionAgent not available)")


# ═══════════════════════════════════════════════════════════════════
# TEST 6: PharmacistAgent
# ═══════════════════════════════════════════════════════════════════
section("TEST 6: PharmacistAgent - Medication Normalization")

cleaned = None
try:
    pharmacist = NLP_proj.PharmacistAgent()
    print(f"{PASS} PharmacistAgent initialized")

    if vision_out and vision_out.get("medications"):
        cleaned = pharmacist.correct_medications(vision_out)
        print(f"{PASS} Medication correction succeeded")
        print(f"{INFO} Cleaned medications:")
        for i, med in enumerate(cleaned.get('medications_clean', []), 1):
            print(f"       {i}. {med['name']} | {med['dose']} | {med['schedule']}")
    else:
        # Use a synthetic test
        test_input = {
            "raw_text": "Amoxil 500mg 1 tab BD",
            "medications": [
                {"name": "Amoxil", "dose": "500mg", "schedule": "1 tab BD", "confidence": "High"}
            ]
        }
        cleaned = pharmacist.correct_medications(test_input)
        print(f"{PASS} Medication correction (synthetic) succeeded")
        print(f"{INFO} Cleaned: {cleaned.get('medications_clean')}")
except Exception as e:
    print(f"{FAIL} PharmacistAgent failed: {e}")
    traceback.print_exc()


# ═══════════════════════════════════════════════════════════════════
# TEST 7: LinguistAgent
# ═══════════════════════════════════════════════════════════════════
section("TEST 7: LinguistAgent - Urdu Text Generation")

urdu_text = None
try:
    linguist = NLP_proj.LinguistAgent(api_key=gemini_key)
    print(f"{PASS} LinguistAgent initialized")

    test_meds = cleaned.get('medications_clean', []) if cleaned else [
        {"name": "Amoxicillin", "dose": "500mg", "schedule": "twice daily", "confidence": "High"}
    ]

    urdu_text = linguist.generate_urdu_text(test_meds, patient_name="Test Patient")
    print(f"{PASS} Urdu text generated ({len(urdu_text)} characters)")
    print(f"{INFO} Urdu text preview:")
    print(f"       {urdu_text[:300]}")
except Exception as e:
    print(f"{FAIL} LinguistAgent failed: {e}")
    traceback.print_exc()


# ═══════════════════════════════════════════════════════════════════
# TEST 8: TTSAgent
# ═══════════════════════════════════════════════════════════════════
section("TEST 8: TTSAgent - Audio Synthesis (ElevenLabs)")

audio_path = None
if urdu_text:
    try:
        tts = NLP_proj.TTSAgent(api_key=elevenlabs_key)
        print(f"{PASS} TTSAgent initialized")

        output_mp3 = str(Path(__file__).parent / "audio_outputs" / "test_pipeline_output.mp3")
        os.makedirs(os.path.dirname(output_mp3), exist_ok=True)

        audio_path = tts.synthesize_urdu(urdu_text[:200], output_path=output_mp3)
        if os.path.exists(output_mp3) and os.path.getsize(output_mp3) > 0:
            print(f"{PASS} Audio file generated: {output_mp3} ({os.path.getsize(output_mp3)} bytes)")
        else:
            print(f"{FAIL} Audio file was not created or is empty")
    except Exception as e:
        print(f"{FAIL} TTSAgent failed: {e}")
        traceback.print_exc()
else:
    print(f"{INFO} Skipped (no Urdu text available)")


# ═══════════════════════════════════════════════════════════════════
# TEST 9: Full ManagerAgent pipeline
# ═══════════════════════════════════════════════════════════════════
section("TEST 9: Full ManagerAgent Pipeline")

try:
    print(f"{INFO} Initializing ManagerAgent...")
    manager = NLP_proj.ManagerAgent(
        gemini_api_key=gemini_key,
        elevenlabs_api_key=elevenlabs_key
    )
    print(f"{PASS} ManagerAgent initialized")

    output_mp3 = str(Path(__file__).parent / "audio_outputs" / "test_full_pipeline.mp3")
    print(f"{INFO} Running full pipeline on: {os.path.basename(TEST_IMAGE)}")

    result = manager.process_prescription(
        image_path=TEST_IMAGE,
        patient_name="Test Patient",
        synthesize_audio=True,
        audio_output_path=output_mp3
    )

    print(f"\n{PASS} Full pipeline completed!")
    print(f"{INFO} raw_text: {str(result.get('raw_text', ''))[:150]}...")
    print(f"{INFO} medications_clean count: {len(result.get('medications_clean', []))}")
    print(f"{INFO} urdu_text length: {len(result.get('urdu_text', ''))}")
    print(f"{INFO} audio_path: {result.get('audio_path')}")
    print(f"{INFO} patient_info: {result.get('patient_info')}")

except Exception as e:
    print(f"\n{FAIL} Full pipeline failed: {e}")
    traceback.print_exc()


# ═══════════════════════════════════════════════════════════════════
# SUMMARY
# ═══════════════════════════════════════════════════════════════════
section("TEST SUMMARY")
print("Run complete. Review [FAIL] lines above for issues.\n")
