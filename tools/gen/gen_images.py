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
M = ""   # модельдер Spark-тағы models/claude/<түрі>/ бумасында; ComfyUI ~/claude/comfyui_paths.yaml файлымен іске қосылады
PORT = 8191   # өз ComfyUI данамыз (8188 — пайдаланушының өзінікі, 8189 мен 8190 — басқа жұмыстар)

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

# ---------- Қалған алты миссияның көріністері (әр миссияда: start — басталуы, site — тексерілетін аймақ, work — жұмыс) ----------
MAN = ("one Kazakh technician in a plain blue work uniform, a plain orange high-visibility vest and a white hard hat")
T2I.update({
    # DATA CENTER VALLEY
    "dcv-start": ("Morning at a construction site in the flat steppe of northern Kazakhstan. A grey site office cabin made of a "
                  "shipping container with a door and a window. In front of it stands " + MAN + ", holding a clipboard with "
                  "both hands. A long grey metal-clad building in the background. Nobody else.", SCENE, 2201, "img/m/dcv/start.jpg", 1280),
    "dcv-site": ("Wide-angle photograph of a construction area beside a new data center hall clad in grey metal panels in the flat "
                 "steppe, clear day. In the center foreground: an open narrow cable trench in the ground with orange plastic conduit "
                 "pipes inside, no barriers around it. On the left: a mobile aluminium scaffold tower on wheels standing by the "
                 "building wall, its top platform has no guardrails. Left of center in the middle distance: one worker in a blue "
                 "work uniform, white helmet and orange high-visibility vest stands and looks at a tablet. In the right foreground: "
                 "a grey temporary electrical distribution cabinet on a metal stand with its door wide open, black power cables run "
                 "from it across the ground. On the right in the background: two tall gas cylinders lying on the ground. In the "
                 "background center, on the building wall: a red fire point board with a fire extinguisher and a red bucket.",
                 SCENE, 2202, "img/m/dcv/site.jpg", 1280),
    "dcv-work": ("Inside a new empty data center hall with a white raised floor and rows of open black racks. One technician in a "
                 "plain blue work uniform, white helmet and clear safety glasses kneels at an open telecom rack and connects yellow "
                 "fiber optic patch cords to a patch panel. Bright even light. Nobody else.", SCENE, 2203, "img/m/dcv/work.jpg", 1280),
    # FTTH KAZAKHSTAN
    "ftth-start": ("Morning in the courtyard of five-storey panel apartment buildings in a Kazakhstan city, green trees. A plain "
                   "white service van is parked, its side door open. Next to the van stands one Kazakh technician in a plain blue "
                   "work uniform and a white hard hat, holding a closed black tool case in one hand. Nobody else.",
                   SCENE, 2301, "img/m/ftth/start.jpg", 1280),
    "ftth-site": ("Wide-angle photograph in front of the entrance of a five-storey panel apartment building in a Kazakhstan city, "
                  "summer day. On the left: a tall aluminium extension ladder leaning against the building wall, standing on uneven "
                  "ground, nobody on it. On the wall in the center: an open grey fiber distribution box with yellow cables hanging "
                  "out of it. On the wall right of it: an old metal electrical panel with its door open. In the center foreground: "
                  "an orange extension cord reel and a power drill lying on the pavement beside a puddle of water. In the right "
                  "foreground: a coil of black cable lying across the footpath. Right of center in the middle distance: one "
                  "technician in a blue work uniform, white helmet and orange high-visibility vest stands. On the right in the "
                  "background: a parked plain white service van with orange traffic cones around it.",
                  SCENE, 2402, "img/m/ftth/site.jpg", 1280),
    "ftth-work": ("Inside the stairwell of an apartment building: painted walls, concrete stairs, a window. One technician in a "
                  "plain blue work uniform, white helmet and clear safety glasses stands on the landing and works at a small open "
                  "grey fiber distribution box mounted on the wall at chest height, yellow fiber cables inside. Nobody else.",
                  SCENE, 2303, "img/m/ftth/work.jpg", 1280),
    # АУЫЛДАҒЫ БАЙЛАНЫС
    "auyl-start": ("Morning at the edge of a small village in the flat steppe of Kazakhstan: single-storey houses with blue and "
                   "green metal roofs behind wooden fences, a dirt road. A plain white service van is parked on the roadside. Next "
                   "to the van stands " + MAN + ", looking at a folded paper plan in his hands. Nobody else.",
                   SCENE, 2401, "img/m/auyl/start.jpg", 1280),
    "auyl-site": ("Wide-angle photograph of fiber optic trenching work along a dirt street in a steppe village in Kazakhstan, "
                  "summer day. In the center foreground: a long narrow open trench in the ground running away from the camera, no "
                  "barriers around it. On the left, right at the edge of the trench: a high heap of excavated soil. On the left in "
                  "the middle distance: a small yellow mini excavator standing near the trench, nobody inside. In the upper left: a "
                  "wooden utility pole with overhead power lines passing above the excavator. In the right foreground: a short "
                  "yellow marker post with a yellow cap standing in the ground next to the trench. Right of center in the middle "
                  "distance: one worker in a blue work uniform, white helmet and orange high-visibility vest holding a shovel. On "
                  "the right in the background: a wooden cable drum with orange cable standing on the grass with wooden wedges "
                  "under it, village houses with blue and green roofs behind a wooden fence.",
                  SCENE, 2502, "img/m/auyl/site.jpg", 1280),
    "auyl-work": ("A narrow trench in the ground along a dirt street of a steppe village in Kazakhstan. One worker in a plain blue "
                  "work uniform, white helmet, orange high-visibility vest and work gloves stands beside the trench and lays an "
                  "orange fiber optic cable into it with both hands. Orange safety barriers stand along the trench. Houses with "
                  "coloured roofs in the background. Nobody else.", SCENE, 2403, "img/m/auyl/work.jpg", 1280),
    # 5G NETWORK
    "g5-start": ("Morning in the flat steppe at the fenced base of a steel lattice cell tower. A plain white service van is parked "
                 "near the fence. Next to the van stands one Kazakh technician in a plain blue work uniform and a white hard hat, "
                 "holding in both hands a fall-arrest safety harness made only of black and yellow webbing straps with metal "
                 "buckles and inspecting the straps. Nobody else.",
                 SCENE, 2501, "img/m/g5/start.jpg", 1280),
    "g5-site": ("Wide-angle photograph of the fenced base of a steel lattice cell tower in the flat steppe, summer day. In the "
                "center: the lower part of the tower with a vertical steel ladder going up. In the left foreground: a blue tarp "
                "spread on the ground with a fall-arrest full-body safety harness made only of black and yellow webbing straps "
                "with metal D-rings and buckles (no clothing, no fabric suit), two yellow lanyards with metal hooks and a coiled "
                "rope laid out on it. In the right foreground: a long white antenna panel lying on a wooden pallet. On the right: a grey outdoor "
                "equipment cabinet with its door open. Right of center in the middle distance: one technician in a blue work "
                "uniform and white helmet stands. In the center foreground at the foot of the tower: a red toolbox and several "
                "hand tools lying on the ground. In the left background: a chain-link fence with an open gate and a plain white "
                "service van behind it.", SCENE, 2602, "img/m/g5/site.jpg", 1280),
    "g5-work": ("Low-angle view of a steel lattice cell tower against a blue sky with clouds. High on the tower one technician in a "
                "blue work uniform, white helmet and a yellow full-body safety harness stands on a steel platform with his back to "
                "the camera, attached to the tower structure with two yellow lanyards, next to a white antenna panel. Nobody else.",
                SCENE, 2503, "img/m/g5/work.jpg", 1280),
    # AI INFRASTRUCTURE
    "ai-start": ("The entrance to a server room in a modern data center: a grey metal door with a small window and a card reader "
                 "beside it, a clean bright corridor. In front of the door stands one Kazakh engineer in a plain blue work uniform, "
                 "holding a tablet. Nobody else. Bare walls, no signs, no letters.", SCENE, 2601, "img/m/ai/start.jpg", 1280),
    "ai-site": ("Wide-angle photograph of an aisle in a data center server room: rows of black server racks on both sides, a white "
                "raised floor, bright cool light. In the center foreground: one square floor tile is removed, an open hole in the "
                "raised floor with cables visible below, no barriers around it. On the left: a server rack with its door open and a "
                "heavy rack server lying on the floor in front of it. In the left foreground: an orange extension cable lying "
                "across the aisle. On the right: an open aluminium stepladder standing by a rack. Right of center in the middle "
                "distance: one technician in a plain blue work uniform stands with a tablet. At the far end of the aisle on the "
                "back wall: a red fire extinguisher with cardboard boxes stacked in front of it. On the ceiling: a red alarm beacon "
                "lamp. No signs, no letters.", SCENE, 2602, "img/m/ai/site.jpg", 1280),
    "ai-work": ("An aisle in a data center server room with black server racks and a white raised floor. One technician in a plain "
                "blue work uniform stands at an open rack and slides a rack server into it with both hands. Cool bright light. "
                "Nobody else.", SCENE, 2603, "img/m/ai/work.jpg", 1280),
    # КЕҢСЕ
    "kense-start": ("Morning in the entrance hall of a modern office building in Kazakhstan: a reception desk, a turnstile, large "
                    "glass doors with daylight, a green potted plant. One Kazakh woman in business clothes walks in holding a "
                    "laptop bag. Nobody else. Bare walls, no signs, no letters.", SCENE, 2701, "img/m/kense/start.jpg", 1280),
    "kense-site": ("Wide-angle photograph of a modern open-plan office in Kazakhstan, daylight from large windows on the left, "
                   "nobody in the frame. In the left foreground under a desk: a white power strip overloaded with many plugs and a "
                   "small electric heater standing next to it. In the center foreground: a black cable stretched across the floor "
                   "of the aisle between the desks. In the center background: a white door blocked by a stack of cardboard boxes. "
                   "On the right: a water cooler with a wide puddle of water on the tiled floor in front of it. On the right wall: "
                   "a red fire extinguisher hanging on the wall with nothing around it. In the right foreground: a tall grey filing "
                   "cabinet with its top drawer pulled fully open and a pile of heavy folders on top of it. On the wall between the "
                   "windows: a white first aid box with a green cross. No signs, no letters.", SCENE, 2702, "img/m/kense/site.jpg", 1280),
    "kense-work": ("A bright office corridor in Kazakhstan with a tiled floor and a water cooler by the wall. One Kazakh woman in "
                   "business clothes places a plain yellow folding caution floor stand on the floor next to a small puddle of "
                   "water. Bare walls, no signs, no letters anywhere. Nobody else.", SCENE, 2703, "img/m/kense/work.jpg", 1280),
    # Ортақ «үйге оралу» көріністері
    "home-steppe": ("Sunset over a straight asphalt road across the flat steppe of Kazakhstan. One plain white van, seen from "
                    "behind, drives away along the road. Low sun, warm light, long shadows, dry golden grass. No people, no "
                    "buildings.", SCENE, 2801, "img/m/common/home-steppe.jpg", 1280),
    "home-city": ("Dusk on a quiet street in a residential district of a Kazakhstan city: five-storey apartment buildings with warm "
                  "lit windows, trees, street lamps switched on, a few parked cars. No people. No signs, no letters.",
                  SCENE, 2802, "img/m/common/home-city.jpg", 1280),
})



