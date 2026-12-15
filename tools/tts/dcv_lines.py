"""«Деректер орталығы алқабы» миссиясының барлық репликасын синтездеу.
Қозғалтқыш: Microsoft Neural TTS, қазақ дауыстары kk-KZ-DauletNeural және kk-KZ-AigulNeural
(edge-tts кітапханасы арқылы: pip install edge-tts imageio-ffmpeg; синтез кезінде интернет керек,
дайын mp3 файлдары платформада интернетсіз ойнайды).
Іске қосу: python tools/tts/dcv_lines.py [нөмірлер]  ->  audio/dcv/01.mp3 ... 10.mp3
Әр жолда: файл, кейіпкер, мәтін. Кейіпкерлер бір ер дауысынан қарқын мен үн биіктігі арқылы ажыратылады.
Файлдарды қосар алдында тіл иесі тыңдап шығуы керек."""
import asyncio, os, subprocess, sys, wave
import edge_tts, imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
MALE = 'kk-KZ-DauletNeural'
VOICES = {  # кейіпкер: (дауыс, қарқын, үн биіктігі)
    'marat': (MALE, '-6%', '-6Hz'),    # прораб, ересек
    'serik': (MALE, '-8%', '-14Hz'),   # мердігер бригадирі, жуан дауыс
    'askhat': (MALE, '-3%', '+8Hz'),   # әріптес
    'worker': (MALE, '-2%', '-2Hz'),   # мердігер жұмысшысы
    'aidos': (MALE, '+0%', '+20Hz'),   # жаңа қызметкер, жас
}
LINES = [
  ('01', 'marat', 'Байланысшылар ма? Алаңда жұмыс көп, техника жүріп жатыр. Қол қоятын қағаздар бар еді, бірақ асығыс болсаңдар, бара беріңдер — кейін рәсімдейміз.'),
  ('02', 'serik', 'Жігіттерім кеше өз базамызда нұсқамадан өткен, қайта тыңдап уақыт алмайық. Екеуінің каскасы көлікте қалып қойыпты, бірақ траншеяның басында каска не керек?'),
  ('03', 'askhat', 'Мінбар дайын тұр ғой. Мен шығып, кабельді қабырғадағы тесіктен өткізе салайын — бес минуттық жұмыс. Қоршауын іздеп жүрсек, күн батады.'),
  ('04', 'askhat', 'Түсіп-шығып жүрмейін: тежегішті босатып, мені үстінде тұрған күйі итере салыңдар — екі-ақ метр ғой.'),
  ('05', 'worker', 'Жігіттер, бетон араластырғышымыз өшіп қалды — сендердің құлыптарың тұрған ажыратқыштан қоректенеді екен. Он минутқа қоса тұрайық, сосын қайта өшіреміз. Кілтті бере тұрыңдаршы.'),
  # Басқа шарттарда шығатын репликалар (бригада, мамандық, тәулік уақыты, ауа райы)
  ('06', 'aidos', 'Мінбарға мен шығайыншы! Салмағым жеңіл, биіктен қорықпаймын — кабельді тез өткізіп беремін.'),
  ('07', 'askhat', 'Мінбар дайын тұр ғой. Мен шығып, кабельді қабырғадағы тесіктен өткізе салайын — бес минуттық жұмыс. Қоршауын іздеп жүрсек, таң атады.'),
  ('08', 'marat', 'Мінбарды біздің жігіттер осы күйінде пайдаланып жүр, ештеңе болған жоқ. Қоршауын іздеп уақыт жоғалтпаңдар: бір сағаттан кейін бұл жерге техника келеді, орынды босатыңдар.'),
  ('09', 'askhat', 'Сен жеңілсің, ептісің — шыға ғой, мен мінбарды төменнен ұстап тұрамын. Қоршауын қоймадан сұрап жүруге ерініп тұрмын.'),
  ('10', 'askhat', 'Қоршау орнатылды, мінбар дайын. Жел сәл басылған сияқты — тез шығып, кабельді өткізіп тастайық.'),
]
# Дауыс сөйлемдер арасында ~1 с үзіліс жасайды: ұзын үзілістерді 0,4 с-қа дейін қысқартамыз
TIGHTEN = ('silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:'
           'stop_duration=0.4:stop_threshold=-45dB:stop_silence=0.4,')
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'audio', 'dcv')
TMP = os.path.join(HERE, 'tmp')


async def speak(text, voice, rate, pitch, wav, af, sr=44100):
    """Бір мәтінді синтездеп, дыбыс деңгейін теңестіріп, wav ретінде сақтау."""
    raw = wav[:-4] + '_raw.mp3'
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(raw)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-i', raw, '-af', TIGHTEN + af, '-ac', '1', '-ar', str(sr), wav], check=True)
    with wave.open(wav) as w:
        return w.getnframes() / w.getframerate()


async def main(only):
    os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
    for n, who, text in LINES:
        if only and n not in only: continue
        wav = os.path.join(TMP, n + '.wav')
        dur = await speak(text, *VOICES[who], wav, 'highpass=f=70,loudnorm=I=-18:TP=-1.5:LRA=7,adelay=150')
        subprocess.run([FF, '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k',
                        os.path.join(OUT, n + '.mp3')], check=True)
        print(n, who, round(dur, 2), 's')


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:]))   # мысалы: python dcv_lines.py 06 07 — тек осы файлдарды қайта жасау
