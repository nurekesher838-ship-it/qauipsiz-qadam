/* Қауіпсіз қадам — «Қауіпсіз алаң» ойынының мазмұны.
   Ойыншы — ауысым шебері. Алаңның алты нүктесінде қауіпті жағдай пайда болады;
   оны уақыт біткенше дұрыс құралмен жою керек.
   hazards: st — нүкте, lvl — қай деңгейден бастап шығады, tool — дұрыс құрал,
   ic — белгіше, label — жағдай, rule — ереже. */
window.DATA = window.DATA || {};

(function () {
  'use strict';

  /* Адам бейнесі: (x, y) — табанның ортасы */
  function person(x, y, arms) {
    var s = '';
    s += '<rect x="' + (x - 13) + '" y="' + (y - 54) + '" width="11" height="54" rx="3" fill="#243b6b"/>';
    s += '<rect x="' + (x + 2) + '" y="' + (y - 54) + '" width="11" height="54" rx="3" fill="#243b6b"/>';
    s += '<rect x="' + (x - 16) + '" y="' + (y - 7) + '" width="15" height="7" rx="3" fill="#1b1b1b"/>';
    s += '<rect x="' + (x + 1) + '" y="' + (y - 7) + '" width="15" height="7" rx="3" fill="#1b1b1b"/>';
    s += '<rect x="' + (x - 17) + '" y="' + (y - 110) + '" width="34" height="60" rx="9" fill="#ff7a1a"/>';
    s += '<rect x="' + (x - 17) + '" y="' + (y - 84) + '" width="34" height="5" fill="#e6ff4d"/>';
    s += '<rect x="' + (x - 17) + '" y="' + (y - 68) + '" width="34" height="5" fill="#e6ff4d"/>';
    s += arms || ('<path d="M' + (x - 15) + ' ' + (y - 102) + 'L' + (x - 23) + ' ' + (y - 64) + 'M' + (x + 15) + ' ' + (y - 102) + 'L' + (x + 23) + ' ' + (y - 64) + '" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round" fill="none"/>');
    s += '<circle cx="' + x + '" cy="' + (y - 125) + '" r="15" fill="#f2c9a0"/>';
    s += '<path d="M' + (x - 17) + ' ' + (y - 127) + 'a17 17 0 0 1 34 0z" fill="#ffc21a"/>';
    s += '<rect x="' + (x - 20) + '" y="' + (y - 129) + '" width="40" height="5" rx="2" fill="#e0a000"/>';
    return s;
  }

  var scene =
    '<svg viewBox="0 0 900 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Байланыс нысанының жұмыс алаңы: тірек, электр қалқаны, оптика үстелі, кабельдік құдық, жөндеу орны, көлік">' +
    '<rect width="900" height="560" fill="#cfe6ff"/>' +
    '<ellipse cx="66" cy="44" rx="48" ry="15" fill="#fff"/><ellipse cx="100" cy="34" rx="32" ry="13" fill="#fff"/>' +
    /* ғимарат */
    '<rect x="300" y="44" width="600" height="258" fill="#eef2f7"/>' +
    '<rect x="290" y="30" width="610" height="18" fill="#8793a8"/>' +
    '<g fill="#bfe3ff" stroke="#8793a8" stroke-width="4"><rect x="770" y="72" width="90" height="62"/></g><path d="M815 72v62M770 103h90" stroke="#8793a8" stroke-width="3"/>' +
    /* жер */
    '<rect y="300" width="900" height="260" fill="#dfe3ea"/>' +
    '<path d="M0 300h900" stroke="#b8c2d3" stroke-width="5"/>' +
    '<path d="M0 392h900M0 478h900M300 300v260M600 300v260" stroke="#cfd5de" stroke-width="2"/>' +
    /* A: тірек пен монтер */
    '<path d="M96 88Q44 108 0 98M208 88Q256 104 300 92" fill="none" stroke="#2b2b2b" stroke-width="2.5"/>' +
    '<rect x="143" y="56" width="18" height="246" fill="#8a5a2b"/><rect x="143" y="56" width="5" height="246" fill="#a06c38"/>' +
    '<rect x="94" y="80" width="116" height="10" rx="3" fill="#6d4420"/>' +
    '<rect x="100" y="70" width="7" height="11" rx="2" fill="#dfe6f2"/><rect x="197" y="70" width="7" height="11" rx="2" fill="#dfe6f2"/>' +
    '<path d="M175 234L191 258L162 270M185 234L199 272L162 290" fill="none" stroke="#243b6b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="166" y="186" width="30" height="50" rx="8" fill="#ff7a1a"/><rect x="166" y="204" width="30" height="5" fill="#e6ff4d"/>' +
    '<path d="M170 196L156 174M192 196L162 152" stroke="#ff7a1a" stroke-width="8" stroke-linecap="round"/>' +
    '<circle cx="181" cy="172" r="12" fill="#f2c9a0"/><path d="M167 170a14 14 0 0 1 28 0z" fill="#ffc21a"/><rect x="164" y="168" width="34" height="4" rx="2" fill="#e0a000"/>' +
    /* B: электр қалқаны мен электромеханик */
    '<rect x="440" y="118" width="104" height="164" rx="6" fill="#4b5d7a"/>' +
    '<rect x="448" y="126" width="88" height="148" rx="3" fill="#dfe6f2"/>' +
    '<path d="M497 136l-17 28h11l-4 20 19-30h-11z" fill="#ffc21a" stroke="#c98a00" stroke-width="1.5"/>' +
    '<g fill="#243b6b"><rect x="456" y="200" width="11" height="24" rx="2"/><rect x="472" y="200" width="11" height="24" rx="2"/><rect x="488" y="200" width="11" height="24" rx="2"/><rect x="504" y="200" width="11" height="24" rx="2"/><rect x="520" y="200" width="11" height="24" rx="2"/></g>' +
    '<rect x="456" y="236" width="75" height="28" rx="3" fill="#b8c2d3"/><path d="M470 258l10-16" stroke="#c9283a" stroke-width="5" stroke-linecap="round"/>' +
    person(578, 340, '<path d="M563 238L548 262M593 238L601 276" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round" fill="none"/>') +
    /* C: оптика үстелі мен маман */
    person(826, 338) +
    '<rect x="700" y="250" width="184" height="11" rx="3" fill="#a57b4f"/>' +
    '<rect x="708" y="261" width="9" height="74" fill="#8a6540"/><rect x="866" y="261" width="9" height="74" fill="#8a6540"/>' +
    '<rect x="722" y="222" width="58" height="28" rx="4" fill="#ffc21a" stroke="#b98800" stroke-width="2"/><rect x="729" y="228" width="26" height="15" rx="2" fill="#10151f"/><circle cx="768" cy="236" r="4" fill="#2e9e5b"/>' +
    '<path d="M780 240c14-16 22 10 34-2s14 6 24 4" fill="none" stroke="#f4b400" stroke-width="4" stroke-linecap="round"/>' +
    /* D: кабельдік құдық */
    '<ellipse cx="62" cy="524" rx="42" ry="12" fill="#4b5563"/><ellipse cx="62" cy="522" rx="42" ry="12" fill="#6b7483"/><path d="M36 522h52M44 516h36M44 528h36" stroke="#4b5563" stroke-width="3"/>' +
    '<ellipse cx="178" cy="506" rx="64" ry="20" fill="#8a94a3"/><ellipse cx="178" cy="506" rx="56" ry="16" fill="#141a26"/>' +
    '<path d="M160 430v78M186 430v78" stroke="#b9772f" stroke-width="6" stroke-linecap="round"/><path d="M160 446h26M160 466h26M160 486h26" stroke="#b9772f" stroke-width="5"/>' +
    '<path d="M118 508a60 18 0 0 0 120 0" fill="none" stroke="#8a94a3" stroke-width="7"/>' +
    person(264, 532) +
    /* E: жөндеу орны */
    '<rect x="352" y="478" width="128" height="11" rx="3" fill="#8793a8"/><rect x="360" y="489" width="9" height="56" fill="#6b7483"/><rect x="463" y="489" width="9" height="56" fill="#6b7483"/>' +
    '<rect x="372" y="454" width="44" height="24" rx="4" fill="#c9283a"/><path d="M384 454v-7h20v7" fill="none" stroke="#3a3f4b" stroke-width="4"/>' +
    '<path d="M430 470h30l8-8h10v14h-48z" fill="#243b6b"/><rect x="476" y="465" width="18" height="4" fill="#7b8494"/>' +
    person(536, 536, '<path d="M521 434L500 462M551 434L559 472" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round" fill="none"/>') +
    /* F: көлік пен кабель барабаны */
    '<rect x="676" y="424" width="200" height="96" rx="10" fill="#f8fafc" stroke="#9aa3b2" stroke-width="2"/>' +
    '<rect x="676" y="478" width="200" height="14" fill="#0b4fb3"/>' +
    '<rect x="806" y="436" width="58" height="36" rx="5" fill="#9fd3ff"/>' +
    '<circle cx="716" cy="522" r="18" fill="#1b1b1b"/><circle cx="716" cy="522" r="7" fill="#9aa3b2"/>' +
    '<circle cx="836" cy="522" r="18" fill="#1b1b1b"/><circle cx="836" cy="522" r="7" fill="#9aa3b2"/>' +
    '<circle cx="640" cy="512" r="28" fill="#b9772f"/><circle cx="640" cy="512" r="19" fill="#1b1b1b"/><circle cx="640" cy="512" r="7" fill="#b9772f"/>' +
    '</svg>';

  DATA.game = {
    svg: scene,

    /* Құралдар: ойыншының қолындағы қорғаныш шаралары */
    tools: [
      { id: 'kaska', icon: 'p_helmet', name: 'Каска' },
      { id: 'beldik', icon: 'p_harness', name: 'Белдік' },
      { id: 'kozildirik', icon: 'p_goggles', name: 'Көзілдірік' },
      { id: 'qorshau', icon: 'p_fence', name: 'Қоршау' },
      { id: 'gaz', icon: 'p_gas', name: 'Газталдағыш' },
      { id: 'qulyp', icon: 't_lock', name: 'Құлып пен плакат' },
      { id: 'komek', icon: 'aid', name: 'Алғашқы көмек' },
      { id: 'ort', icon: 't_ext', name: 'Өрт сөндіргіш' },
      { id: 'toqta', icon: 't_stop', name: 'Жұмысты тоқтату' }
    ],

    /* Алаңдағы нүктелер: x, y — қауіп белгісінің орны (пайызбен);
       la — жазудың орны (top / bottom), al — туралануы (l / c / r) */
    stations: [
      { id: 'A', name: 'Тірек', x: 8.4, y: 33, la: 'top', al: 'l' },
      { id: 'B', name: 'Электр қалқаны', x: 41, y: 33, la: 'top', al: 'c' },
      { id: 'C', name: 'Оптика үстелі', x: 75.5, y: 31, la: 'top', al: 'c' },
      { id: 'D', name: 'Кабельдік құдық', x: 8.4, y: 69, la: 'bottom', al: 'l' },
      { id: 'E', name: 'Жөндеу орны', x: 46.5, y: 66, la: 'bottom', al: 'c' },
      { id: 'F', name: 'Көлік', x: 85, y: 61, la: 'bottom', al: 'r' }
    ],

    hazards: [
      { id: 'a_beldik', st: 'A', lvl: 1, tool: 'beldik', ic: 'height', label: 'Белдік бекітілмеген',
        rule: 'Биіктікте сақтандыру белдігі әрдайым тірекке бекітулі болуы тиіс: бекітілмеген белдік құлаудан қорғамайды.' },
      { id: 'a_toqta', st: 'A', lvl: 3, tool: 'toqta', ic: 'h_storm', label: 'Найзағай жақындады',
        rule: 'Найзағай мен 15 м/с-тан асатын жел кезінде биіктіктегі жұмыс тоқтатылады. Мұндайда ешбір ЖҚҚ көмектеспейді.' },

      { id: 'b_qulyp', st: 'B', lvl: 2, tool: 'qulyp', ic: 'h_switch', label: 'Ажыратқыш бұғатталмаған',
        rule: 'Сөндірілген ажыратқыш құлыппен бұғатталып, оған «Қоспа! Адамдар жұмыс істеп жатыр» плакаты ілінеді.' },
      { id: 'b_ort', st: 'B', lvl: 3, tool: 'ort', ic: 'fire', label: 'Қалқан жанып жатыр',
        rule: 'Кернеулі электр жабдығы көмірқышқылды немесе ұнтақты өрт сөндіргішпен сөндіріледі. Су құюға болмайды.' },

      { id: 'c_koz', st: 'C', lvl: 1, tool: 'kozildirik', ic: 'h_eye', label: 'Көзілдіріксіз талшық кесу',
        rule: 'Талшық сынығы көзге түсуі мүмкін. Оптикалық талшықпен жұмыста қорғаныш көзілдірігі міндетті.' },
      { id: 'c_komek', st: 'C', lvl: 2, tool: 'komek', ic: 'h_blood', label: 'Саусаққа талшық кірді',
        rule: 'Сынық алғашқы көмек қобдишасындағы пинцетпен алынып, жара өңделеді. Саусақты ауызға салуға болмайды.' },

      { id: 'd_qorshau', st: 'D', lvl: 1, tool: 'qorshau', ic: 'g_luk', label: 'Люк қоршалмаған',
        rule: 'Ашық люк дереу қоршалып, ескерту белгілері қойылады: жаяу жүргінші де, көлік те қауіпте.' },
      { id: 'd_gaz', st: 'D', lvl: 2, tool: 'gaz', ic: 'well', label: 'Құдық ауасы тексерілмеген',
        rule: 'Құдыққа түспес бұрын ауа газталдағышпен өлшенеді: қауіпті газдың иісі болмауы мүмкін.' },
      { id: 'd_toqta', st: 'D', lvl: 3, tool: 'toqta', ic: 'p_gas', label: 'Газ дабылы шырылдады',
        rule: 'Газталдағыш дабыл қақса, жұмыс дереу тоқтатылып, адамдар құдықтан шығарылады. Содан кейін құдық желдетіліп, ауа қайта өлшенеді.' },

      { id: 'e_kaska', st: 'E', lvl: 1, tool: 'kaska', ic: 'h_nohelmet', label: 'Каскасыз жұмысшы',
        rule: 'Жұмыс алаңында каска міндетті: ол басты соққыдан және биіктен түскен заттан қорғайды.' },
      { id: 'e_koz', st: 'E', lvl: 1, tool: 'kozildirik', ic: 'h_eye', label: 'Көзілдіріксіз бұрғылау',
        rule: 'Бұрғылау мен кесу кезінде ұшқын мен жаңқа ұшады — қорғаныш көзілдірігі міндетті.' },
      { id: 'e_komek', st: 'E', lvl: 2, tool: 'komek', ic: 'h_blood', label: 'Жұмысшы қолын кесіп алды',
        rule: 'Алдымен жара таза таңғышпен басылып, қан тоқтатылады. Қан қатты кетсе, 103 шақырылады.' },

      { id: 'f_qorshau', st: 'F', lvl: 1, tool: 'qorshau', ic: 'alert', label: 'Жол жиегі қоршалмаған',
        rule: 'Жол жиегіндегі жұмыс орны қоршалып, көлік қозғалысы жағынан ескерту белгілері қойылады.' },
      { id: 'f_kaska', st: 'F', lvl: 1, tool: 'kaska', ic: 'h_nohelmet', label: 'Жүк каскасыз түсірілуде',
        rule: 'Жүк тиеу-түсіру кезінде каска міндетті: кабель барабаны немесе жәшік құлап кетуі мүмкін.' },
      { id: 'f_ort', st: 'F', lvl: 3, tool: 'ort', ic: 'fire', label: 'Көлік қозғалтқышы тұтанды',
        rule: 'Жалын өрт сөндіргішпен, түбіне бағыттап сөндіріледі. Сөнбесе, көліктен алыстап, 101-ге хабарлау керек.' }
    ]
  };
})();
