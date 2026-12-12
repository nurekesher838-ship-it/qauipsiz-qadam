/* Қауіпсіз қадам — «Қауіпті тап» көріністері.
   Әр көрініс — 800x500 SVG сурет және қауіпті нүктелер тізімі (x, y, r). */
window.DATA = window.DATA || {};

(function () {
  'use strict';

  /* Адам бейнесі: (x, y) — табанның ортасы */
  function person(x, y, o) {
    o = o || {};
    var body = o.body || '#ff7a1a';
    var skin = '#f2c9a0';
    var s = '';
    s += '<rect x="' + (x - 13) + '" y="' + (y - 54) + '" width="11" height="54" rx="3" fill="#243b6b"/>';
    s += '<rect x="' + (x + 2) + '" y="' + (y - 54) + '" width="11" height="54" rx="3" fill="#243b6b"/>';
    s += '<rect x="' + (x - 16) + '" y="' + (y - 7) + '" width="15" height="7" rx="3" fill="#1b1b1b"/>';
    s += '<rect x="' + (x + 1) + '" y="' + (y - 7) + '" width="15" height="7" rx="3" fill="#1b1b1b"/>';
    s += '<rect x="' + (x - 17) + '" y="' + (y - 110) + '" width="34" height="60" rx="9" fill="' + body + '"/>';
    if (o.vest) {
      s += '<rect x="' + (x - 17) + '" y="' + (y - 84) + '" width="34" height="5" fill="#e6ff4d"/>';
      s += '<rect x="' + (x - 17) + '" y="' + (y - 68) + '" width="34" height="5" fill="#e6ff4d"/>';
    }
    s += o.arms || ('<path d="M' + (x - 15) + ' ' + (y - 102) + 'L' + (x - 23) + ' ' + (y - 64) + 'M' + (x + 15) + ' ' + (y - 102) + 'L' + (x + 23) + ' ' + (y - 64) + '" stroke="' + body + '" stroke-width="9" stroke-linecap="round" fill="none"/>');
    s += '<circle cx="' + x + '" cy="' + (y - 125) + '" r="15" fill="' + skin + '"/>';
    if (o.helmet) {
      s += '<path d="M' + (x - 17) + ' ' + (y - 127) + 'a17 17 0 0 1 34 0z" fill="#ffc21a"/>';
      s += '<rect x="' + (x - 20) + '" y="' + (y - 129) + '" width="40" height="5" rx="2" fill="#e0a000"/>';
    } else if (o.cap) {
      s += '<path d="M' + (x - 15) + ' ' + (y - 128) + 'a15 15 0 0 1 30 0z" fill="#243b6b"/>';
      s += '<rect x="' + (x + 6) + '" y="' + (y - 131) + '" width="16" height="4" rx="2" fill="#243b6b"/>';
    } else {
      s += '<path d="M' + (x - 15) + ' ' + (y - 127) + 'a15 15 0 0 1 30 0q-15 -9 -30 0z" fill="#3b2a1a"/>';
    }
    return s;
  }

  /* ================= 1. КАБЕЛЬДІК ҚҰДЫҚ ================= */
  var well =
    '<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Көше бойындағы кабельдік құдық жанындағы жұмыс орны">' +
    '<rect width="800" height="500" fill="#cfe6ff"/>' +
    '<g fill="#b3c6e0"><rect x="0" y="70" width="150" height="130"/><rect x="170" y="40" width="120" height="160"/><rect x="310" y="95" width="170" height="105"/><rect x="500" y="55" width="110" height="145"/><rect x="630" y="85" width="170" height="115"/></g>' +
    '<g fill="#e6f0fb"><rect x="190" y="60" width="18" height="22"/><rect x="222" y="60" width="18" height="22"/><rect x="254" y="60" width="18" height="22"/><rect x="190" y="100" width="18" height="22"/><rect x="222" y="100" width="18" height="22"/><rect x="254" y="100" width="18" height="22"/><rect x="520" y="78" width="18" height="22"/><rect x="556" y="78" width="18" height="22"/><rect x="520" y="118" width="18" height="22"/><rect x="556" y="118" width="18" height="22"/><rect x="340" y="115" width="24" height="20"/><rect x="384" y="115" width="24" height="20"/><rect x="428" y="115" width="24" height="20"/><rect x="660" y="108" width="24" height="20"/><rect x="710" y="108" width="24" height="20"/></g>' +
    '<rect x="0" y="200" width="800" height="92" fill="#6b7280"/>' +
    '<path d="M0 246h800" stroke="#fff" stroke-width="4" stroke-dasharray="34 26"/>' +
    '<rect x="0" y="288" width="800" height="8" fill="#9aa3b2"/>' +
    '<rect x="0" y="296" width="800" height="204" fill="#dfe3ea"/>' +
    '<path d="M0 360h800M0 430h800M120 296v204M300 296v204M520 296v204M700 296v204" stroke="#cfd5de" stroke-width="2"/>' +
    /* фургон */
    '<rect x="20" y="172" width="175" height="96" rx="10" fill="#f8fafc" stroke="#9aa3b2" stroke-width="2"/>' +
    '<rect x="20" y="226" width="175" height="14" fill="#0b4fb3"/>' +
    '<rect x="132" y="184" width="52" height="36" rx="5" fill="#9fd3ff"/>' +
    '<circle cx="58" cy="270" r="17" fill="#1b1b1b"/><circle cx="58" cy="270" r="7" fill="#9aa3b2"/>' +
    '<circle cx="158" cy="270" r="17" fill="#1b1b1b"/><circle cx="158" cy="270" r="7" fill="#9aa3b2"/>' +
    /* өтіп бара жатқан көлік */
    '<path d="M590 256v-22l24-4 16-22h62l20 22 28 4v22z" fill="#d94343"/>' +
    '<path d="M634 228l11-15h44l13 15z" fill="#bfe3ff"/>' +
    '<circle cx="626" cy="258" r="13" fill="#1b1b1b"/><circle cx="712" cy="258" r="13" fill="#1b1b1b"/>' +
    '<path d="M560 236h20M552 248h24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
    /* жүргізуші (темекі шегіп тұр) */
    person(128, 424, { body: '#3b6fb6', cap: true }) +
    '<rect x="143" y="304" width="17" height="4" rx="1" fill="#fff"/><rect x="157" y="304" width="4" height="4" fill="#ff5a1f"/>' +
    '<path d="M163 300c6-6-4-10 3-17s-2-9 4-15" fill="none" stroke="#8b95a5" stroke-width="3" stroke-linecap="round"/>' +
    /* газталдағыш пен құрал жәшігі */
    '<rect x="160" y="438" width="36" height="52" rx="6" fill="#ffc21a" stroke="#b98800" stroke-width="2"/>' +
    '<rect x="165" y="444" width="26" height="17" rx="2" fill="#10151f"/>' +
    '<text x="178" y="457" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#77808f" text-anchor="middle">OFF</text>' +
    '<circle cx="171" cy="472" r="3.500" fill="#5b616b"/><circle cx="185" cy="472" r="3.500" fill="#5b616b"/>' +
    '<rect x="212" y="446" width="76" height="36" rx="4" fill="#c9283a"/><rect x="212" y="446" width="76" height="9" rx="4" fill="#9d1c2b"/>' +
    '<path d="M236 446v-8h28v8" fill="none" stroke="#3a3f4b" stroke-width="4"/>' +
    /* люк қақпағы */
    '<ellipse cx="282" cy="412" rx="46" ry="14" fill="#4b5563"/><ellipse cx="282" cy="410" rx="46" ry="14" fill="#6b7483"/>' +
    '<path d="M252 410h60M262 403h40M262 417h40" stroke="#4b5563" stroke-width="3"/>' +
    /* құдық */
    '<ellipse cx="400" cy="410" rx="70" ry="22" fill="#8a94a3"/>' +
    '<ellipse cx="400" cy="410" rx="62" ry="18" fill="#141a26"/>' +
    /* саты (бір баспалдағы сынық) */
    '<path d="M366 316v96M392 316v96" stroke="#b9772f" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M366 332h26M366 372h26M366 392h26" stroke="#b9772f" stroke-width="5"/>' +
    '<path d="M366 351l10 8M392 351l-7-6" stroke="#b9772f" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M377 361l3 5M384 343l-3-5" stroke="#7a4a17" stroke-width="2" stroke-linecap="round"/>' +
    /* құдықтағы жұмысшы (каскасыз) */
    '<rect x="421" y="360" width="36" height="52" rx="9" fill="#ff7a1a"/>' +
    '<rect x="421" y="382" width="36" height="5" fill="#e6ff4d"/>' +
    '<path d="M424 370l-16 30M455 370l18 34" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="439" cy="343" r="15" fill="#f2c9a0"/>' +
    '<path d="M424 341a15 15 0 0 1 30 0q-15 -9 -30 0z" fill="#3b2a1a"/>' +
    '<path d="M335 412a65 20 0 0 0 130 0" fill="none" stroke="#8a94a3" stroke-width="8"/>' +
    /* бақылаушы (телефонға қарап тұр) */
    person(585, 446, { vest: true, helmet: true, arms: '<path d="M570 344L562 384M600 344L614 366L606 338" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' }) +
    '<rect x="601" y="318" width="14" height="24" rx="3" fill="#10151f"/><rect x="603" y="321" width="10" height="17" rx="1" fill="#7cc4ff"/>' +
    /* орнатылмаған қоршау мен конустар */
    '<g transform="rotate(-6 705 462)"><rect x="632" y="452" width="150" height="16" rx="3" fill="#fff" stroke="#9aa3b2"/>' +
    '<path d="M640 452l-10 16h18l10-16zM676 452l-10 16h18l10-16zM712 452l-10 16h18l10-16zM748 452l-10 16h18l10-16z" fill="#e53935"/>' +
    '<rect x="640" y="470" width="150" height="14" rx="3" fill="#fff" stroke="#9aa3b2"/>' +
    '<path d="M650 470l-9 14h18l9-14zM686 470l-9 14h18l9-14zM722 470l-9 14h18l9-14zM758 470l-9 14h18l9-14z" fill="#e53935"/></g>' +
    '<path d="M730 382l-17 46h34z" fill="#ff7a1a"/><path d="M724 400h12l3 9h-18z" fill="#fff"/>' +
    '<path d="M730 368l-17 46h34z" fill="#ff8a33"/><path d="M724 386h12l3 9h-18z" fill="#fff"/>' +
    '<rect x="706" y="426" width="48" height="7" rx="3" fill="#c2410c"/>' +
    '</svg>';

  /* ================= 2. ТІРЕКТЕГІ ЖҰМЫС ================= */
  var pole =
    '<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Байланыс тірегіндегі биіктіктегі жұмыс">' +
    '<rect width="800" height="500" fill="#d7ecff"/>' +
    '<ellipse cx="150" cy="80" rx="60" ry="20" fill="#fff"/><ellipse cx="195" cy="68" rx="42" ry="18" fill="#fff"/>' +
    '<path d="M0 420Q200 380 420 410T800 400V500H0z" fill="#a5cf7c"/>' +
    '<rect x="0" y="420" width="800" height="80" fill="#8fbf6a"/>' +
    /* үй мен ағаш */
    '<rect x="40" y="330" width="130" height="90" fill="#f3e3c3"/><path d="M28 334l77-58 77 58z" fill="#b5532b"/>' +
    '<rect x="62" y="356" width="30" height="30" fill="#9fd3ff"/><rect x="118" y="362" width="30" height="58" fill="#8a5a2b"/>' +
    '<rect x="226" y="372" width="12" height="50" fill="#7a5230"/><circle cx="232" cy="350" r="34" fill="#5fa04e"/>' +
    /* найзағайлы бұлт */
    '<g fill="#59647a"><ellipse cx="640" cy="92" rx="72" ry="30"/><ellipse cx="690" cy="76" rx="56" ry="30"/><ellipse cx="600" cy="74" rx="46" ry="26"/><ellipse cx="720" cy="100" rx="46" ry="22"/></g>' +
    '<path d="M662 108l-26 46h20l-16 44 44-58h-22l16-32z" fill="#ffd400" stroke="#c99a00" stroke-width="2"/>' +
    '<path d="M590 130l-8 20M612 136l-8 20M706 128l-8 20M730 134l-8 20M748 122l-8 20" stroke="#59647a" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M500 150h46M486 166h34M520 182h40" stroke="#9db4cc" stroke-width="3" stroke-linecap="round"/>' +
    /* сымдар */
    '<path d="M332 84Q160 132 0 104M462 84Q640 132 800 104M332 90Q160 150 0 124M462 90Q640 150 800 124" fill="none" stroke="#2b2b2b" stroke-width="2.500"/>' +
    /* тірек */
    '<rect x="386" y="50" width="22" height="372" fill="#8a5a2b"/>' +
    '<rect x="386" y="50" width="6" height="372" fill="#a06c38"/>' +
    '<rect x="328" y="78" width="138" height="11" rx="3" fill="#6d4420"/>' +
    '<rect x="334" y="68" width="8" height="12" rx="2" fill="#dfe6f2"/><rect x="452" y="68" width="8" height="12" rx="2" fill="#dfe6f2"/>' +
    /* тірек түбіндегі шірік пен жарық */
    '<path d="M386 372q10 8 22 0v50h-22z" fill="#5b3a17"/>' +
    '<path d="M394 356l8 14-9 12 10 14-7 12 4 12" fill="none" stroke="#1f1206" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M401 384l8 4M394 404l-8 5" stroke="#1f1206" stroke-width="3" stroke-linecap="round"/>' +
    /* кірпішке қойылған саты */
    '<g transform="translate(552 398) rotate(-48.400)"><rect x="-11" y="-190" width="5" height="190" fill="#aeb6c2"/><rect x="6" y="-190" width="5" height="190" fill="#aeb6c2"/>' +
    '<path d="M-9 -20h18M-9 -45h18M-9 -70h18M-9 -95h18M-9 -120h18M-9 -145h18M-9 -170h18" stroke="#8d96a4" stroke-width="4"/></g>' +
    '<rect x="526" y="409" width="26" height="12" fill="#b5532b" stroke="#7d3618"/><rect x="553" y="409" width="26" height="12" fill="#c4603a" stroke="#7d3618"/>' +
    '<rect x="538" y="398" width="26" height="11" fill="#c4603a" stroke="#7d3618" transform="rotate(-7 551 403)"/>' +
    /* тіректегі монтер */
    '<path d="M427 218L447 246L410 262M439 218L455 262L410 286" fill="none" stroke="#243b6b" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M410 258l-6 8M410 282l-6 8" stroke="#555" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="416" y="164" width="34" height="56" rx="9" fill="#ff7a1a"/>' +
    '<rect x="416" y="184" width="34" height="5" fill="#e6ff4d"/>' +
    '<path d="M420 174L402 150M446 174L412 128" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="433" cy="148" r="14" fill="#f2c9a0"/>' +
    '<path d="M417 146a16 16 0 0 1 32 0z" fill="#ffc21a"/><rect x="414" y="144" width="38" height="5" rx="2" fill="#e0a000"/>' +
    /* бекітілмеген сақтандыру белдігі */
    '<rect x="414" y="204" width="38" height="9" rx="3" fill="#1f2937"/>' +
    '<path d="M450 209q30 8 22 50" fill="none" stroke="#f4b400" stroke-width="5" stroke-linecap="round"/>' +
    '<ellipse cx="472" cy="270" rx="7" ry="11" fill="none" stroke="#7b8494" stroke-width="4"/>' +
    /* құлап бара жатқан кілт */
    '<g transform="rotate(32 345 215)"><rect x="341" y="200" width="8" height="34" rx="3" fill="#7b8494"/><circle cx="345" cy="198" r="9" fill="#7b8494"/><circle cx="345" cy="195" r="4" fill="#d7ecff"/></g>' +
    '<path d="M356 170v18M368 176v14M344 174v12" stroke="#7b8494" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
    /* төмендегі серіктес (каскасыз, тірек астында) */
    person(330, 422, { vest: true, arms: '<path d="M315 320L303 356M345 320L360 296" stroke="#ff7a1a" stroke-width="9" stroke-linecap="round" fill="none"/>' }) +
    '</svg>';

  /* ================= 3. КЕҢСЕ ================= */
  var office =
    '<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Кеңсе бөлмесі">' +
    '<rect width="800" height="360" fill="#e9eef6"/>' +
    '<rect y="360" width="800" height="140" fill="#cdb892"/>' +
    '<rect y="354" width="800" height="8" fill="#b8c2d3"/>' +
    '<path d="M0 410h800M0 460h800" stroke="#bfa97f" stroke-width="2"/>' +
    /* есік және «ШЫҒУ» белгісі */
    '<rect x="44" y="104" width="112" height="256" fill="#6b4f35"/>' +
    '<rect x="52" y="112" width="96" height="248" fill="#8f6b48"/>' +
    '<circle cx="136" cy="240" r="5" fill="#e0c060"/>' +
    '<rect x="52" y="62" width="96" height="32" rx="5" fill="#17865f"/>' +
    '<text x="100" y="84" font-family="Arial, sans-serif" font-size="17" font-weight="700" fill="#fff" text-anchor="middle">ШЫҒУ</text>' +
    /* есікті бөгеп тұрған қораптар */
    '<rect x="36" y="286" width="72" height="76" fill="#c9a26b" stroke="#8d6c3d" stroke-width="2"/><path d="M36 300h72M72 286v14" stroke="#8d6c3d" stroke-width="2"/>' +
    '<rect x="108" y="304" width="66" height="58" fill="#d4b07a" stroke="#8d6c3d" stroke-width="2"/><path d="M108 316h66M141 304v12" stroke="#8d6c3d" stroke-width="2"/>' +
    '<rect x="62" y="232" width="64" height="54" fill="#d4b07a" stroke="#8d6c3d" stroke-width="2"/><path d="M62 245h64M94 232v13" stroke="#8d6c3d" stroke-width="2"/>' +
    /* шкаф, үстінде шетіне шығып тұрған ауыр қорап */
    '<rect x="204" y="152" width="84" height="208" fill="#b8c2d3" stroke="#8793a8" stroke-width="2"/>' +
    '<path d="M246 152v208M204 256h84" stroke="#8793a8" stroke-width="2"/>' +
    '<rect x="236" y="198" width="5" height="18" rx="2" fill="#6b7483"/><rect x="251" y="198" width="5" height="18" rx="2" fill="#6b7483"/>' +
    '<g transform="rotate(-9 215 130)"><rect x="170" y="106" width="88" height="48" fill="#c9a26b" stroke="#8d6c3d" stroke-width="2"/><path d="M170 120h88M214 106v14" stroke="#8d6c3d" stroke-width="2"/>' +
    '<text x="214" y="144" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#7a5a2c" text-anchor="middle">25 кг</text></g>' +
    /* үстел мен монитор */
    '<rect x="320" y="268" width="236" height="13" rx="3" fill="#a57b4f"/>' +
    '<rect x="328" y="281" width="11" height="80" fill="#8a6540"/><rect x="537" y="281" width="11" height="80" fill="#8a6540"/>' +
    '<rect x="392" y="190" width="96" height="62" rx="5" fill="#1f2937"/><rect x="398" y="196" width="84" height="50" fill="#5aa7f0"/>' +
    '<rect x="434" y="252" width="12" height="12" fill="#1f2937"/><rect x="418" y="262" width="44" height="6" rx="2" fill="#1f2937"/>' +
    '<rect x="352" y="258" width="34" height="10" rx="2" fill="#fff" stroke="#b8c2d3"/>' +
    /* шамадан тыс жүктелген ұзартқыш */
    '<path d="M366 392C360 340 352 300 368 281M384 392C392 340 420 310 430 281M402 392C410 350 470 320 478 281M420 392C440 350 500 330 520 281" fill="none" stroke="#2b2b2b" stroke-width="3"/>' +
    '<rect x="350" y="392" width="98" height="18" rx="5" fill="#f8fafc" stroke="#8793a8" stroke-width="2"/>' +
    '<rect x="359" y="384" width="14" height="12" rx="2" fill="#2b2b2b"/><rect x="377" y="384" width="14" height="12" rx="2" fill="#2b2b2b"/><rect x="395" y="384" width="14" height="12" rx="2" fill="#2b2b2b"/><rect x="413" y="384" width="14" height="12" rx="2" fill="#2b2b2b"/><rect x="431" y="384" width="14" height="12" rx="2" fill="#2b2b2b"/>' +
    '<path d="M452 372l5 10 11-3-7 9 9 7-11 1 1 11-8-8-9 7 3-11-10-4 10-4-3-11 9 6z" fill="#ffd400" stroke="#e08e00" stroke-width="1.500"/>' +
    '<path d="M462 366c6-8-4-12 3-20" fill="none" stroke="#8b95a5" stroke-width="3" stroke-linecap="round"/>' +
    /* жүйелік блок, үстінде кофе */
    '<rect x="576" y="286" width="46" height="76" rx="4" fill="#3a4252"/><rect x="583" y="296" width="32" height="6" rx="2" fill="#5b6578"/><circle cx="599" cy="318" r="4" fill="#6bff8f"/>' +
    '<path d="M590 268h18v14a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4z" fill="#fff" stroke="#8793a8" stroke-width="2"/>' +
    '<path d="M608 272h4a4 4 0 0 1 0 8h-4" fill="none" stroke="#8793a8" stroke-width="2"/>' +
    '<path d="M595 262c-3-5 3-6 0-11M603 262c-3-5 3-6 0-11" fill="none" stroke="#8b95a5" stroke-width="2" stroke-linecap="round"/>' +
    /* терезе мен перде */
    '<rect x="636" y="76" width="118" height="150" fill="#bfe3ff" stroke="#8793a8" stroke-width="5"/><path d="M695 76v150M636 150h118" stroke="#8793a8" stroke-width="4"/>' +
    '<path d="M744 64h50v240q-12 8-25 0t-25 0z" fill="#e58a5a"/><path d="M757 64v238M770 64v242M783 64v238" stroke="#c96d40" stroke-width="2"/>' +
    '<rect x="626" y="60" width="174" height="7" rx="3" fill="#6b7483"/>' +
    /* жылытқыш пен қағаз */
    '<rect x="694" y="296" width="76" height="62" rx="6" fill="#d8dde6" stroke="#8793a8" stroke-width="2"/>' +
    '<path d="M706 300v54M718 300v54M730 300v54M742 300v54M754 300v54" stroke="#8793a8" stroke-width="3"/>' +
    '<rect x="700" y="356" width="8" height="6" fill="#3a4252"/><rect x="756" y="356" width="8" height="6" fill="#3a4252"/>' +
    '<path d="M704 290c-4-6 4-8 0-14M722 290c-4-6 4-8 0-14M740 290c-4-6 4-8 0-14" fill="none" stroke="#ff5a1f" stroke-width="3" stroke-linecap="round"/>' +
    '<g stroke="#b8c2d3" fill="#fff"><rect x="646" y="344" width="44" height="6"/><rect x="649" y="338" width="44" height="6"/><rect x="645" y="332" width="44" height="6"/><rect x="648" y="326" width="44" height="6"/><rect x="646" y="350" width="44" height="6"/></g>' +
    /* еден арқылы өтетін сым */
    '<path d="M448 402C500 470 548 452 572 446S596 420 606 428S620 458 668 462S760 470 800 452" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round"/>' +
    '</svg>';

  DATA.hazards = [
    {
      id: 'well', icon: 'well', time: 90,
      title: 'Кабельдік құдық',
      sub: 'Көше бойындағы құдық жанындағы бригада. Алты қауіпті табыңыз.',
      svg: well,
      spots: [
        { x: 143, y: 300, r: 28, t: 'Ашық люктің жанында темекі шегу',
          why: 'Құдықтан жанғыш газ шығуы мүмкін. Люктің жанында темекі шегуге, от жағуға тыйым салынады.' },
        { x: 178, y: 462, r: 28, t: 'Газталдағыш өшірулі жатыр',
          why: 'Құдыққа түспес бұрын ауа газталдағышпен өлшенеді, ал аспап жұмыс біткенше қосулы тұрады.' },
        { x: 379, y: 352, r: 24, t: 'Сатының баспалдағы сынған',
          why: 'Ақауы бар сатыны қолдануға болмайды: ол салмақ түскенде сынып, адам құдыққа құлайды.' },
        { x: 439, y: 340, r: 24, t: 'Жұмысшы каскасыз және сақтандыру арқанысыз',
          why: 'Құдыққа каска киіп, сақтандыру белдігі мен арқанын тағып түседі — қажет болса, арқанмен шығарып алу үшін.' },
        { x: 606, y: 334, r: 28, t: 'Бақылаушы телефонға алаңдап тұр',
          why: 'Бақылаушы құдықтағы жұмысшыны бір сәтке де көзден таса қылмауы тиіс.' },
        { x: 712, y: 452, r: 40, t: 'Қоршау мен конустар орнатылмаған',
          why: 'Ашық люк қоршалып, ескерту белгілері қойылуы керек — жаяу жүргінші де, көлік те қауіпте.' }
      ]
    },
    {
      id: 'pole', icon: 'height', time: 90,
      title: 'Тіректегі жұмыс',
      sub: 'Монтер тірек басында жұмыс істеп жатыр. Алты қауіпті табыңыз.',
      svg: pole,
      spots: [
        { x: 655, y: 120, r: 48, t: 'Найзағай мен қатты жел',
          why: 'Найзағай, 15 м/с және одан жоғары жел кезінде биіктіктегі жұмыс тоқтатылады.' },
        { x: 465, y: 250, r: 26, t: 'Сақтандыру белдігі бекітілмеген',
          why: 'Белдік киілген, бірақ тірекке бекітілмеген. Бекітілмеген белдік құлаудан қорғамайды.' },
        { x: 348, y: 208, r: 26, t: 'Құрал биіктен құлап барады',
          why: 'Құрал бауға бекітіледі немесе сөмкеде сақталады. Биіктен түскен кілт ауыр жарақат салады.' },
        { x: 330, y: 298, r: 26, t: 'Тірек астында каскасыз адам тұр',
          why: 'Жұмыс орнының асты — қауіпті аймақ: онда тұруға болмайды, ал каскасыз жүруге мүлдем тыйым салынады.' },
        { x: 397, y: 390, r: 28, t: 'Тіректің түбі шіріген, жарылған',
          why: 'Сенімсіз тірекке шығуға болмайды: ол адаммен бірге құлайды. Жұмыс автомұнарадан орындалады.' },
        { x: 552, y: 408, r: 30, t: 'Саты кірпіштің үстіне қойылған',
          why: 'Саты тек тегіс, берік негізге қойылады. Кірпіш пен жәшік сырғып кетеді.' }
      ]
    },
    {
      id: 'office', icon: 'fire', time: 90,
      title: 'Кеңсе бөлмесі',
      sub: 'Қарапайым кеңсе. Мұнда да алты қауіп жасырынған.',
      svg: office,
      spots: [
        { x: 104, y: 300, r: 44, t: 'Эвакуациялық шығу жолы бөгелген',
          why: 'Шығу жолына зат қоюға болмайды: өрт кезінде әр секунд қымбат.' },
        { x: 212, y: 132, r: 36, t: 'Шкаф үстіндегі ауыр қорап шетіне шығып тұр',
          why: 'Ауыр заттар төменгі сөрелерде сақталады. Биіктен түскен 25 келілік қорап өлімге әкелуі мүмкін.' },
        { x: 404, y: 392, r: 36, t: 'Ұзартқыш шамадан тыс жүктелген',
          why: 'Бір ұзартқышқа көп аспап қосу сымды қыздырып, ұшқын мен өртке әкеледі.' },
        { x: 600, y: 272, r: 26, t: 'Жүйелік блок үстінде сусын тұр',
          why: 'Төгілген сұйықтық қысқа тұйықталу тудырады. Сусынды электр жабдығының үстіне қоюға болмайды.' },
        { x: 600, y: 440, r: 28, t: 'Сым еденде, жүретін жолда жатыр',
          why: 'Сымға сүрініп құлау — кеңседегі ең жиі жарақат. Сымдар қорапқа салынады немесе қабырға бойымен өткізіледі.' },
        { x: 738, y: 300, r: 38, t: 'Жылытқыш перде мен қағаздың қасында',
          why: 'Жылытқыш жанғыш заттардан кемінде бір метр қашық тұруы керек және қараусыз қалдырылмайды.' }
      ]
    }
  ];
})();