# Көрініс нұсқалары: негізгі сурет Qwen-Image-Edit арқылы өзгертіледі, композиция сақталады.
# Сондықтан тексерілетін нысандардың орны барлық нұсқада бірдей болады, ал ауа райы суреттің өзінде көрінеді
# (үстіне салынатын анимация қолданылмайды).
KEEP = (" Do not add, remove or move anything: keep every object, building, vehicle, fence, barrier and person, "
        "the camera angle and the composition exactly the same.")
VARIANT_PROMPTS = {
    "winter": "Change the season to winter: thin snow lies on the ground and on horizontal surfaces, overcast cold sky." + KEEP,
    "night": "Change the time to night: dark sky with stars, the scene is dimly lit only by lamps and vehicle headlights, "
             "deep shadows." + KEEP,
    "rain": "Make it a rainy day: dark overcast sky, steady rain is falling, the ground is wet with puddles and "
            "reflections, all surfaces are wet." + KEEP,
    "fog": "Make it a foggy morning: thick fog, distant objects fade into pale haze, low visibility, soft diffuse light." + KEEP,
    "wind": "Make it a windy overcast day: heavy dark grey clouds race across the sky and a faint haze of blowing dust "
            "hangs in the air close to the ground. Do not add any plants, grass or other objects." + KEEP,
}
ALL5 = ["night", "winter", "rain", "fog", "wind"]
SCENE_VARIANTS = {
    "depot": ALL5, "arrive": ALL5, "site": ALL5, "work": ALL5, "home": ["winter", "rain", "fog"],
    # ашық аспан астындағы көріністерге ғана; ғимарат ішіндегі көріністер ауа райына тәуелсіз
    "dcv-start": ALL5, "dcv-site": ALL5, "ftth-start": ALL5, "ftth-site": ALL5,
    "auyl-start": ALL5, "auyl-site": ALL5, "auyl-work": ALL5, "g5-start": ALL5, "g5-site": ALL5, "g5-work": ALL5,
    "home-steppe": ["winter", "rain", "fog"], "home-city": ["winter", "rain", "fog"],
}
# name: (негізгі сурет, промпт, seed, шығатын файл)
# Жалпы промпт сәйкес келмеген көріністерге арналған жеке промпттар
VARIANT_OVERRIDES = {
    "depot-wind": "Make the light dull and overcast and add a faint haze of blowing dust low over the asphalt with a few dry "
                  "leaves flying in the air. The garage building with roller doors in the background must stay fully visible." + KEEP,
    "ftth-start-wind": "Make the light dull and overcast and add a faint haze of blowing dust low over the pavement with a few "
                       "dry leaves flying in the air; the tree branches lean in the wind. The apartment buildings and the trees "
                       "in the background must stay fully visible." + KEEP,
    "g5-work-rain": "Make it a rainy day: dark overcast sky and falling rain streaks, the steel structure is wet. "
                    "There is no ground and no water surface in this picture: do not add any." + KEEP,
    "g5-work-wind": "Make it a windy overcast day: heavy dark grey fast clouds fill the whole sky. Do not add anything else." + KEEP,
    "work-winter": "Change the season to winter: thin snow lies on the ground and on the manhole cover, overcast cold sky. "
                   "Keep the orange plastic mesh safety fence exactly as it is." + KEEP,
}
# Аймақтық көріністер (2026-12-16, команданың ұсынысы): «5G желісі» мен «Ауылдағы байланыс» миссиясы таңдалған
# облысқа қарай басқа жерде өтеді. Жаңа көрініс негізгі суретті өзгерту арқылы жасалады: нысандардың орны
# сақталады, сондықтан тексерілетін нүктелер барлық аймақта бірдей.
KEEP_OBJ = (" Do not add, remove or move any vehicle, machine, equipment, tool, trench, soil heap, pole, wire, fence, barrier "
            "or person; keep the camera angle and the composition exactly the same.")
