"""Бейне-шолудың диктор мәтіні (сценарий: docs/PITCH.md) және оны офлайн синтездеу.
Қозғалтқыш: Piper, дауыс kk_KZ-issai-high (4-дауыс, ISSAI KazakhTTS2 F1, CC-BY-4.0).
Іске қосу: python tools/video/narration.py  ->  tools/video/build/voice/N01.wav ... + durations.json"""
import json, os, subprocess, sys, wave
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, '..', 'tts', 'kk_KZ-issai-high.onnx')
OUT = os.path.join(HERE, 'build', 'voice')
FF = imageio_ffmpeg.get_ffmpeg_exe()
SPEAKER = 4

# (id, субтитр мәтіні, синтезге берілетін мәтін — ағылшынша атау қазақша оқылуы үшін)
LINES = [
    ('N01', 'Сәлеметсіздер ме! AMAN QADAM — байланыс саласы қызметкерлеріне арналған еңбек қауіпсіздігі платформасы. Толығымен қазақ тілінде, жасанды интеллект көмегімен жасалған.'),
    ('N02', 'Платформа төрт бөлімнен тұрады: Әлем, Академия, Бақылау және Профиль.'),
    ('N03', 'Әлем бөлімінде картадан Екібастұзды таңдаймыз — деректер орталығының құрылыс алаңы. Мамандықты, маусым мен ауа райын, қиындықты қоямыз.'),
    ('N04', 'Қосымша баптауларда — бригада құрамы: бүгін мердігермен бірге жұмыс істейміз.'),
    ('N05', 'Бір жұмыс күні сегіз кезеңнен тұрады. Дайындықта құжаттар мен қорғаныш құралдарын таңдаймыз, алаңда мердігерлердің нұсқамадан өткенін тексереміз.'),
    ('N06', 'Жұмыс аймағын қарап, қауіпті табамыз: траншея қоршалмаған, мінбардың қоршауы толық емес, электр қалқаны ашық тұр.'),
    ('N07', 'Әріптесім асықтырады. Мен «тоқта» деймін — платформа шешімнің салдарын және ережесін көрсетеді.'),
    ('N08', 'Мердігер құлыптың кілтін сұрайды — бермейміз: қорек тек барлық адам шкафтан шыққанда қосылады.'),
    ('N09', 'Ауысым қорытындысында нәтиже құзыреттер бойынша шығады. Табылған қауіптен бір түймемен оқу карточкасы жасалып, Бақылау журналына түседі.'),
    ('N10', 'Академияда — жағдаяттық тапсырмалар, түсіндірмесі бар тест, қазақша-орысша сөздік және шағын ойын.'),
    ('N11', 'Профильде — құзыреттер картасы, әлсіз тақырыптар бойынша ұсыныстар және оқу сертификаты.'),
    ('N12', 'AMAN анықтамалығы интернетсіз жауап беріп, дереккөзін көрсетеді.'),
    ('N13', 'Код, мәтін, суреттер мен дауысты жасанды интеллект жасады. Платформа телефонда да, интернетсіз де жұмыс істейді.'),
    ('N14', 'Бір қадам. Бір шешім. Бір өмір. Назарларыңызға рақмет!'),
]


def speak_text(t):
    return t.replace('AMAN QADAM', 'Аман Қадам').replace('AMAN', 'Аман')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    dur = {}
    for n, text in LINES:
        txt = os.path.join(OUT, n + '.txt'); raw = os.path.join(OUT, n + '_raw.wav'); wav = os.path.join(OUT, n + '.wav')
        open(txt, 'w', encoding='utf-8').write(speak_text(text))
        subprocess.run([sys.executable, '-m', 'piper', '-m', MODEL, '-s', str(SPEAKER), '--length-scale', '1.0',
                        '--sentence-silence', '0.3', '-i', txt, '-f', raw], check=True, capture_output=True)
        subprocess.run([FF, '-y', '-loglevel', 'error', '-i', raw, '-af', 'highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=7',
                        '-ac', '1', '-ar', '48000', wav], check=True)
        with wave.open(wav) as w:
            dur[n] = round(w.getnframes() / w.getframerate(), 3)
        print(n, dur[n])
    json.dump({'dur': dur, 'text': dict(LINES)}, open(os.path.join(OUT, 'durations.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('total', round(sum(dur.values()), 1))
