"""AMAN QADAM — оқу суреттерін ЖИ-мен жасау (Qwen-Image, ComfyUI, NVIDIA DGX Spark).

Скрипт суреттердің промптын сақтайды және оларды қайта жасауға мүмкіндік береді:

    python tools/gen/gen_images.py t2i            # барлық негізгі суретті жасау
    python tools/gen/gen_images.py t2i site work  # тек аталғандарын
    python tools/gen/gen_images.py var 3 site depot   # әр суреттің 3 нұсқасы (сапалы режим), таңдау үшін
    python tools/gen/gen_images.py edit           # көріністің қысқы және түнгі нұсқалары
    python tools/gen/gen_images.py fetch          # дайын суреттерді Spark-тан алу
    python tools/gen/gen_images.py pack           # PNG -> сайтқа арналған JPG (img/)

Суреттер шартты: нақты нысандарды, адамдарды және логотиптерді бейнелемейді.
Spark-тағы файлдар тек `aman_qadam` ішкі бумаларына жазылады.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = Path(__file__).resolve().parent / "raw"
SSH = r"C:\Windows\System32\OpenSSH\ssh.exe"
SCP = r"C:\Windows\System32\OpenSSH\scp.exe"
HOST = "alabala@10.0.0.7"
COMFY = "alabala/ComfyUI/ComfyUI"
M = "hse_reel/"   # модельдер Spark-та осы ішкі бумада тұр (бұрын жүктелген, жаңасы жүктелмейді)

STYLE = (" Photorealistic documentary photograph, natural light, sharp focus, realistic proportions, "
         "plain work uniforms without any logos or lettering, no text, no captions, no watermark, no logos.")
NEG = "低分辨率，低画质，肢体畸形，手指畸形，画面过饱和，蜡像感，人脸无细节，过度光滑，画面具有AI感。构图混乱。文字模糊，扭曲"

WIDE = (1664, 928)    # 16:9 — науқан карточкалары мен басты бет
SCENE = (1584, 1056)  # 3:2 — миссия көріністері
EDIT_SIZE = (1248, 832)   # 3:2 — өзгертілген нұсқалар (Qwen-Image-Edit өлшемі)

# name: (prompt, size, seed, шығатын файл, шығыс ені)
# Композиция ережесі: бір суретте — бір қарапайым көрініс (репортаж фотосындай). Күрделі құрама панорамалар,
# нақты ғимараттар мен ескерткіштер, ұсақ адамдар тобы қолданылмайды — генеративті модель оларды бұрмалайды.
T2I = {
    "hero": ("A single steel lattice telecommunication tower with antenna panels stands in the flat open steppe of Kazakhstan at "
             "sunrise. The tower is in the right third of the frame, the left two thirds are wide open sky with soft clouds. Dry "
             "golden grass to the flat horizon, a straight dirt road. No people, no buildings.", WIDE, 1201, "img/hero.jpg", 1600),
    "caspian": ("The flat rocky white limestone shore of the Caspian Sea near Aktau, Kazakhstan: arid coast without trees, turquoise "
                "water, clear sky. On the shore in the foreground stands one large wooden cable drum with orange fiber optic cable. "
                "No people.", WIDE, 1401, "img/world/caspian.jpg", 800),
    "dcv": ("A new modern data center in the flat steppe of northern Kazakhstan: one long low windowless hall clad in grey metal "
            "panels with a row of cooling units along its wall, a metal fence in front, one tower crane beside the building. "
            "Evening sky, dry grass. No people.", WIDE, 1302, "img/world/dcv.jpg", 800),
    "ftth": ("A telecom technician in a plain blue work uniform, white helmet and clear safety glasses works at an open grey street "
             "fiber optic distribution cabinet with yellow fiber patch cords, seen from the side, waist up. Five-storey apartment "
             "buildings and trees of a Kazakhstan city courtyard in the blurred background. Daylight.", WIDE, 1303, "img/world/ftth.jpg", 800),
    "auyl": ("A small village in the flat steppe of Kazakhstan: single-storey houses with blue and green metal roofs and wooden "
             "fences along a dirt street, one steel lattice telecom tower rising behind the houses, big summer sky with clouds. "
             "No people, no vehicles.", WIDE, 1404, "img/world/auyl.jpg", 800),
    "g5": ("Low-angle view of a steel lattice cell tower with antenna panels against a blue sky with clouds in the flat steppe. At "
           "the base of the tower one technician in a blue work uniform, white helmet and full body safety harness stands with his "
           "back to the camera and looks up at the tower. Nobody else.", WIDE, 1305, "img/world/g5.jpg", 800),
    "ai": ("Inside a modern data center server room: a long aisle of black server racks with blue indicator lights, a technician in a "
           "blue work uniform inspects a rack holding a tablet, raised floor, cool blue lighting, fire suppression nozzles on the "
           "ceiling.", WIDE, 1206, "img/world/ai.jpg", 800),
    "kense": ("A bright modern office in Kazakhstan. One Kazakh woman with a headset sits at a desk with a monitor, seen from the "
              "side. Behind her tidy empty desks and chairs, large windows with daylight, a wide clear aisle, one red fire "
              "extinguisher standing by the white wall. Bare walls: no signs, no posters, no letters anywhere.", WIDE, 1317, "img/world/kense.jpg", 800),
    "depot": ("Early morning in the yard of a service depot in front of a garage with closed roller doors. A plain white service van "
              "with open rear doors, plain equipment cases inside. Next to the van stands one Kazakh technician in a plain blue work "
              "uniform, a plain orange high-visibility vest and a white hard hat on his head, holding a clipboard with both hands. "
              "Soft sunrise light. Nobody else.", SCENE, 1401, "img/m/caspian/depot.jpg", 1280),
    "arrive": ("A plain white unbranded service van seen from behind, rear three-quarter view, parked on a dirt road along the flat "
               "rocky coast of the Caspian Sea near Aktau. The rear doors are smooth and plain, without any badge or emblem. Dry "
               "steppe on the left, turquoise sea on the right, a few clouds, wide angle view, nobody outside the van.", SCENE, 1312, "img/m/caspian/arrive.jpg", 1280),
    "site": ("Wide-angle photograph of a telecom maintenance work site on the flat rocky coast of the Caspian Sea, summer day. "
             "In the center foreground: an open round cable manhole in the ground, its heavy metal cover lying beside it, no barriers "
             "around it. On the left: a large wooden cable drum with orange fiber optic cable standing directly on the bare sloping ground, with nothing under it. Left of "
             "center in the middle distance: one technician in a blue work uniform, white helmet, orange high-visibility vest and "
             "gloves kneeling at an open toolbox. In the right foreground: a small yellow portable power generator with a red fuel "
             "canister standing right next to it. On the right in the background: a parked white flatbed service truck with a "
             "simple hydraulic crane arm behind its cab, yellow wheel chocks under its wheels, plain grille without any emblem. In the upper left background: wooden utility poles with overhead power lines. A dirt path leads from the truck "
             "to the manhole. Turquoise sea on the horizon.", SCENE, 1503, "img/m/caspian/site.jpg", 1280),
    "work": ("One technician in a plain blue work uniform, white helmet and clear safety glasses sits at a small folding table and "
             "works with a fiber optic fusion splicer; a small closed plastic container stands on the table. Behind him an open cable "
             "manhole fenced with orange safety barriers, the sea on the horizon, a plain white service van at the side. Daylight.",
             SCENE, 1404, "img/m/caspian/work.jpg", 1280),
    "home": ("Sunset over a straight asphalt road along the flat arid coast of the Caspian Sea. One plain white van, seen from "
             "behind, drives away along the road. Calm sea on the left, low sun, warm light, long shadows. No people, no "
             "buildings.", SCENE, 1505, "img/m/caspian/home.jpg", 1280),
}


EDIT = {
    "site-winter": ("site", "Change the season to winter: the ground is covered with snow and patches of ice, the dirt path is icy, "
                    "overcast cold sky. Keep every object, the person, the camera angle and the composition exactly the same.",
                    1401, "img/m/caspian/site-winter.jpg"),
    "site-night": ("site", "Change the time to night: dark sky with stars, the scene is lit only by the headlights of the truck and one "
                   "small work lamp, the manhole lies in shadow. Keep every object, the person, the camera angle and the composition "
                   "exactly the same.", 1402, "img/m/caspian/site-night.jpg"),
}


def wf_t2i(prompt, seed, size, prefix, hq=False):
    """hq=False — Lightning LoRA, 4 қадам (жылдам); hq=True — LoRA-сыз, 30 қадам, cfg 4 (ұсақ бөлшектер анығырақ)."""
    w, h = size
    g = {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": M + "qwen_image_2512_fp8_e4m3fn.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": M + "qwen_2.5_vl_7b_fp8_scaled.safetensors", "type": "qwen_image", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": M + "qwen_image_vae.safetensors"}},
        "4": {"class_type": "LoraLoaderModelOnly", "inputs": {"model": ["1", 0], "lora_name": M + "Qwen-Image-2512-Lightning-4steps-V1.0-fp32.safetensors", "strength_model": 1.0}},
        "5": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["4", 0], "shift": 3.1}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt + STYLE, "clip": ["2", 0]}},
        "7": {"class_type": "CLIPTextEncode", "inputs": {"text": NEG, "clip": ["2", 0]}},
        "8": {"class_type": "EmptySD3LatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "9": {"class_type": "KSampler", "inputs": {"model": ["5", 0], "seed": seed, "steps": 4, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple",
                                                    "positive": ["6", 0], "negative": ["7", 0], "latent_image": ["8", 0], "denoise": 1.0}},
        "10": {"class_type": "VAEDecode", "inputs": {"samples": ["9", 0], "vae": ["3", 0]}},
        "11": {"class_type": "SaveImage", "inputs": {"images": ["10", 0], "filename_prefix": prefix}},
    }
    if hq:
        del g["4"]
        g["5"]["inputs"]["model"] = ["1", 0]
        g["9"]["inputs"].update(steps=30, cfg=4.0)
    return g


def wf_edit(image, prompt, seed, size, prefix):
    w, h = size
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": M + "qwen_image_edit_2511_fp8mixed.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": M + "qwen_2.5_vl_7b_fp8_scaled.safetensors", "type": "qwen_image", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": M + "qwen_image_vae.safetensors"}},
        "4": {"class_type": "LoraLoaderModelOnly", "inputs": {"model": ["1", 0], "lora_name": M + "Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors", "strength_model": 1.0}},
        "5": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["4", 0], "shift": 3.1}},
        "6": {"class_type": "CFGNorm", "inputs": {"model": ["5", 0], "strength": 1.0}},
        "31": {"class_type": "LoadImage", "inputs": {"image": image}},
        "20": {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["2", 0], "prompt": prompt, "vae": ["3", 0], "image1": ["31", 0]}},
        "21": {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["2", 0], "prompt": "", "vae": ["3", 0], "image1": ["31", 0]}},
        "22": {"class_type": "FluxKontextMultiReferenceLatentMethod", "inputs": {"conditioning": ["20", 0], "reference_latents_method": "index_timestep_zero"}},
        "23": {"class_type": "FluxKontextMultiReferenceLatentMethod", "inputs": {"conditioning": ["21", 0], "reference_latents_method": "index_timestep_zero"}},
        "8": {"class_type": "EmptySD3LatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "9": {"class_type": "KSampler", "inputs": {"model": ["6", 0], "seed": seed, "steps": 4, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple",
                                                    "positive": ["22", 0], "negative": ["23", 0], "latent_image": ["8", 0], "denoise": 1.0}},
        "10": {"class_type": "VAEDecode", "inputs": {"samples": ["9", 0], "vae": ["3", 0]}},
        "11": {"class_type": "SaveImage", "inputs": {"images": ["10", 0], "filename_prefix": prefix}},
    }


# Spark-та орындалатын шағын орындаушы: кезек бос болғанын күтеді, тапсырмаларды бір-бірлеп жібереді
RUNNER = r'''
import json, os, shutil, subprocess, sys, time, urllib.request
jobs = json.loads(sys.stdin.read())
comfy = os.path.expanduser("~/__COMFY__")
def api(path, data=None):
    req = urllib.request.Request("http://127.0.0.1:8188" + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"Content-Type": "application/json"})
    raw = urllib.request.urlopen(req, timeout=60).read()
    return json.loads(raw) if raw.strip() else {}
def idle():
    # Spark-ты басқа жұмыс (бейне жасау) қолданып жатса, оған кедергі жасамай күтеміз
    # (оның өз ComfyUI-і 8189 портында): кезегі бос және жад жеткілікті болса ғана жұмыс істейміз
    try:
        other = json.loads(urllib.request.urlopen("http://127.0.0.1:8189/queue", timeout=10).read())
        if other["queue_running"] or other["queue_pending"]:
            return False
    except Exception:
        if subprocess.run(["pgrep", "-f", "hse_reel/run_jobs.py"], capture_output=True).returncode == 0:
            return False
    avail = int([l for l in open("/proc/meminfo") if l.startswith("MemAvailable")][0].split()[1]) // 1048576
    if avail < 45:
        return False
    q = api("/queue")
    return not q["queue_running"] and not q["queue_pending"]
t0 = time.time()
while not idle():
    if time.time() - t0 > 12600:
        print("BUSY"); sys.exit(3)
    time.sleep(10)
api("/free", {"unload_models": True, "free_memory": True})   # алдыңғы модельді жадтан босату
time.sleep(5)
for j in jobs:
    if not idle():   # бейне жұмысы қайта басталса — модельді босатып, оның аяқталуын күтеміз
        api("/free", {"unload_models": True, "free_memory": True})
        while not idle():
            time.sleep(10)
    for src, dst in j.get("copy", []):
        os.makedirs(os.path.dirname(comfy + "/" + dst), exist_ok=True)
        shutil.copy(comfy + "/" + src, comfy + "/" + dst)
    pid = api("/prompt", {"prompt": j["workflow"], "client_id": "aman_qadam"})["prompt_id"]
    t1 = time.time()
    while True:
        h = api("/history/" + pid)
        if pid in h:
            st = h[pid].get("status", {})
            if st.get("status_str") == "error":
                print("FAIL", j["tag"], json.dumps(st.get("messages", []))[:400]); break
            outs = [f for o in h[pid].get("outputs", {}).values() for f in o.get("images", [])]
            if outs:
                print("DONE", j["tag"], outs[0]["subfolder"] + "/" + outs[0]["filename"], int(time.time() - t1)); break
        time.sleep(2)
    sys.stdout.flush()
api("/free", {"unload_models": True, "free_memory": True})
print("FINISHED")
'''.replace("__COMFY__", COMFY)


def run_jobs(jobs):
    """Тапсырмаларды Spark-қа жіберіп, орындаушыны фонда іске қосады. Нәтижені `fetch` командасы алады."""
    ssh = [SSH, "-o", "BatchMode=yes", HOST]
    subprocess.run(ssh + ["mkdir -p ~/aman_qadam && cat > ~/aman_qadam/runner.py"], input=RUNNER.encode(), check=True, timeout=60)
    subprocess.run(ssh + ["cat > ~/aman_qadam/jobs.json"], input=json.dumps(jobs).encode(), check=True, timeout=60)
    subprocess.run(ssh + ["cd ~/aman_qadam && (nohup python3 runner.py < jobs.json > log.txt 2>&1 &) ; echo started"], check=True, timeout=60)


def cmd_fetch(_):
    """Журналды оқып, дайын PNG файлдарын tools/gen/raw/ бумасына көшіреді."""
    out = subprocess.run([SSH, "-o", "BatchMode=yes", HOST, "cat ~/aman_qadam/log.txt"], capture_output=True, timeout=60).stdout.decode("utf-8", "replace")
    print(out)
    RAW.mkdir(parents=True, exist_ok=True)
    for line in out.splitlines():
        parts = line.split()
        if parts and parts[0] == "DONE":
            dest = RAW / (parts[1] + ".png")
            subprocess.run([SCP, "-q", f"{HOST}:{COMFY}/output/{parts[2]}", str(dest)], check=True)
            print("алынды:", dest.name)


def cmd_t2i(names):
    names = names or list(T2I)
    jobs = [{"tag": n, "workflow": wf_t2i(T2I[n][0], T2I[n][2], T2I[n][1], "aman_qadam/" + n, hq=True)} for n in names]
    run_jobs(jobs)


def cmd_var(args):
    """var <саны> <атаулар…> — әр суреттің бірнеше нұсқасын (әртүрлі seed, hq режимі) жасайды: raw/<атау>.v1.png …
    Ең дұрыс шыққаны қолмен таңдалып, raw/<атау>.png болып сақталады, ал seed кестеге жазылады."""
    count, names = int(args[0]), args[1:]
    jobs = []
    for n in names:
        n, _, c = n.partition(":")          # "site:4" — осы сурет үшін нұсқа саны бөлек
        for k in range(1, int(c or count) + 1):
            seed = T2I[n][2] + 100 * k   # таңдалған нұсқаның seed-і кейін кестеге жазылады
            jobs.append({"tag": f"{n}.v{k}", "workflow": wf_t2i(T2I[n][0], seed, T2I[n][1], f"aman_qadam/{n}_v{k}", hq=True)})
    run_jobs(jobs)


def cmd_edit(names):
    names = names or list(EDIT)
    jobs = []
    for n in names:
        base, prompt, seed, _ = EDIT[n]
        # негізгі сурет жергілікті raw/ бумасынан Spark-тың input бумасына көшіріледі
        subprocess.run([SSH, "-o", "BatchMode=yes", HOST, f"mkdir -p ~/{COMFY}/input/aman_qadam"], check=True)
        subprocess.run([SCP, "-q", str(RAW / (base + ".png")), f"{HOST}:{COMFY}/input/aman_qadam/{base}.png"], check=True)
        # өзгерту моделі суретті ~1 Мп-ке келтіреді: латент өлшемі сәйкес келмесе, шетінде бос жолақ қалады
        jobs.append({"tag": n, "workflow": wf_edit(f"aman_qadam/{base}.png", prompt, seed, EDIT_SIZE, "aman_qadam/" + n)})
    run_jobs(jobs)


def cmd_pack(names):
    from PIL import Image
    table = {n: (v[3], v[4]) for n, v in T2I.items()}
    table.update({n: (v[3], 1280) for n, v in EDIT.items()})
    for n in (names or list(table)):
        src = RAW / (n + ".png")
        if not src.exists():
            print("жоқ:", src.name)
            continue
        out, width = table[n]
        im = Image.open(src).convert("RGB")
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        dest = ROOT / out
        dest.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest, "JPEG", quality=82, optimize=True, progressive=True)
        print(out, im.size, dest.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    rest = sys.argv[2:]
    {"t2i": cmd_t2i, "var": cmd_var, "edit": cmd_edit, "fetch": cmd_fetch, "pack": cmd_pack}.get(mode, lambda _: print(__doc__))(rest)