G5_CITY = ("Change only the far background into the outskirts of a modern Kazakhstan city: instead of the empty flat steppe "
           "horizon, rows of tall modern residential apartment buildings of 9 to 16 storeys and a few young trees stand far "
           "behind." + KEEP)
G5_MOUNT = ("Change only the landscape into the foothills of the Altai mountains in East Kazakhstan: instead of the flat steppe "
            "horizon, green hills with dark coniferous forest rise behind, and high rocky mountains with snow on their peaks "
            "stand in the far background." + KEEP)
G5_MOUNT_WORK = ("In the lower part of the background, far behind the tower, add distant green hills with dark coniferous forest "
                 "and high rocky mountains with snowy peaks of the Altai in East Kazakhstan; the sky stays above them." + KEEP)
AUYL_MOUNT = ("Change only the background into the Altai mountains of East Kazakhstan: behind the village houses rise green "
              "slopes with dark coniferous forest and high rocky mountains with snow on their peaks." + KEEP)
AUYL_SOUTH = ("Turn this into a village in the hot dry south of Kazakhstan: replace the wooden log houses with single-storey "
              "houses of beige clay brick with flat roofs behind low clay walls, add tall thin poplar trees, make the grass "
              "dry and yellow and the ground dusty, bright hot hazy summer light." + KEEP_OBJ)
