"""Piper үшін қазақша екпінді түзету.

espeak-ng қазақ сөздерінде екпінді жиі қате қояды (бай-лá-нысшылар, дá-йын, жá-тыр), ал «ма», «ғой» сияқты
шылауларға да екпін түсіреді. Қазақ тілінде екпін әдетте сөздің соңғы буынына түседі, шылаулар екпінсіз айтылады.
Бұл модуль espeak берген фонемаларды алып, екпін белгісін (ˈ) әр сөздің соңғы дауыстысының алдына көшіреді,
шылаулардан алып тастайды, содан кейін дыбысты фонемалардан тікелей синтездейді.

Қолдану:
    from kkstress import load, synth
    voice = load('kk_KZ-issai-high.onnx')
    audio, sr = synth(voice, 'Мінбар дайын тұр ғой.', speaker=1)
"""
import re
import numpy as np
from piper import PiperVoice, SynthesisConfig

VOWELS = set('ɑəɪeæoɵʊuʉiyɛʏaøœɯɨ')
STRESS = 'ˈ'
# Екпін түспейтін шылаулар мен көмекші сөздер (жазылуы бойынша)
CLITICS = {'ма', 'ме', 'ба', 'бе', 'па', 'пе', 'ғой', 'қой', 'да', 'де', 'та', 'те', 'ғана', 'қана', 'ше', 'шы', 'ші', 'ау', 'еді', 'екен'}
# Орыс тілінен енген сөздер жалғаусыз тұрғанда екпін espeak бойынша қалады (те́хника, ка́бель)
KEEP = {'техника', 'кабель', 'метр', 'интеллект', 'платформа', 'сертификат', 'оптика', 'электрик'}
WORD = re.compile(r"[A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё0-9]+")


def load(model):
    return PiperVoice.load(model)


def _restress(word_ph, clitic, keep=False):
    """Бір сөздің фонемалары: ескі екпінді алып, соңғы дауыстының алдына қою (шылауда — қоймау)."""
    if keep:
        return list(word_ph)
    ph = [p for p in word_ph if p != STRESS]
    if clitic:
        return ph
    for i in range(len(ph) - 1, -1, -1):
        if ph[i] in VOWELS:
            # қатар тұрған дауыстылар болса, тобының басына
            while i > 0 and ph[i - 1] in VOWELS:
                i -= 1
            return ph[:i] + [STRESS] + ph[i:]
    return ph


def fix_sentence(text_sentence, phonemes):
    """espeak-тің бір сөйлемдік фонемаларын сөздерге бөліп, екпінді түзетеді."""
    words = [w.lower() for w in WORD.findall(text_sentence.replace('-', ' '))]
    # фонемаларды бос орын бойынша сөздерге бөлу, тыныс белгілерін сақтау
    groups, cur = [], []
    for p in phonemes:
        if p == ' ':
            groups.append(cur); cur = []
        else:
            cur.append(p)
    groups.append(cur)
    # фонема тобы мен жазылған сөз саны сәйкес келмесе, шылауды фонемасы бойынша анықтаймыз
    use_text = len(groups) == len(words)
    clitic_ph = {'mɑ', 'me', 'bɑ', 'be', 'pɑ', 'pe', 'ʀoj', 'qoj', 'dɑ', 'de', 'tɑ', 'te'}
    out = []
    for k, g in enumerate(groups):
        core = ''.join(p for p in g if p != STRESS and p not in ',.?!:;—-«»"')
        clitic = (words[k] in CLITICS) if use_text else (core in clitic_ph)
        # тыныс белгілерін бөлек ұстау
        lead = [p for p in g if p in '«"']
        tail = []
        body = list(g)
        while body and body[-1] in ',.?!:;—»"':
            tail.insert(0, body.pop())
        body = [p for p in body if p not in '«"']
        keep = use_text and words[k] in KEEP
        out.extend(lead + _restress(body, clitic, keep) + tail)
        if k < len(groups) - 1:
            out.append(' ')
    return out


def split_sentences(text):
    parts = re.findall(r'[^.!?]+[.!?]*', text)
    return [p.strip() for p in parts if p.strip()]


def synth(voice, text, speaker=0, length_scale=1.0, sentence_silence=0.3, fix=True):
    """Мәтінді сөйлем-сөйлеммен синтездеу; fix=False болса, espeak екпіні өзгертілмейді."""
    cfg = SynthesisConfig(speaker_id=speaker, length_scale=length_scale)
    sr = voice.config.sample_rate
    chunks = []
    for sent in split_sentences(text):
        for ph in voice.phonemize(sent):
            if fix:
                ph = fix_sentence(sent, ph)
            ids = voice.phonemes_to_ids(ph)
            chunks.append(voice.phoneme_ids_to_audio(ids, cfg))
            chunks.append(np.zeros(int(sentence_silence * sr), dtype=np.float32))
    audio = np.concatenate(chunks) if chunks else np.zeros(1, dtype=np.float32)
    return audio.astype(np.float32), sr


def write_wav(path, audio, sr):
    import wave
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())


def stressed_preview(voice, text):
    """Тексеру үшін: түзетілген фонемаларды мәтін ретінде қайтарады."""
    out = []
    for sent in split_sentences(text):
        for ph in voice.phonemize(sent):
            out.append(''.join(fix_sentence(sent, ph)))
    return ' | '.join(out)
