"""
Test whether the Gemini call hangs when run inside a threading.Thread
that was spawned from within an eventlet greenlet context — i.e. exactly
what happens in the Flask-SocketIO backend.
"""
import os, sys, time, threading
from dotenv import load_dotenv
load_dotenv()

IMAGE_PATH = os.path.join(os.path.dirname(__file__), "uploads",
                          "76a939c9-bbaf-4993-92bb-61fe846e209e_1-1-1532370847.jpg")

result_box = {}   # shared between thread and main

def call_gemini():
    print("  [thread] started")
    try:
        import google.generativeai as genai
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        model = genai.GenerativeModel("gemini-flash-latest")
        from PIL import Image
        img   = Image.open(IMAGE_PATH)
        t0    = time.time()
        resp  = model.generate_content(["What medications are listed?", img])
        result_box["ok"]  = resp.text[:200]
        result_box["sec"] = round(time.time() - t0, 1)
        print(f"  [thread] done in {result_box['sec']}s")
    except Exception as e:
        result_box["err"] = f"{type(e).__name__}: {e}"
        print(f"  [thread] error: {result_box['err']}")

# ── Test 1: plain threading.Thread (no eventlet) ─────────────────────────────
print("=== Test 1: plain threading.Thread ===")
t = threading.Thread(target=call_gemini, daemon=True)
t.start()
t.join(timeout=60)
if t.is_alive():
    print("  TIMEOUT — thread still running after 60s!")
else:
    print(f"  result: {result_box}")

result_box.clear()

# ── Test 2: thread spawned from inside an eventlet greenlet ──────────────────
print("\n=== Test 2: thread spawned from eventlet greenlet ===")
try:
    import eventlet
    def greenlet_spawner():
        print("  [greenlet] spawning thread...")
        t2 = threading.Thread(target=call_gemini, daemon=True)
        t2.start()
        t2.join(timeout=60)
        if t2.is_alive():
            result_box["timeout"] = True
            print("  [greenlet] TIMEOUT — thread still running after 60s!")
        else:
            print(f"  [greenlet] thread done: {result_box}")

    g = eventlet.spawn(greenlet_spawner)
    g.wait()
except ImportError:
    print("  eventlet not installed, skipping")

# ── Test 3: thread spawned after eventlet.monkey_patch() ─────────────────────
print("\n=== Test 3: thread after eventlet.monkey_patch() ===")
print("  NOTE: monkey_patch irreversible — run this last")
result_box.clear()
try:
    import eventlet as _ev
    _ev.monkey_patch()
    print("  monkey_patch applied")
    t3 = threading.Thread(target=call_gemini, daemon=True)
    t3.start()
    t3.join(timeout=60)
    if t3.is_alive():
        print("  TIMEOUT after monkey_patch — THIS is the bug")
    else:
        print(f"  result: {result_box}")
except Exception as e:
    print(f"  {e}")