# Жалпы промпт нысандарды жоғалтқан көріністерге арналған нақты промпттар (бірінші нұсқада діңгек, экскаватор,
# барабан және қоршаулар жоғалып кетті)
G5_MOUNT_START = ("Change only the far background landscape into the foothills of the Altai mountains in East Kazakhstan: green "
                  "hills with dark coniferous forest and high rocky mountains with snowy peaks far behind. The tall steel lattice "
                  "telecom tower standing behind the van must stay exactly as it is, fully visible." + KEEP)
SOUTH_HOUSES = ("Change only the village houses and fences in the background: they become single-storey houses of beige clay "
                "brick with flat roofs behind low clay walls, with a few tall poplar trees; the grass along the street becomes "
                "dry and yellow, bright hot summer light. ")
AUYL_SOUTH_SITE = (SOUTH_HOUSES + "Keep the yellow mini excavator, the worker in the orange vest with the shovel, the wooden "
                   "cable drum with orange cable, both soil heaps, the trench, the yellow marker post and the wooden utility pole "
                   "with its wires exactly where they are, fully visible." + KEEP_OBJ)
AUYL_SOUTH_WORK = (SOUTH_HOUSES + "Keep the worker, the orange fiber optic cable, the trench, the soil heap and the orange "
                   "metal safety barriers along the trench exactly as they are, fully visible." + KEEP_OBJ)
