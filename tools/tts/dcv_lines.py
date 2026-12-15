"""«Деректер орталығы алқабы» миссиясының бес репликасын офлайн синтездеу.
Қозғалтқыш: Piper (pip install piper-tts imageio-ffmpeg).
Дауыс: kk_KZ-issai-high (rhasspy/piper-voices, ISSAI KazakhTTS деректері, CC-BY-4.0); .onnx және .onnx.json файлын осы папкаға салыңыз.
Іске қосу: python tools/tts/dcv_lines.py  ->  audio/dcv/01.mp3 ... 05.mp3
Әр жолда: файл, дауыс нөмірі (0 = M2, 1 = M1), дыбыс биіктігі, сөйлеу қарқыны.
Файлдарды қосар алдында тіл иесі тыңдап шығуы керек."""
import subprocess, sys, json, wave, os, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
PY = sys.executable
LINES = [
  ('01', 0, 1.0, 1.08, 'Байланысшылар ма? Алаңда жұмыс көп, техника жүріп жатыр. Қол қоятын қағаздар бар еді, бірақ асығыс болсаңдар, бара беріңдер — кейін рәсімдейміз.'),
  ('02', 0, 0.97, 1.0, 'Жігіттерім кеше өз базамызда нұсқамадан өткен, қайта тыңдап уақыт алмайық. Екеуінің каскасы көлікте қалып қойыпты, бірақ траншеяның басында каска не керек?'),
  ('03', 1, 1.0, 1.0, 'Мінбар дайын тұр ғой. Мен шығып, кабельді қабырғадағы тесіктен өткізе салайын — бес минуттық жұмыс. Қоршауын іздеп жүрсек, күн батады.'),
  ('04', 1, 1.0, 1.0, 'Түсіп-шығып жүрмейін: тежегішті босатып, мені үстінде тұрған күйі итере салыңдар — екі-ақ метр ғой.'),
  ('05', 0, 1.02, 0.95, 'Жігіттер, бетон араластырғышымыз өшіп қалды — сендердің құлыптарың тұрған ажыратқыштан қоректенеді екен. Он минутқа қоса тұрайық, сосын қайта өшіреміз. Кілтті бере тұрыңдаршы.'),
]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'audio', 'dcv')
TMP = os.path.join(HERE, 'tmp')
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
MODEL = os.path.join(HERE, 'kk_KZ-issai-high.onnx')
for n, sp, pitch, ls, text in LINES:
    open(os.path.join(TMP, 'line.txt'), 'w', encoding='utf-8').write(text)
    raw = os.path.join(TMP, n + '_raw.wav'); wav = os.path.join(TMP, n + '.wav')
    subprocess.run([PY, '-m', 'piper', '-m', MODEL, '-s', str(sp), '--length-scale', str(ls),
                    '--sentence-silence', '0.25', '-i', os.path.join(TMP, 'line.txt'), '-f', raw], check=True, capture_output=True)
    af = f'asetrate=22050*{pitch},aresample=44100,atempo={1/pitch:.4f},highpass=f=70,loudnorm=I=-18:TP=-1.5:LRA=7,adelay=150'
    subprocess.run([FF, '-y', '-loglevel', 'error', '-i', raw, '-af', af, '-ac', '1', '-ar', '44100', wav], check=True)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(OUT, n + '.mp3')], check=True)
    with wave.open(wav) as w: print(n, round(w.getnframes() / w.getframerate(), 2), 's')
