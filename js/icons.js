/* AMAN QADAM — SVG белгішелер жинағы (ЖИ көмегімен салынған) */
(function () {
  'use strict';

  function line(body) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  function art(body) {
    return '<svg viewBox="0 0 48 48" aria-hidden="true">' + body + '</svg>';
  }

  var I = {};

  /* ---------- Интерфейс белгішелері (24x24, сызықтық) ---------- */
  I.home = line('<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>');
  I.route = line('<circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="6" r="2.500"/><path d="M8.500 18H14a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h5.500" transform="translate(0 2) scale(1 .8)"/>');
  I.target = line('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/>');
  I.book = line('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 0 2 2h13" transform="translate(0 -2)"/><path d="M9 8h6M9 12h4"/>');
  I.trophy = line('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/><path d="M12 14v4M8 21h8M9 18h6"/>');
  I.sun = line('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>');
  I.moon = line('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>');
  I.star = line('<path d="m12 3 2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z"/>');
  I.check = line('<path d="m5 12.500 4.500 4.500L19 7.500"/>');
  I.cross = line('<path d="M6 6l12 12M18 6 6 18"/>');
  I.arrow = line('<path d="M5 12h14M13 6l6 6-6 6"/>');
  I.back = line('<path d="M19 12H5M11 6l-6 6 6 6"/>');
  I.clock = line('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>');
  I.shield = line('<path d="M12 3 4 6v6c0 5 3.400 8.200 8 10 4.600-1.800 8-5 8-10V6z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>');
  I.alert = line('<path d="M12 3 2 20h20z"/><path d="M12 10v5M12 17.500v.500"/>');
  I.refresh = line('<path d="M20 11a8 8 0 0 0-14.500-4M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.500 4M20 20v-4h-4"/>');
  I.print = line('<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>');
  I.phone = line('<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>');
  I.search = line('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>');
  I.bulb = line('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.500c.800.800 1 1.500 1 2.500h6c0-1 .200-1.700 1-2.500A6 6 0 0 0 12 3z"/>');
  I.cert = line('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 9h10M7 12.500h6"/><circle cx="16.500" cy="17" r="2.500"/><path d="m15 19-.500 3 2-1 2 1-.500-3"/>');
  I.eye = line('<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
  I.cards = line('<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/>');
  I.list = line('<path d="M8 6h13M8 12h13M8 18h13M3.500 6h.010M3.500 12h.010M3.500 18h.010"/>');

  /* ---------- Тақырып белгішелері (48x48, түрлі түсті) ---------- */
  I.height = art('<rect x="21" y="4" width="6" height="40" rx="2" fill="#8a5a2b"/><rect x="10" y="9" width="28" height="4" rx="2" fill="#6d4420"/><path d="M4 17c6-5 12-5 12-5M44 17c-6-5-12-5-12-5" fill="none" stroke="#333" stroke-width="1.500"/><circle cx="33" cy="23" r="4" fill="#f2c9a0"/><path d="M28.500 22a4.500 4.500 0 0 1 9 0z" fill="#ffc21a"/><path d="M29 28h8v9h-8z" fill="#f4772e"/><path d="M27 30h-3M30 37v5M36 37v5" stroke="#243b6b" stroke-width="2.500" stroke-linecap="round"/><path d="M27 33h10" stroke="#ffe27a" stroke-width="1.500"/>');
  I.well = art('<rect x="2" y="26" width="44" height="18" rx="3" fill="#8d99ae"/><ellipse cx="24" cy="30" rx="15" ry="5.500" fill="#1b2233"/><path d="M19 12v20M29 12v20M19 16h10M19 21h10M19 26h10" stroke="#f4772e" stroke-width="2.500" stroke-linecap="round"/><path d="M36 8c2 2 0 4 2 6M41 6c2 2 0 4 2 6" fill="none" stroke="#6bbf59" stroke-width="2" stroke-linecap="round"/>');
  I.electric = art('<rect x="8" y="4" width="32" height="40" rx="4" fill="#4b5d7a"/><rect x="12" y="8" width="24" height="32" rx="2" fill="#dfe6f2"/><path d="M26 11 17 26h6l-2 11 10-16h-6z" fill="#ffc21a" stroke="#c98a00" stroke-width="1"/>');
  I.fiber = art('<path d="M6 34c8 0 8-18 18-18s8 14 18 14" fill="none" stroke="#f4b400" stroke-width="5" stroke-linecap="round"/><path d="M6 34c8 0 8-18 18-18s8 14 18 14" fill="none" stroke="#fff3c4" stroke-width="1.500" stroke-linecap="round"/><circle cx="42" cy="30" r="3" fill="#e53935"/><path d="M42 22v-4M47 25l2.500-2.500M36.500 24.500 34 22" stroke="#e53935" stroke-width="2" stroke-linecap="round" transform="translate(-2 0)"/>');
  I.fire = art('<path d="M24 3c2 8 11 11 11 22a11 11 0 0 1-22 0c0-5 3-8 5-11 1 3 2 4 4 5 0-6 0-10 2-16z" fill="#f4511e"/><path d="M24 22c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 .700 1.500 1.200 2 2 2.500 0-2.500-.500-4 0-6.500z" fill="#ffc21a"/>');
  I.aid = art('<rect x="5" y="11" width="38" height="30" rx="5" fill="#e53935"/><path d="M17 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" fill="none" stroke="#b71c1c" stroke-width="3"/><path d="M24 17v18M15 26h18" stroke="#fff" stroke-width="6" stroke-linecap="round"/>');

  /* ---------- ЖҚҚ белгішелері (48x48) ---------- */
  I.p_helmet = art('<path d="M7 30a17 17 0 0 1 34 0z" fill="#ffc21a"/><path d="M20 14h8v16h-8z" fill="#f4a300"/><rect x="4" y="29" width="40" height="6" rx="3" fill="#e08e00"/>');
  I.p_harness = art('<path d="M16 6 24 22l8-16" fill="none" stroke="#f4772e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="22" width="26" height="6" rx="3" fill="#243b6b"/><path d="M16 28v12M32 28v12" stroke="#f4772e" stroke-width="4" stroke-linecap="round"/><path d="M37 25c6 0 6 8 2 12" fill="none" stroke="#6b7280" stroke-width="2.500"/><rect x="35" y="36" width="7" height="8" rx="3.500" fill="none" stroke="#9aa3b2" stroke-width="2.500"/>');
  I.p_dgloves = art('<path d="M14 44V24l-5-7a3 3 0 0 1 5-3l3 4V8a3 3 0 0 1 6 0V6a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v19c0 3-1 5-1 8v8z" fill="#f4772e"/><rect x="14" y="38" width="20" height="6" fill="#c2410c"/><path d="m25 16-5 9h4l-1 7 6-10h-4z" fill="#ffe27a"/>');
  I.p_gloves = art('<path d="M14 44V24l-5-7a3 3 0 0 1 5-3l3 4V8a3 3 0 0 1 6 0V6a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v19c0 3-1 5-1 8v8z" fill="#c9b79c"/><rect x="14" y="38" width="20" height="6" fill="#8d7b61"/><path d="M19 20v10M25 18v12M31 20v10" stroke="#a8967a" stroke-width="1.500"/>');
  I.p_goggles = art('<rect x="3" y="16" width="42" height="17" rx="8.500" fill="#243b6b"/><rect x="7" y="19.500" width="15" height="10" rx="5" fill="#9fd3ff"/><rect x="26" y="19.500" width="15" height="10" rx="5" fill="#9fd3ff"/><path d="M9 22.500l4-1.500M28 22.500l4-1.500" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>');
  I.p_vest = art('<path d="M15 5c0 6 4 9 9 9s9-3 9-9l7 4v33H8V9z" fill="#ff7a1a"/><path d="M24 14v28" stroke="#c2410c" stroke-width="1.500"/><path d="M8 24h32M8 32h32" stroke="#e6ff4d" stroke-width="4"/>');
  I.p_boots = art('<path d="M14 5h13v22l12 5a5 5 0 0 1 3 4.500V40H14z" fill="#6d4420"/><rect x="12" y="38" width="32" height="5" rx="2" fill="#2b2b2b"/><path d="M27 12h-6M27 18h-6M27 24h-6" stroke="#f4c27a" stroke-width="2" stroke-linecap="round"/><path d="M33 30c4 1 8 2 9 7H33z" fill="#8a8f98"/>');
  I.p_gas = art('<rect x="11" y="6" width="26" height="38" rx="5" fill="#ffc21a"/><rect x="15" y="10" width="18" height="12" rx="2" fill="#1b2233"/><path d="M18 18l3-4 3 3 3-5 3 6" fill="none" stroke="#6bff8f" stroke-width="1.500"/><circle cx="18" cy="30" r="2.500" fill="#e53935"/><circle cx="30" cy="30" r="2.500" fill="#2e9e5b"/><path d="M17 38h14" stroke="#7a5b00" stroke-width="2.500" stroke-linecap="round"/>');
  I.p_hosemask = art('<path d="M9 18a15 15 0 0 1 30 0v8a15 15 0 0 1-30 0z" fill="#4b5d7a"/><rect x="13" y="14" width="22" height="9" rx="4.500" fill="#9fd3ff"/><circle cx="24" cy="30" r="5" fill="#2b3447"/><path d="M24 35c0 8 6 4 8 9h10" fill="none" stroke="#2b3447" stroke-width="4" stroke-linecap="round"/>');
  I.p_respirator = art('<path d="M10 18c8-6 20-6 28 0v8c-3 9-25 9-28 0z" fill="#eef2f7" stroke="#9aa3b2" stroke-width="1.500"/><path d="M10 20 3 14M38 20l7-6M10 26l-7 4M38 26l7 4" stroke="#9aa3b2" stroke-width="2" stroke-linecap="round"/><path d="M17 20h14M16 24h16M18 28h12" stroke="#c3cad6" stroke-width="1.500"/>');
  I.p_tester = art('<rect x="19" y="14" width="10" height="30" rx="4" fill="#e53935"/><rect x="22.500" y="3" width="3" height="12" fill="#9aa3b2"/><rect x="21" y="19" width="6" height="8" rx="1" fill="#fff"/><circle cx="24" cy="23" r="2" fill="#ffc21a"/><path d="M33 8l3-3M35 14h4M33 20l3 3" stroke="#ffc21a" stroke-width="2" stroke-linecap="round"/>');
  I.p_mat = art('<path d="M4 34 14 20h30L34 34z" fill="#3a3f4b"/><path d="M4 34h30v5H4z" fill="#22252d"/><path d="M34 34 44 20v5L34 39z" fill="#2b2f38"/><path d="M12 30l5-7M19 30l5-7M26 30l5-7" stroke="#5a6070" stroke-width="2"/><path d="m27 6-5 8h4l-1 6 6-9h-4z" fill="#ffc21a"/>');
  I.p_earmuffs = art('<path d="M10 26V20a14 14 0 0 1 28 0v6" fill="none" stroke="#243b6b" stroke-width="3.500"/><rect x="4" y="23" width="11" height="17" rx="5" fill="#e53935"/><rect x="33" y="23" width="11" height="17" rx="5" fill="#e53935"/>');
  I.p_container = art('<path d="M12 16h24l-2 27H14z" fill="#9fd3ff" stroke="#243b6b" stroke-width="2"/><rect x="10" y="9" width="28" height="7" rx="2" fill="#243b6b"/><path d="M19 24l3 12M27 22l-2 15M31 27l-4 8" stroke="#f4b400" stroke-width="1.500" stroke-linecap="round"/><path d="M21 5h6v4h-6z" fill="#243b6b"/>');
  I.p_fence = art('<path d="M24 4 14 38h20z" fill="#ff7a1a"/><path d="M20.300 16h7.400l1.800 6h-11zM17.300 28h13.400l1.500 5H15.800z" fill="#fff"/><rect x="8" y="38" width="32" height="5" rx="2" fill="#c2410c"/>');
  I.p_tool = art('<path d="M12 44V22a4 4 0 0 1 8 0v22z" fill="#e53935"/><path d="M14 6h4v16h-4z" fill="#9aa3b2"/><path d="M13 3h6l-1 4h-4z" fill="#6b7280"/><path d="M28 44V24a4 4 0 0 1 8 0v20z" fill="#ffc21a"/><path d="M30 24V10l-2-4h8l-2 4v14z" fill="#9aa3b2"/><path d="M13 30h6M29 32h6" stroke="#fff" stroke-width="1.500"/>');
  I.p_weldmask = art('<path d="M10 10a14 14 0 0 1 28 0v22c0 6-6 12-14 12S10 38 10 32z" fill="#3a3f4b"/><rect x="15" y="16" width="18" height="9" rx="2" fill="#0d1b2a" stroke="#6b7280" stroke-width="1.500"/><path d="M18 34h12" stroke="#6b7280" stroke-width="2" stroke-linecap="round"/>');

  /* ---------- «Қауіпсіз алаң» ойынының белгішелері ---------- */
  I.gamepad = line('<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 11v3M5.5 12.5h3M15.5 11.5h.01M18 13.5h.01"/>');
  I.heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z" fill="currentColor"/></svg>';
  I.pause = line('<path d="M8 5v14M16 5v14"/>');
  /* қауіп белгішелері */
  I.g_luk = art('<circle cx="24" cy="24" r="21" fill="#8a94a3"/><circle cx="24" cy="24" r="16" fill="#0d1118"/><path d="M13 20a12 12 0 0 1 10-8" stroke="#2b3447" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20 30v8M28 30v8M20 33h8" stroke="#3a4252" stroke-width="2.5"/>');
  I.h_storm = art('<g fill="#59647a"><ellipse cx="22" cy="18" rx="16" ry="9"/><ellipse cx="32" cy="15" rx="11" ry="9"/><ellipse cx="14" cy="15" rx="9" ry="7"/></g><path d="M26 22l-9 13h7l-4 11 13-15h-7l5-9z" fill="#ffd400" stroke="#c99a00" stroke-width="1.5" stroke-linejoin="round"/>');
  I.h_blood = art('<path d="M24 5c7 10 13 16 13 24a13 13 0 0 1-26 0c0-8 6-14 13-24z" fill="#d62839"/><path d="M18 30a7 7 0 0 0 5 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>');
  I.h_nohelmet = art('<path d="M9 46a15 11 0 0 1 30 0z" fill="#ff7a1a"/><circle cx="24" cy="22" r="13" fill="#f2c9a0"/><path d="M11 21a13 13 0 0 1 26 0q-13-9-26 0z" fill="#3b2a1a"/><circle cx="19.5" cy="24" r="1.6" fill="#3b2a1a"/><circle cx="28.5" cy="24" r="1.6" fill="#3b2a1a"/><path d="M20 30q4-2 8 0" fill="none" stroke="#3b2a1a" stroke-width="1.6" stroke-linecap="round"/><path d="M34 3l9 9M43 3l-9 9" stroke="#d62839" stroke-width="3.5" stroke-linecap="round"/>');
  I.h_eye = art('<path d="M4 26s7-12 20-12 20 12 20 12-7 12-20 12S4 26 4 26z" fill="#fff" stroke="#243b6b" stroke-width="3"/><circle cx="24" cy="26" r="7" fill="#243b6b"/><path d="M37 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffc21a" stroke="#c98a00" stroke-width="1"/>');
  I.h_switch = art('<rect x="10" y="5" width="28" height="38" rx="4" fill="#4b5d7a"/><rect x="15" y="10" width="18" height="28" rx="2" fill="#dfe6f2"/><path d="M24 30l7-13" stroke="#d62839" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="30" r="3.5" fill="#243b6b"/>');
  /* құрал белгішелері */
  I.t_lock = art('<path d="M15 21v-7a9 9 0 0 1 18 0v7" fill="none" stroke="#7b8494" stroke-width="5"/><rect x="9" y="21" width="30" height="23" rx="4" fill="#d62839"/><circle cx="24" cy="30" r="3.5" fill="#fff"/><path d="M24 31v7" stroke="#fff" stroke-width="3" stroke-linecap="round"/>');
  I.t_ext = art('<rect x="14" y="16" width="18" height="29" rx="5" fill="#d62839"/><rect x="19" y="9" width="8" height="8" fill="#3a3f4b"/><path d="M16 9h13l4-4" fill="none" stroke="#3a3f4b" stroke-width="3.5" stroke-linecap="round"/><path d="M32 20c6 0 9 6 7 15" fill="none" stroke="#1b1b1b" stroke-width="3.5" stroke-linecap="round"/><rect x="14" y="24" width="18" height="8" fill="#fff"/>');
  I.t_stop = art('<path d="M16 4h16l12 12v16L32 44H16L4 32V16z" fill="#d62839"/><path d="M17.200 7h13.600L41 17.200v13.600L30.800 41H17.200L7 30.800V17.200z" fill="none" stroke="#fff" stroke-width="2"/><rect x="12" y="20" width="24" height="8" rx="2" fill="#fff"/>');

  /* ---------- AMAN QADAM: бөлімдер мен миссия белгішелері ---------- */
  I.globe = line('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>');
  I.academy = line('<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.500V16c2 2 10 2 12 0v-4.500M22 9v5"/>');
  I.clipboard = line('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.500 10l1.500 1.500 2.500-3M8.500 16l1.500 1.500 2.500-3M15 10.500h1.500M15 16.500h1.500"/>');
  I.user = line('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>');
  I.team = line('<circle cx="9" cy="8" r="3.200"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0"/><circle cx="17" cy="9" r="2.600"/><path d="M17 14.500a5 5 0 0 1 4.500 5"/>');
  I.season = line('<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17"/><path d="m9.500 4 2.500 2 2.500-2M9.500 20l2.500-2 2.500 2"/>');
  I.weather = line('<path d="M7 18a4 4 0 0 1 .500-8 5.500 5.500 0 0 1 10.500 1.500 3.300 3.300 0 0 1 0 6.500z"/>');
  I.water = line('<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>');
  I.doc = line('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>');
  I.volume = line('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>');
  I.play = line('<path d="M7 4.500v15l12-7.500z"/>');
  I.zoom = line('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/>');
  I.flag = line('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>');
  I.pin = line('<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>');
  I.info = line('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.500"/>');
  I.download = line('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>');
  I.upload = line('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>');
  I.send = line('<path d="M4 12 20 4l-5 16-3-7z"/>');
  I.minus = line('<path d="M5 12h14"/>');
  I.plus = line('<path d="M12 5v14M5 12h14"/>');
  I.edit = line('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.500 6.500 4 4"/>');
  I.trash = line('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>');
  I.chat = line('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.500h5"/>');
  /* AMAN анықтамалығының аватары: каска киген көмекші */
  I.aman = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#005BAA"/><circle cx="24" cy="27" r="10" fill="#ffd9b8"/><path d="M11 23a13 13 0 0 1 26 0z" fill="#fff"/><path d="M9 23h30v3H9z" fill="#e6eef7"/><path d="M22 10h4v8h-4z" fill="#009EDB"/><circle cx="20" cy="28" r="1.500" fill="#102746"/><circle cx="28" cy="28" r="1.500" fill="#102746"/><path d="M20 32.500c2.500 2 5.500 2 8 0" fill="none" stroke="#102746" stroke-width="1.600" stroke-linecap="round"/><path d="M10 46c1-7 7-10 14-10s13 3 14 10" fill="#009EDB"/></svg>';

  /* ---------- Логотип ---------- */
  I.logo = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3 6 10v13c0 11 7.500 18.500 18 22 10.500-3.500 18-11 18-22V10z" fill="#005BAA"/><path d="M24 7.300 10 12.800V23c0 8.600 5.600 14.700 14 17.800z" fill="#009EDB"/><path d="m15.500 24.500 6 6 11.500-12.500" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  window.ICONS = I;
})();