REGION_BASE = {
    "g5-astana-start": ("g5-start", G5_CITY, 3101, "img/m/g5/astana/start.jpg"),
    "g5-astana-site": ("g5-site", G5_CITY, 3102, "img/m/g5/astana/site.jpg"),
    "g5-shygys-start": ("g5-start", G5_MOUNT_START, 3211, "img/m/g5/shygys/start.jpg"),
    "g5-shygys-site": ("g5-site", G5_MOUNT, 3202, "img/m/g5/shygys/site.jpg"),
    "g5-shygys-work": ("g5-work", G5_MOUNT_WORK, 3203, "img/m/g5/shygys/work.jpg"),
    "auyl-shygys-start": ("auyl-start", AUYL_MOUNT, 3301, "img/m/auyl/shygys/start.jpg"),
    "auyl-shygys-site": ("auyl-site", AUYL_MOUNT, 3302, "img/m/auyl/shygys/site.jpg"),
    "auyl-shygys-work": ("auyl-work", AUYL_MOUNT, 3303, "img/m/auyl/shygys/work.jpg"),
    "auyl-ontustik-start": ("auyl-start", AUYL_SOUTH, 3401, "img/m/auyl/ontustik/start.jpg"),
    "auyl-ontustik-site": ("auyl-site", AUYL_SOUTH_SITE, 3412, "img/m/auyl/ontustik/site.jpg"),
    "auyl-ontustik-work": ("auyl-work", AUYL_SOUTH_WORK, 3413, "img/m/auyl/ontustik/work.jpg"),
}

EDIT = {}
for _base, _vars in SCENE_VARIANTS.items():
    for _v in _vars:
        _k = f"{_base}-{_v}"
        EDIT[_k] = (_base, VARIANT_OVERRIDES.get(_k, VARIANT_PROMPTS[_v]), 1400 + len(EDIT), T2I[_base][3].replace(".jpg", f"-{_v}.jpg"))
# тұманда қоршаулар жоғалып кеткен нұсқаға арналған жеке промпт
REGION_OVERRIDES = {
    "auyl-ontustik-work-fog": ("Make it a foggy morning: light fog, the houses and trees in the background fade into pale haze, "
                               "soft diffuse light. The orange metal safety barriers along the trench in the foreground stay "
                               "clearly visible and bright orange." + KEEP),
}
EDIT.update(REGION_BASE)
for _n, (_b, _p, _seed, _out) in REGION_BASE.items():
    _kind = "-".join(_b.split("-")[:1] + _n.split("-")[2:])   # мысалы, g5-site: ауа райы промптының жеке нұсқасы
    for _v in ALL5:
        EDIT[f"{_n}-{_v}"] = (_n, REGION_OVERRIDES.get(f"{_n}-{_v}") or VARIANT_OVERRIDES.get(f"{_kind}-{_v}", VARIANT_PROMPTS[_v]), _seed + 10 + ALL5.index(_v), _out.replace(".jpg", f"-{_v}.jpg"))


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
    req = urllib.request.Request("http://127.0.0.1:__PORT__" + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"Content-Type": "application/json"})
    raw = urllib.request.urlopen(req, timeout=60).read()
    return json.loads(raw) if raw.strip() else {}
