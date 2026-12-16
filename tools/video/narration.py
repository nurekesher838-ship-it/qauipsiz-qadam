"""Бейне-шолудың диктор мәтіні (сценарий: docs/PITCH.md) және оны синтездеу.
Қозғалтқыш: Microsoft Neural TTS, дауыс kk-KZ-AigulNeural (edge-tts арқылы; синтез кезінде интернет керек).
Іске қосу: python tools/video/narration.py  ->  tools/video/build/voice/N01.wav ... + durations.json"""
import asyncio, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'build', 'voice')
VOICE, RATE, PITCH = 'kk-KZ-AigulNeural', '+0%', '+0Hz'
# Асхаттың репликасынан бейнеге тек алғашқы екі сөйлем ("…бес минуттық жұмыс.") алынып, ақырын басылады
ASKHAT_SRC, ASKHAT_END, ASKHAT_FADE = os.path.join(HERE, '..', '..', 'audio', 'dcv', '03.mp3'), 7.3, 0.6

# (id, субтитр мәтіні, синтезге берілетін мәтін — ағылшынша атау қазақша оқылуы үшін)
LINES = [
    # 16.12.2026, «Замечания по цифровому продукту», 7-нұсқа: команданың жаңа мәтіні (сәлемдесусіз, Әлем — қадаммен)
    ('N01', 'AMAN QADAM — байланыс қызметкерлеріне арналған еңбек қауіпсіздігі платформасы. Бөлімдері: Әлем, Академия, Бақылау, «Менің бейінім».'),
    ('N02', 'Әлем бөлімінде аймақты, жұмыс алаңын, мамандықты, қиындықты және басқа баптауларды таңдауға болады — сценарий соларға бейімделеді.'),
    ('N03', 'Мысал үшін Павлодар облысын және деректер орталығын таңдаймыз, мамандық, қиындық пен қалған параметрлерді әдепкі қалдырамыз.'),
    ('N04', 'Миссия — жұмыс күнінің сегіз кезеңі. Алдымен дайындық: дұрыс құжаттар мен ЖҚҚ-ны белгілеп, келесіге өтеміз.'),
    ('N05', 'Нысанда прораб асықтырады — дұрыс жауап: алдымен жазбаша келісу.'),
    ('N06', 'Қауіпті анықтау: суреттен траншеяны, мінбарды, электр қалқанын тауып белгілейміз.'),
    ('N07', 'Шешім қабылдау кезеңі — диалог. Мінбардың қоршауы толық емес, ал Асхат шығуға асығады. Не істейміз?'),
    ('N08', 'Дауысты қосып, диалогтың ішіне енуге болады.'),
    ('N09', 'Дұрыс жауап — «Тоқта»: алдымен қоршау. Платформа салдарын және ережені көрсетеді.'),
    ('N10', 'Қалған кезеңдерді де осылай өтеміз, ал қорытындыда нәтиже құзыреттер бойынша шығады, шешімдер журналында — барлық жауап пен ереже.'),
    ('N11', 'Академияда — тапсырмалар, тест, сөздік және ойын.'),
    ('N12', 'Бақылауда миссиядан қауіп карточкалары мен нәтижелер сақталады, чек-парақтар бар.'),
    ('N13', 'Менің бейінімде — құзыреттер, ұсыныстар және сертификат.'),
    ('N14', 'AMAN анықтамалығы интернетсіз жауап береді.'),
    ('N15', 'Телефонда да жұмыс істейді; бәрін жасанды интеллект жасады.'),
    ('N16', 'Назарларыңызға рақмет!'),
]


def speak_text(t):
    # қысқартулар толық оқылады (субтитрде — қысқа түрі)
    return t.replace('AMAN QADAM', 'Аман Қадам').replace('AMAN', 'Аман').replace('ЖҚҚ-ны', 'жеке қорғаныш құралдарын')


async def main():
    os.makedirs(OUT, exist_ok=True)
    sys.path.insert(0, os.path.join(HERE, '..', 'tts'))
    from dcv_lines import speak
    dur = {}
    for n, text in LINES:
        wav = os.path.join(OUT, n + '.wav')
        d = await speak(speak_text(text), VOICE, RATE, PITCH, wav, 'highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=7', sr=48000)
        dur[n] = round(d, 3)
        print(n, dur[n])
    import subprocess, wave, imageio_ffmpeg
    ask = os.path.join(OUT, 'ASKHAT.wav')
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-i', ASKHAT_SRC, '-t', str(ASKHAT_END),
                    '-af', f'afade=t=out:st={ASKHAT_END - ASKHAT_FADE}:d={ASKHAT_FADE}', '-ac', '1', '-ar', '48000', ask], check=True)
    with wave.open(ask) as w:
        dur['ASKHAT'] = round(w.getnframes() / w.getframerate(), 3)
    json.dump({'dur': dur, 'text': dict(LINES)}, open(os.path.join(OUT, 'durations.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('total', round(sum(dur.values()), 1))


if __name__ == '__main__':
    asyncio.run(main())