def idle():
    # Spark-ты басқа жұмыс (бейне жасау) қолданып жатса, оған кедергі жасамай күтеміз
    # (оның өз ComfyUI-і бөлек процесте, 8189 портында). Екі процесс қатар жұмыс істей алады,
    # сондықтан тек бос жадты тексереміз: жад жеткіліксіз болса — күтеміз.
    avail = int([l for l in open("/proc/meminfo") if l.startswith("MemAvailable")][0].split()[1]) // 1048576
    if avail < 65:   # Spark ортақ: басқа жұмыстардың жадына қысым жасамаймыз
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
'''.replace("__COMFY__", COMFY).replace("__PORT__", str(PORT))


def run_jobs(jobs):
    """Тапсырмаларды Spark-қа жіберіп, орындаушыны фонда іске қосады. Нәтижені `fetch` командасы алады."""
    ssh = [SSH, "-o", "BatchMode=yes", HOST]
    subprocess.run(ssh + ["mkdir -p ~/aman_qadam && cat > ~/aman_qadam/runner.py"], input=RUNNER.encode(), check=True, timeout=60)
    subprocess.run(ssh + ["cat > ~/aman_qadam/jobs.json"], input=json.dumps(jobs).encode(), check=True, timeout=60)
    subprocess.run(ssh + ["cd ~/aman_qadam && (nohup python3 runner.py < jobs.json > log.txt 2>&1 &) ; echo started"], check=True, stdin=subprocess.DEVNULL, timeout=60)


def cmd_fetch(_):
    """Журналды оқып, дайын PNG файлдарын tools/gen/raw/ бумасына көшіреді."""
    out = subprocess.run([SSH, "-o", "BatchMode=yes", HOST, "cat ~/aman_qadam/log.txt"], capture_output=True, stdin=subprocess.DEVNULL, timeout=60).stdout.decode("utf-8", "replace")
    print(out)
    RAW.mkdir(parents=True, exist_ok=True)
    for line in out.splitlines():
        parts = line.split()
        if parts and parts[0] == "DONE":
            dest = RAW / (parts[1] + ".png")
            if _ and parts[1] not in _:
                continue
            subprocess.run([SCP, "-q", f"{HOST}:{COMFY}/output/{parts[2]}", str(dest)], check=True, stdin=subprocess.DEVNULL, timeout=180)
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
    jobs, sent = [], set()
    subprocess.run([SSH, "-o", "BatchMode=yes", HOST, f"mkdir -p ~/{COMFY}/input/aman_qadam"], check=True, stdin=subprocess.DEVNULL, timeout=60)
    for n in names:
        base, prompt, seed, _ = EDIT[n]
        # негізгі сурет жергілікті raw/ бумасынан Spark-тың input бумасына көшіріледі
        if base not in sent:     # әр негізгі сурет Spark-қа бір рет қана жіберіледі
            sent.add(base)
            subprocess.run([SCP, "-q", str(RAW / (base + ".png")), f"{HOST}:{COMFY}/input/aman_qadam/{base}.png"], check=True, stdin=subprocess.DEVNULL, timeout=180)
        # өзгерту моделі суретті ~1 Мп-ке келтіреді: латент өлшемі сәйкес келмесе, шетінде бос жолақ қалады
        jobs.append({"tag": n, "workflow": wf_edit(f"aman_qadam/{base}.png", prompt, seed, EDIT_SIZE, "aman_qadam/" + n)})
    run_jobs(jobs)


def cmd_evar(args):
    """Өзгертілген суреттің бірнеше нұсқасы: python gen_images.py evar 2 g5-astana-site ...
    Ең дұрысы қолмен таңдалып, raw/<атау>.png болып сақталады."""
    count, names = int(args[0]), args[1:]
    jobs, sent = [], set()
    subprocess.run([SSH, "-o", "BatchMode=yes", HOST, f"mkdir -p ~/{COMFY}/input/aman_qadam"], check=True, stdin=subprocess.DEVNULL, timeout=60)
    for n in names:
        base, prompt, seed, _ = EDIT[n]
        if base not in sent:
            sent.add(base)
            subprocess.run([SCP, "-q", str(RAW / (base + ".png")), f"{HOST}:{COMFY}/input/aman_qadam/{base}.png"], check=True, stdin=subprocess.DEVNULL, timeout=180)
        for k in range(1, count + 1):
            jobs.append({"tag": f"{n}.v{k}", "workflow": wf_edit(f"aman_qadam/{base}.png", prompt, seed + 1000 * k, EDIT_SIZE, f"aman_qadam/{n}_v{k}")})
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
    {"t2i": cmd_t2i, "var": cmd_var, "edit": cmd_edit, "evar": cmd_evar, "fetch": cmd_fetch, "pack": cmd_pack}.get(mode, lambda _: print(__doc__))(rest)
