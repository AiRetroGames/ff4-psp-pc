/* Made by tools/build_tool.py from the FF4 PSP Creator's page: do not edit by hand. */

function hexb(s) { var a = new Uint8Array(s.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(s.substr(i * 2, 2), 16); return a; }
function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
var _crcT = null;
function crc32(b) {
  if (!_crcT) { _crcT = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); _crcT[n] = c >>> 0; } }
  var crc = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) crc = _crcT[(crc ^ b[i]) & 255] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
/* BPS patch (beat format), the only patch the tools save. Bytes of the original game that the build puts at a new place
   (copied tables, moved code) go in as "copy this from your own game" (SourceCopy), so a patch never carries any of
   the original game: only the new work. An IPS patch can't do that, which is why the tools don't make IPS patches. */
function makeZip(files) {
  var enc = new TextEncoder(), chunks = [], central = [], offset = 0;
  function u16(v) { return [v & 255, (v >> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  files.forEach(function (f) {
    var name = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
    var lh = new Uint8Array([0x50, 0x4B, 3, 4].concat(u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(crc), u32(sz), u32(sz), u16(name.length), u16(0)));
    chunks.push(lh, name, f.data);
    central.push(new Uint8Array([0x50, 0x4B, 1, 2].concat(u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(crc), u32(sz), u32(sz), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
    offset += lh.length + name.length + sz;
  });
  var cd = 0; central.forEach(function (c) { cd += c.length; });
  var eocd = new Uint8Array([0x50, 0x4B, 5, 6].concat(u16(0), u16(0), u16(files.length), u16(files.length), u32(cd), u32(offset), u16(0)));
  var all = chunks.concat(central, [eocd]), len = 0; all.forEach(function (c) { len += c.length; });
  var out = new Uint8Array(len), p = 0; all.forEach(function (c) { out.set(c, p); p += c.length; });
  return out;
}



function blobZip(name, blob, onProg) {
  if (!_crcT) crc32(new Uint8Array(0));
  var enc = new TextEncoder(), nm = enc.encode(name), sz = blob.size, STEP = 16 << 20, crc = 0xFFFFFFFF, at = 0;
  function u16(v) { return [v & 255, (v >> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function next() {
    if (at >= sz) return Promise.resolve();
    return blob.slice(at, Math.min(sz, at + STEP)).arrayBuffer().then(function (ab) {
      var b = new Uint8Array(ab), T = _crcT, c = crc; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); crc = c;
      at += b.length; if (onProg) onProg(at / sz); return next();
    });
  }
  return next().then(function () {
    var cr = (crc ^ 0xFFFFFFFF) >>> 0;
    var lh = new Uint8Array([0x50, 0x4B, 3, 4].concat(u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(cr), u32(sz), u32(sz), u16(nm.length), u16(0)));
    var cd = new Uint8Array([0x50, 0x4B, 1, 2].concat(u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(cr), u32(sz), u32(sz), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(0)));
    var off = lh.length + nm.length + sz, eocd = new Uint8Array([0x50, 0x4B, 5, 6].concat(u16(0), u16(0), u16(1), u16(1), u32(cd.length + nm.length), u32(off), u16(0)));
    return new Blob([lh, nm, blob, cd, nm, eocd]);
  });
}

/* ---------- the game's font (profile and dialog text) ---------- */

var FF4_NAMES = {"area":{"CN_CaiD":{"n":"Kain/Cai Challenge","sure":false},"CN_CeodoreD":{"n":"Ceodore Challenge Dungeon","sure":false},"CN_EdgeD":{"n":"Edge's Challenge Dungeon","sure":false},"CN_GilD":{"n":"Gil Challenge","sure":false},"CN_GolD1":{"n":"Golbez Challenge","sure":false},"CN_GolD2":{"n":"Golbez Challenge","sure":false},"CN_GolD3":{"n":"Golbez Challenge","sure":false},"CN_PalD1":{"n":"Palom's Challenge Dungeon","sure":false},"CN_PalD2":{"n":"Palom's Challenge Dungeon","sure":false},"CN_PalD3":{"n":"Palom's Challenge Dungeon","sure":false},"CN_PalD4":{"n":"Palom's Challenge Dungeon","sure":false},"CN_PorD":{"n":"Porom's Challenge Dungeon","sure":false},"CN_RydiaD":{"n":"Rydia's Challenge Dungeon","sure":false},"CN_YangD":{"n":"Yang's Challenge Dungeon","sure":false},"CN_adamant_forest":{"n":"Adamant Isle Forest","sure":false},"CN_adamant_isle_cave":{"n":"Adamant Isle Grotto","sure":false},"CN_agart_cavity":{"n":"Agart","sure":false},"CN_agart_mine":{"n":"Agart","sure":false},"CN_agart_village":{"n":"Agart","sure":false},"CN_ancient_waterway":{"n":"Underground Waterway","sure":false},"CN_antlion_cave":{"n":"Antlion's Den","sure":false},"CN_baron_castle1":{"n":"Baron Castle","sure":true},"CN_baron_castle2":{"n":"Baron Castle","sure":false},"CN_baron_d_castle":{"n":"Baron Castle (interior)","sure":false},"CN_baron_d_town":{"n":"Baron Town","sure":false},"CN_baron_town":{"n":"Town of Baron","sure":true},"CN_bga_op":{"n":"Opening (Red Wings deck)","sure":true},"CN_cave_eblan":{"n":"Cave of Eblan","sure":true},"CN_cave_ordeals":{"n":"Mount Ordeals","sure":false},"CN_chocobo":{"n":"Chocobo Forest","sure":false},"CN_cid1":{"n":"Lunar Ruins: Cid's Trial","sure":true},"CN_cid2":{"n":"Lunar Ruins: Cid's Trial","sure":true},"CN_cid3":{"n":"Lunar Ruins: Cid's Trial","sure":true},"CN_crystal_palace":{"n":"Crystal Palace","sure":false},"CN_damcyan":{"n":"Damcyan","sure":false},"CN_damcyan_d":{"n":"Damcyan Castle","sure":false},"CN_depths1_1":{"n":"The Depths","sure":false},"CN_depths1_2":{"n":"The Depths","sure":false},"CN_depths1_3":{"n":"The Depths","sure":false},"CN_depths2_1":{"n":"The Depths","sure":false},"CN_depths2_2":{"n":"The Depths","sure":false},"CN_depths2_3":{"n":"The Depths","sure":false},"CN_depths3_1":{"n":"The Depths","sure":false},"CN_depths3_2":{"n":"The Depths","sure":false},"CN_developer_room":{"n":"Developer's Office","sure":false},"CN_devil_load":{"n":"Devil's Road","sure":false},"CN_dragon_trial1":{"n":"Lunar Ruins: Kain's Trial","sure":true},"CN_dragon_trial2":{"n":"Lunar Ruins: Kain's Trial","sure":true},"CN_dwarven1":{"n":"Dwarven Castle","sure":false},"CN_dwarven2":{"n":"Dwarven Castle","sure":false},"CN_dwarven_minepath":{"n":"Dwarven Castle","sure":false},"CN_eblan_castle":{"n":"Eblan Castle","sure":true},"CN_edge":{"n":"Lunar Ruins: Edge's Trial","sure":true},"CN_enter_plz":{"n":"Airship deck","sure":true},"CN_etc1":{"n":"Extra cave rooms","sure":true},"CN_etc2":{"n":"Extra rooms (Moon path, machine room)","sure":true},"CN_etc3":{"n":"unmatched","sure":false},"CN_fabul1":{"n":"Fabul","sure":false},"CN_fabul2":{"n":"Fabul","sure":false},"CN_fabul_d":{"n":"Fabul","sure":false},"CN_falcon":{"n":"Falcon airship interior","sure":true},"CN_falcon2":{"n":"Falcon airship interior","sure":true},"CN_falcon3":{"n":"Falcon airship interior","sure":true},"CN_feymarch":{"n":"Passage of the Eidolons","sure":false},"CN_giant_babil":{"n":"Giant of Babil","sure":true},"CN_giant_babil2":{"n":"Giant of Babil","sure":true},"CN_giant_babil2_char":{"n":"Tower of Babil","sure":false},"CN_giant_babil_char":{"n":"Tower of Babil","sure":false},"CN_gilbart":{"n":"Lunar Ruins: Edward's Trial","sure":true},"CN_kaipo":{"n":"Kaipo","sure":false},"CN_kokkols_forge":{"n":"Kokkol's Forge","sure":false},"CN_lair_father":{"n":"Lair of the Father","sure":false},"CN_learning_tower":{"n":"unmatched","sure":false},"CN_lodestone":{"n":"Lodestone Cavern","sure":false},"CN_lunar_ruins1":{"n":"Lunar Ruins: Halls","sure":false},"CN_lunar_ruins2":{"n":"Lunar Ruins: Halls","sure":false},"CN_lunar_ruins3":{"n":"Lunar Ruins: Halls","sure":false},"CN_lunar_ruins4":{"n":"Lunar Ruins: Halls","sure":false},"CN_lunar_ruins5":{"n":"Lunar Ruins: Halls","sure":false},"CN_lunar_ruins6":{"n":"Lunar Ruins: Halls","sure":false},"CN_lunar_subterrane1":{"n":"Lunar Subterrane","sure":false},"CN_lunar_subterrane1_2":{"n":"Lunar Subterrane","sure":false},"CN_lunar_subterrane2":{"n":"Lunar Subterrane","sure":false},"CN_lunar_subterrane3":{"n":"Lunar Subterrane","sure":false},"CN_lunar_subterrane4":{"n":"Lunar Subterrane","sure":false},"CN_lunar_subterrane5":{"n":"Lunar Subterrane","sure":false},"CN_lunar_tunnel":{"n":"Lunar Tunnel","sure":false},"CN_magic_ship":{"n":"unmatched","sure":false},"CN_memory_floor1":{"n":"Lunar Ruins: Floor of Remembrance","sure":true},"CN_memory_floor10":{"n":"Lunar Ruins: Floor of Remembrance","sure":true},"CN_memory_floor2":{"n":"Lunar Ruins: Floor of Remembrance (copy of Tower of Babil)","sure":true},"CN_memory_floor3":{"n":"Lunar Ruins: Floor of Remembrance (copy of Mount Ordeals)","sure":true},"CN_memory_floor4":{"n":"Lunar Ruins: Floor of Remembrance","sure":true},"CN_memory_floor5":{"n":"Lunar Ruins: Floor of Remembrance (copy of Lunar Subterrane)","sure":true},"CN_memory_floor6":{"n":"Lunar Ruins: Floor of Remembrance","sure":true},"CN_memory_floor7":{"n":"Lunar Ruins: Floor of Remembrance (partial copy of Sealed Cave)","sure":true},"CN_memory_floor8":{"n":"Lunar Ruins: Floor of Remembrance","sure":true},"CN_memory_floor9":{"n":"Lunar Ruins: Floor of Remembrance (copy of Mt. Hobs)","sure":true},"CN_mini_map":{"n":"unmatched","sure":false},"CN_mist_cave":{"n":"Misty Cave","sure":true},"CN_mist_cliff":{"n":"Mist Cliffs","sure":false},"CN_mist_d_village":{"n":"Village of Mist","sure":false},"CN_mist_village":{"n":"Village Mist","sure":true},"CN_mount_hobs":{"n":"Mt. Hobs","sure":false},"CN_mount_ordeals":{"n":"Mount Ordeals","sure":false},"CN_mysidia1":{"n":"Mysidia","sure":false},"CN_mysidia2":{"n":"Mysidia","sure":false},"CN_mysidia3":{"n":"Mysidia","sure":false},"CN_mysidia4":{"n":"Mysidia","sure":false},"CN_mysidia5":{"n":"Mysidia","sure":false},"CN_mythril_village":{"n":"Mythril Village","sure":false},"CN_new_developer_room":{"n":"Developer's Office","sure":false},"CN_new_entrance":{"n":"Mountain entrance (extra)","sure":true},"CN_paladins_trial1":{"n":"Lunar Ruins: Cecil's Trial","sure":true},"CN_paladins_trial2":{"n":"Lunar Ruins: Cecil's Trial","sure":true},"CN_passage_eidolons":{"n":"Passage of the Eidolons","sure":false},"CN_rakka1":{"n":"unmatched","sure":false},"CN_rakka2":{"n":"unmatched","sure":false},"CN_rakka3":{"n":"unmatched","sure":false},"CN_redwing":{"n":"Red Wings airship interior","sure":true},"CN_redwing2":{"n":"Red Wings airship interior","sure":true},"CN_rosa":{"n":"Lunar Ruins: Rosa's Trial","sure":true},"CN_sealed_cave":{"n":"Sealed Cave","sure":false},"CN_sealed_cave_char":{"n":"Sealed Cave","sure":false},"CN_staff_roll":{"n":"unmatched","sure":false},"CN_summoner":{"n":"Lunar Ruins: Rydia's Trial","sure":true},"CN_sylphs":{"n":"Sylph Cave","sure":false},"CN_ta_eblan_castle":{"n":"Eblan Castle / Cave of Eblan","sure":false},"CN_ta_eblan_d_castle":{"n":"Eblan Castle / Cave of Eblan","sure":false},"CN_ta_event1":{"n":"unmatched","sure":false},"CN_ta_event2":{"n":"unmatched","sure":false},"CN_ta_event3":{"n":"unmatched","sure":false},"CN_ta_event4":{"n":"unmatched","sure":false},"CN_ta_event5":{"n":"unmatched","sure":false},"CN_ta_kaisou":{"n":"unmatched","sure":false},"CN_ta_ship":{"n":"unmatched","sure":false},"CN_ta_sougen":{"n":"unmatched","sure":false},"CN_tomra_village":{"n":"Tomra","sure":false},"CN_tower_babil1":{"n":"Tower of Babil","sure":false},"CN_tower_babil2":{"n":"Tower of Babil","sure":false},"CN_troia_castle1":{"n":"Troia Castle","sure":true},"CN_troia_castle2":{"n":"Troia Castle","sure":true},"CN_troia_d_castle":{"n":"Troia","sure":false},"CN_troia_d_town":{"n":"Troia","sure":false},"CN_troia_town":{"n":"Troia (town)","sure":true},"CN_troia_waterway":{"n":"Troia","sure":false},"CN_true_moon1":{"n":"unmatched","sure":false},"CN_true_moon2":{"n":"unmatched","sure":false},"CN_true_moon3":{"n":"unmatched","sure":false},"CN_twin_wizard_boss":{"n":"Lunar Ruins: Palom and Porom's Trial","sure":true},"CN_under_waterway":{"n":"Underground Waterway","sure":false},"CN_yang":{"n":"Lunar Ruins: Yang's Trial","sure":true},"CN_zot":{"n":"Tower of Zot","sure":false},"btl_map00":{"n":"unmatched","sure":false}},"pick":{}};
var FF4_ROOMS = {
"castle1_baron_castle_01.cn2": "Castle Grounds",
"castle1_baron_castle_02.cn2": "Castle Grounds (other version)",
"castle1_damcyan_01.cn2": "Castle (ruined)",
"castle1_damcyan_02.cn2": "Castle (rebuilt)",
"castle1_damcyan_03.cn2": "Castle (rebuilt, other version)",
"castle1_eblan_castle_01.cn2": "Castle Grounds",
"castle1_fabul_01.cn2": "Castle Grounds",
"castle1_fabul_02.cn2": "Castle Grounds (other version)",
"castle1_fabul_03.cn2": "Castle Grounds (other version)",
"castle1_troia_castle_01.cn2": "Castle Grounds",
"castle2_dwarven_01.cn2": "Castle Grounds",
"castle2_dwarven_02.cn2": "Castle Grounds (other version)",
"castle2_dwarven_03.cn2": "Castle Grounds (other version)",
"castleroom1_baron_01.cn2": "Devil's Road",
"castleroom1_baron_02.cn2": "Devil's Road (other version)",
"castleroom1_baron_03.cn2": "Devil's Road (other version)",
"castleroom1_baron_castle_01.cn2": "Main Hall",
"castleroom1_baron_castle_02.cn2": "Upper Hall",
"castleroom1_baron_castle_03.cn2": "Throne Room Antechamber",
"castleroom1_baron_castle_04.cn2": "Throne Room",
"castleroom1_baron_castle_05.cn2": "Mages' Training Room",
"castleroom1_baron_castle_06.cn2": "Treasury",
"castleroom1_baron_castle_07.cn2": "East Tower 1F",
"castleroom1_baron_castle_08.cn2": "Storage Room",
"castleroom1_baron_castle_09.cn2": "Storage Room (upper)",
"castleroom1_baron_castle_10.cn2": "Long Corridor",
"castleroom1_baron_castle_11.cn2": "King's Chamber",
"castleroom1_baron_castle_12.cn2": "Stairway",
"castleroom1_baron_castle_13.cn2": "West Tower 1F",
"castleroom1_baron_castle_14.cn2": "West Tower 2F",
"castleroom1_baron_castle_15.cn2": "Cecil's Room",
"castleroom1_baron_castle_16.cn2": "Barracks",
"castleroom1_baron_castle_17.cn2": "Prison Entrance",
"castleroom1_baron_castle_18.cn2": "Prison Cells",
"castleroom1_baron_castle_19.cn2": "Mages' Training Room (other version)",
"castleroom1_baron_castle_20.cn2": "Treasury stairs (other version)",
"castleroom1_baron_castle_21.cn2": "Cecil's Room (other version)",
"castleroom1_baron_castle_22.cn2": "Cecil's Room (other version)",
"castleroom1_baron_castle_23.cn2": "Throne Room (other version)",
"castleroom1_baron_castle_24.cn2": "Throne Room (other version)",
"castleroom1_baron_castle_25.cn2": "Throne Room (other version)",
"castleroom1_baron_castle_26.cn2": "Treasury (other version)",
"castleroom1_baron_castle_27.cn2": "Red Wings' Quarters",
"castleroom1_baron_castle_28.cn2": "Cecil's Room (other version)",
"castleroom1_baron_castle_29.cn2": "Throne Room (other version)",
"castleroom1_eblan_castle_01.cn2": "Entrance Hall",
"castleroom1_eblan_castle_02.cn2": "Upper Hall",
"castleroom1_eblan_castle_03.cn2": "Throne Room",
"castleroom1_eblan_castle_04.cn2": "East Tower 1F",
"castleroom1_eblan_castle_05.cn2": "East Tower 2F",
"castleroom1_eblan_castle_06.cn2": "Underground Passage",
"castleroom1_eblan_castle_07.cn2": "West Tower 1F",
"castleroom1_eblan_castle_08.cn2": "West Tower 2F",
"castleroom1_fabul_01.cn2": "Main Hall",
"castleroom1_fabul_02.cn2": "Inn",
"castleroom1_fabul_03.cn2": "Armor & Weapon Shop",
"castleroom1_fabul_04.cn2": "Stairs to the Throne Room",
"castleroom1_fabul_05.cn2": "Throne Room",
"castleroom1_fabul_06.cn2": "East Tower 1F",
"castleroom1_fabul_07.cn2": "East Tower 2F",
"castleroom1_fabul_08.cn2": "King's Quarters",
"castleroom1_fabul_09.cn2": "West Tower 1F",
"castleroom1_fabul_10.cn2": "West Tower 2F (infirmary)",
"castleroom1_fabul_11.cn2": "West Tower 3F",
"castleroom1_fabul_12.cn2": "Inn (other version)",
"castleroom1_fabul_13.cn2": "Throne Room (other version)",
"castleroom1_fabul_14.cn2": "Throne Room (other version)",
"castleroom1_mysidia_01.cn2": "Throne Room",
"castleroom1_troia_01.cn2": "Pub Back Room",
"castleroom1_troia_02.cn2": "Pub Back Room (other version)",
"castleroom1_troia_castle_01.cn2": "Main Hall",
"castleroom1_troia_castle_02.cn2": "Epopts' Hall",
"castleroom1_troia_castle_03.cn2": "West Room",
"castleroom1_troia_castle_04.cn2": "East Wing",
"castleroom1_troia_castle_05.cn2": "East Wing (barred room)",
"castleroom1_troia_castle_06.cn2": "East Wing (inner room)",
"castleroom1_troia_castle_07.cn2": "Storeroom",
"castleroom1_troia_castle_08.cn2": "East Wing (small rooms)",
"castleroom1_troia_castle_09.cn2": "West Room (other version)",
"castleroom1_troia_castle_10.cn2": "East Wing barred room (other version)",
"castleroom2_damcyan_01.cn2": "East Tower 1F (ruined)",
"castleroom2_damcyan_02.cn2": "East Tower 2F (ruined)",
"castleroom2_damcyan_03.cn2": "Main Hall 1F (ruined)",
"castleroom2_damcyan_04.cn2": "2F (ruined)",
"castleroom2_damcyan_05.cn2": "3F (ruined)",
"castleroom2_damcyan_06.cn2": "Inn & Shops",
"castleroom2_damcyan_07.cn2": "Great Hall",
"castleroom2_damcyan_08.cn2": "Throne Room",
"castleroom2_damcyan_09.cn2": "East Tower 1F",
"castleroom2_damcyan_10.cn2": "East Tower 2F",
"castleroom2_damcyan_11.cn2": "West Room (by the throne)",
"castleroom2_damcyan_12.cn2": "East Room (by the throne)",
"castleroom2_damcyan_13.cn2": "Northwest Room",
"castleroom2_damcyan_14.cn2": "Northeast Room",
"castleroom2_damcyan_15.cn2": "Throne Room (other version)",
"castleroom2_dwarven_01.cn2": "Entrance Hall",
"castleroom2_dwarven_02.cn2": "Throne Room",
"castleroom2_dwarven_03.cn2": "Inn",
"castleroom2_dwarven_04.cn2": "West Hall",
"castleroom2_dwarven_05.cn2": "Shops",
"castleroom2_dwarven_06.cn2": "Corridor",
"castleroom2_dwarven_07.cn2": "Bedroom",
"castleroom2_dwarven_08.cn2": "East Hall",
"castleroom2_dwarven_09.cn2": "Dining Hall",
"castleroom2_dwarven_10.cn2": "Underground Passage",
"castleroom2_dwarven_11.cn2": "Underground Hall",
"castleroom2_dwarven_12.cn2": "East Tower 1F",
"castleroom2_dwarven_13.cn2": "East Tower 2F",
"castleroom2_dwarven_14.cn2": "East Tower 3F",
"castleroom2_dwarven_15.cn2": "West Tower 1F",
"castleroom2_dwarven_16.cn2": "West Tower 2F",
"castleroom2_dwarven_17.cn2": "West Tower 3F",
"castleroom2_dwarven_18.cn2": "Shops (other version)",
"castleroom2_dwarven_19.cn2": "Hall (other version)",
"castleroom2_dwarven_20.cn2": "Hall (other version)",
"castleroom2_dwarven_21.cn2": "Shops (other version)",
"castleroom2_dwarven_22.cn2": "Corridor (other version)",
"castleroom2_dwarven_23.cn2": "East Hall (other version)",
"castleroom2_dwarven_24.cn2": "Throne Room (other version)",
"crystal1_damcyan_01.cn2": "Crystal Room",
"crystal1_dwarven_01.cn2": "Crystal Room",
"crystal1_dwarven_02.cn2": "Crystal Room (other version)",
"crystal1_dwarven_03.cn2": "Crystal Room (other version)",
"crystal1_fabul_01.cn2": "Crystal Room",
"crystal1_troia_castle_01.cn2": "Crystal Room",
"crystal1_troia_castle_02.cn2": "Crystal Room (other version)",
"llusiontown_feymarch_01.cn2": "Town",
"llusiontown_feymarch_02.cn2": "Item Shop",
"llusiontown_feymarch_03.cn2": "House",
"llusiontown_feymarch_04.cn2": "Weapon Shop",
"llusiontown_feymarch_05.cn2": "Armor Shop",
"llusiontown_feymarch_06.cn2": "Library 1F",
"llusiontown_feymarch_07.cn2": "Library 2F",
"llusiontown_feymarch_08.cn2": "Royal Chamber",
"llusiontown_feymarch_09.cn2": "Entrance Level",
"llusiontown_feymarch_10.cn2": "Path to the Town",
"llusiontown_feymarch_11.cn2": "Path to the Town (other version)",
"llusiontown_feymarch_12.cn2": "Royal Chamber (other version)",
"llusiontown_feymarch_13.cn2": "House (other version)",
"ship_baron_castle_01.cn2": "Red Wings Airship (opening)",
"ship_baron_castle_02.cn2": "Red Wings Airship (opening, other)",
"ship_falcon_11.cn2": "Armor & Item & Weapon Shop",
"ship_falcon_12.cn2": "Armor & Item & Weapon Shop",
"town_agart_02.cn2": "The Well",
"town_chocobo_01.cn2": "Chocobo Forest",
"town_chocobo_02.cn2": "Chocobo Forest (other layout)",
"townroom_agart_01.cn2": "Observatory",
"townroom_agart_02.cn2": "Observatory telescope (other version)",
"townroom_agart_03.cn2": "Observatory telescope (other version)",
"townroom_agart_04.cn2": "Inn",
"townroom_agart_05.cn2": "Weapon Shop",
"townroom_agart_06.cn2": "Armor Shop",
"townroom_agart_07.cn2": "Observatory telescope (other version)",
"townroom_agart_08.cn2": "Observatory (telescope)",
"townroom_baron_01.cn2": "Inn",
"townroom_baron_02.cn2": "Rosa's House",
"townroom_baron_03.cn2": "House (other version)",
"townroom_baron_04.cn2": "Weapon & Armor Shop",
"townroom_baron_05.cn2": "Classroom (battle tips)",
"townroom_baron_06.cn2": "Old Waterway Entrance",
"townroom_baron_07.cn2": "Item Shop",
"townroom_baron_08.cn2": "Cid's House",
"townroom_dragonknights_trial_02.cn2": "Rosa's House",
"townroom_dwarven_01.cn2": "Bedroom (by the east hall)",
"townroom_kaipo_01.cn2": "Inn",
"townroom_kaipo_02.cn2": "Pub (upstairs at the Inn)",
"townroom_kaipo_03.cn2": "House where Rosa rests",
"townroom_kaipo_04.cn2": "Weapon Shop",
"townroom_kaipo_05.cn2": "Armor Shop",
"townroom_kaipo_06.cn2": "House where Rosa rests (other version)",
"townroom_kokkols_forge_01.cn2": "Weapon Shop",
"townroom_mist_01.cn2": "House with the Summoning Circle",
"townroom_mist_02.cn2": "Weapon Shop",
"townroom_mist_03.cn2": "Armor Shop",
"townroom_mist_04.cn2": "Inn",
"townroom_mist_05.cn2": "House with the Summoning Circle (other version)",
"townroom_mysidia_01.cn2": "Pub",
"townroom_mysidia_02.cn2": "Inn",
"townroom_mysidia_03.cn2": "Hall of Prayer",
"townroom_mysidia_04.cn2": "Hall of Prayer (other version)",
"townroom_mysidia_05.cn2": "Weapon Shop",
"townroom_mysidia_06.cn2": "Armor Shop",
"townroom_mysidia_07.cn2": "Item Shop",
"townroom_mysidia_08.cn2": "Hall of Prayer (other version)",
"townroom_mythril_01.cn2": "Item Shop",
"townroom_mythril_02.cn2": "Inn",
"townroom_mythril_03.cn2": "Armor Shop",
"townroom_mythril_04.cn2": "Weapon Shop",
"townroom_tomra_01.cn2": "Inn",
"townroom_tomra_02.cn2": "Item Shop",
"townroom_tomra_03.cn2": "Weapon & Armor Shop",
"townroom_tomra_04.cn2": "Storehouse",
"townroom_tomra_05.cn2": "Storehouse (other version)",
"townroom_troia_01.cn2": "Pub (other version)",
"townroom_troia_02.cn2": "Pub Upstairs",
"townroom_troia_03.cn2": "Northeast House",
"townroom_troia_04.cn2": "Northeast House (back room)",
"townroom_troia_05.cn2": "Weapon Shop",
"townroom_troia_06.cn2": "Armor Shop",
"townroom_troia_07.cn2": "Item Shop",
"townroom_troia_08.cn2": "Inn",
"townroom_troia_09.cn2": "Pub",
"townroom_troia_10.cn2": "Northeast House back room (other version)",
"townroom_troia_11.cn2": "Pub (other version)",
"castle1_paladins_trial_01.cn2": "Room 5",
"castle1_paladins_trial_02.cn2": "Room 6",
"castle1_ta_eblan_castle_01.cn2": "Room 3 (entrance)",
"castle1_ta_eblan_castle_02.cn2": "Room 19",
"castle1_ta_eblan_castle_03.cn2": "Room 3 (story scene)",
"castle1_troia_castle_02.cn2": "Room 17",
"castle1_troia_castle_03.cn2": "Room 18",
"castle2_lunar_subterrane_01.cn2": "Room 3",
"castleroom1_caid_01.cn2": "Room 4",
"castleroom1_caid_02.cn2": "Room 5",
"castleroom1_cave_eblan_01.cn2": "Room 9",
"castleroom1_cave_eblan_02.cn2": "Room 8",
"castleroom1_cave_eblan_03.cn2": "Room 7",
"castleroom1_dragonknights_trial_01.cn2": "Room 6",
"castleroom1_edged_01.cn2": "Room 1",
"castleroom1_gild_01.cn2": "Room 1",
"castleroom1_gild_02.cn2": "Room 2",
"castleroom1_gild_03.cn2": "Room 3",
"castleroom1_gild_04.cn2": "Room 4",
"castleroom1_gild_05.cn2": "Room 5",
"castleroom1_gild_06.cn2": "Room 6",
"castleroom1_gild_07.cn2": "Room 7",
"castleroom1_gild_08.cn2": "Room 8",
"castleroom1_gild_09.cn2": "Room 9",
"castleroom1_gild_10.cn2": "Room 10",
"castleroom1_gild_11.cn2": "Room 11",
"castleroom1_gild_12.cn2": "Room 12",
"castleroom1_gild_13.cn2": "Room 13",
"castleroom1_gild_14.cn2": "Room 14",
"castleroom1_gild_15.cn2": "Room 15",
"castleroom1_gild_16.cn2": "Room 16",
"castleroom1_gild_17.cn2": "Room 17",
"castleroom1_gild_18.cn2": "Room 18",
"castleroom1_gild_19.cn2": "Room 19",
"castleroom1_gild_20.cn2": "Room 20",
"castleroom1_gild_21.cn2": "Room 21",
"castleroom1_gild_22.cn2": "Room 22",
"castleroom1_gild_23.cn2": "Room 23",
"castleroom1_gild_24.cn2": "Room 24",
"castleroom1_gild_25.cn2": "Room 25",
"castleroom1_gild_26.cn2": "Room 26",
"castleroom1_gild_27.cn2": "Room 27",
"castleroom1_gild_28.cn2": "Room 28",
"castleroom1_gild_29.cn2": "Room 29",
"castleroom1_gild_30.cn2": "Room 30",
"castleroom1_lunar_ruins_01.cn2": "Room 1",
"castleroom1_lunar_subterrane_01.cn2": "Room 1",
"castleroom1_lunar_subterrane_02.cn2": "Room 5",
"castleroom1_lunar_subterrane_03.cn2": "Room 4",
"castleroom1_lunar_subterrane_05.cn2": "Room 6",
"castleroom1_lunar_subterrane_06.cn2": "Room 7",
"castleroom1_mysidia_02.cn2": "Room 7",
"castleroom1_mysidia_03.cn2": "Throne Room (story scene)",
"castleroom1_mysidia_04.cn2": "Throne Room (story scene)",
"castleroom1_new_developer_room_01.cn2": "Room 1",
"castleroom1_paladins_trial_01.cn2": "Room 1",
"castleroom1_paladins_trial_02.cn2": "Room 2",
"castleroom1_paladins_trial_03.cn2": "Room 13",
"castleroom1_paladins_trial_04.cn2": "Room 3",
"castleroom1_paladins_trial_05.cn2": "Room 4",
"castleroom1_pald_01.cn2": "Room 1",
"castleroom1_pald_02.cn2": "Room 2",
"castleroom1_pald_03.cn2": "Room 3",
"castleroom1_pord_01.cn2": "Room 3",
"castleroom1_ta_eblan_castle_01.cn2": "Room 14",
"castleroom1_ta_eblan_castle_02.cn2": "Room 15",
"castleroom1_ta_eblan_castle_03.cn2": "Room 16",
"castleroom1_ta_eblan_castle_03_old.cn2": "Room 17",
"castleroom1_ta_eblan_castle_04.cn2": "Room 4 (story scene)",
"castleroom1_ta_eblan_castle_05.cn2": "Room 10 (story scene)",
"castleroom1_ta_eblan_castle_06.cn2": "Room 1 (story scene)",
"castleroom1_ta_eblan_castle_07.cn2": "Room 6 (story scene)",
"castleroom1_ta_eblan_castle_08.cn2": "Room 12 (story scene)",
"castleroom1_ta_eblan_castle_09.cn2": "Room 18",
"castleroom1_ta_eblan_castle_10.cn2": "Room 10 (story scene)",
"castleroom1_troia_03.cn2": "Room 22",
"castleroom1_troia_04.cn2": "Room 23",
"castleroom1_troia_castle_waterway_01.cn2": "Room 24",
"castleroom1_troia_castle_waterway_02.cn2": "Room 25",
"castleroom1_yangd_01.cn2": "Room 1",
"castleroom1_yangd_02.cn2": "Room 2",
"castleroom1_yangd_03.cn2": "Room 3",
"castleroom1_yangd_04.cn2": "Room 4",
"castleroom1_yangd_05.cn2": "Room 5",
"castleroom1_yangd_06.cn2": "Room 6",
"castleroom1_yangd_07.cn2": "Room 7",
"castleroom1_yangd_08.cn2": "Room 8",
"castleroom1_yangd_09.cn2": "Room 9",
"castleroom1_yangd_10.cn2": "Room 10",
"castleroom1_yangd_11.cn2": "Room 11",
"castleroom1_yangd_12.cn2": "Room 12",
"castleroom1_yangd_13.cn2": "Room 13",
"castleroom1_yangd_14.cn2": "Room 14",
"castleroom1_yangd_15.cn2": "Room 15",
"castleroom1_yangd_16.cn2": "Room 16",
"castleroom1_yangd_17.cn2": "Room 17",
"castleroom1_yangd_18.cn2": "Room 18",
"castleroom1_yangd_19.cn2": "Room 19",
"castleroom1_yangd_20.cn2": "Room 20",
"castleroom1_yangd_21.cn2": "Room 21",
"castleroom1_yangd_22.cn2": "Room 22",
"castleroom1_yangd_23.cn2": "Room 23",
"castleroom1_yangd_24.cn2": "Room 24",
"castleroom1_yangd_25.cn2": "Room 25",
"castleroom1_yangd_26.cn2": "Room 26",
"castleroom1_yangd_27.cn2": "Room 27",
"castleroom1_yangd_28.cn2": "Room 28",
"castleroom1_yangd_29.cn2": "Room 29",
"castleroom1_yangd_30.cn2": "Room 30",
"castleroom1_yangd_31.cn2": "Room 31",
"castleroom1_yangd_32.cn2": "Room 32",
"castleroom1_yangd_33.cn2": "Room 33",
"castleroom1_yangd_34.cn2": "Room 34",
"castleroom1_yangd_35.cn2": "Room 35",
"castleroom1_yangd_36.cn2": "Room 36",
"castleroom2_developer_room_01.cn2": "Room 2",
"castleroom2_developer_room_02.cn2": "Room 3",
"castleroom2_developer_room_03.cn2": "Room 4",
"castleroom2_lunar_subterrane_04.cn2": "Room 2",
"cave1_adamant_isle_01.cn2": "Floor 1",
"cave1_adamant_isle_02.cn2": "Floor 2",
"cave1_adamant_isle_03.cn2": "Floor 3",
"cave1_adamant_isle_04.cn2": "Floor 4",
"cave1_adamant_isle_05.cn2": "Floor 5",
"cave1_adamant_isle_06.cn2": "Floor 6",
"cave1_adamant_isle_07.cn2": "Floor 7",
"cave1_adamant_isle_08.cn2": "Floor 8",
"cave1_agart_mine_01.cn2": "Floor 4",
"cave1_agart_mine_02.cn2": "Floor 5",
"cave1_agart_mine_03.cn2": "Floor 6",
"cave1_agart_mine_04.cn2": "Floor 7",
"cave1_agart_mine_05.cn2": "Floor 8",
"cave1_agart_mine_06.cn2": "Floor 9",
"cave1_ancient_waterway_01.cn2": "Floor 8",
"cave1_ancient_waterway_02.cn2": "Floor 9",
"cave1_ancient_waterway_03.cn2": "Floor 10",
"cave1_ancient_waterway_04.cn2": "Floor 11",
"cave1_ancient_waterway_05.cn2": "Floor 12",
"cave1_ancient_waterway_06.cn2": "Floor 13",
"cave1_antlion_01.cn2": "Floor 1 (entrance)",
"cave1_antlion_02.cn2": "Side room off Floor 1",
"cave1_antlion_03.cn2": "Floor 2",
"cave1_antlion_04.cn2": "Floor 4",
"cave1_antlion_05.cn2": "Floor 3",
"cave1_caid_01.cn2": "Floor 1",
"cave1_caid_02.cn2": "Floor 2",
"cave1_ceodored_01.cn2": "Floor 1",
"cave1_ceodored_02.cn2": "Floor 2",
"cave1_ceodored_03.cn2": "Floor 3",
"cave1_ceodored_04.cn2": "Floor 4",
"cave1_ceodored_05.cn2": "Floor 5",
"cave1_ceodored_06.cn2": "Floor 6",
"cave1_ceodored_07.cn2": "Floor 7",
"cave1_dwarven_minepath_01.cn2": "Floor 1",
"cave1_dwarven_minepath_02.cn2": "Floor 2",
"cave1_lunar_ruins_01.cn2": "Floor 3",
"cave1_lunar_ruins_02.cn2": "Floor 1",
"cave1_lunar_ruins_03.cn2": "Floor 2",
"cave1_mist_01.cn2": "Floor 1 (entrance)",
"cave1_mist_02.cn2": "Floor 6",
"cave1_mist_03.cn2": "Floor 7",
"cave1_mist_04.cn2": "Floor 8",
"cave1_mist_05.cn2": "Floor 9",
"cave1_mist_06.cn2": "Floor 10",
"cave1_mist_07.cn2": "Floor 11",
"cave1_mist_08.cn2": "Floor 12",
"cave1_mist_09.cn2": "Floor 1 (story scene)",
"cave1_pald_01.cn2": "Floor 1",
"cave1_pald_02.cn2": "Floor 2",
"cave1_pald_03.cn2": "Floor 3",
"cave1_pald_04.cn2": "Floor 4",
"cave1_troia_castle_waterway_01.cn2": "Floor 1",
"cave1_troia_castle_waterway_02.cn2": "Floor 2",
"cave1_troia_castle_waterway_03.cn2": "Floor 3",
"cave1_troia_castle_waterway_04.cn2": "Floor 4",
"cave1_troia_castle_waterway_05.cn2": "Floor 5",
"cave1_troia_castle_waterway_06.cn2": "Floor 6",
"cave1_troia_castle_waterway_07.cn2": "Floor 7",
"cave1_underground_waterway_01.cn2": "Floor 14",
"cave1_underground_waterway_02.cn2": "Floor 4",
"cave1_underground_waterway_03.cn2": "Floor 1 (entrance)",
"cave1_underground_waterway_03_.cn2": "Floor 1 (story scene)",
"cave1_underground_waterway_04.cn2": "Floor 15",
"cave1_underground_waterway_05.cn2": "Floor 16",
"cave1_underground_waterway_06.cn2": "Floor 2 (entrance)",
"cave1_underground_waterway_07.cn2": "Side room off Floor 2",
"cave1_underground_waterway_08.cn2": "Floor 5",
"cave1_underground_waterway_09.cn2": "Side room off Floor 5",
"cave1_underground_waterway_10.cn2": "Floor 7",
"cave1_underground_waterway_11.cn2": "Floor 6",
"cave1_underground_waterway_12.cn2": "Floor 3 (entrance)",
"cave1_underground_waterway_13.cn2": "Floor 17",
"cave1_underground_waterway_14.cn2": "Floor 18",
"cave1_underground_waterway_15.cn2": "Floor 19",
"cave1_underground_waterway_16.cn2": "Floor 20",
"cave1_underground_waterway_17.cn2": "Floor 21",
"cave1_underground_waterway_18.cn2": "Floor 22",
"cave1_underground_waterway_19.cn2": "Floor 23",
"cave1_underground_waterway_20.cn2": "Floor 24",
"cave1_underground_waterway_21.cn2": "Floor 25",
"cave1water_cave_eblan_01.cn2": "Floor 1 (story scene)",
"cave1water_cave_eblan_02.cn2": "Floor 3",
"cave1water_cave_eblan_03.cn2": "Floor 4",
"cave1water_cave_eblan_04.cn2": "Floor 5",
"cave1water_cave_eblan_05.cn2": "Floor 6",
"cave1water_cave_eblan_06.cn2": "Floor 3 (story scene)",
"cave1water_cave_eblan_07.cn2": "Floor 1 (entrance)",
"cave1water_cave_eblan_08.cn2": "Floor 2",
"cave1water_cave_ordeals_01.cn2": "Floor 4",
"cave1water_cave_ordeals_02.cn2": "Floor 6",
"cave1water_cave_ordeals_03.cn2": "Floor 8",
"cave1water_cave_ordeals_04.cn2": "Floor 9",
"cave1water_cave_ordeals_05.cn2": "Floor 10",
"cave1water_cave_ordeals_06.cn2": "Floor 11",
"cave1water_cave_ordeals_07.cn2": "Floor 12",
"cave1water_cave_ordeals_08.cn2": "Floor 13",
"cave1water_edged_01.cn2": "Floor 3",
"cave1water_edged_02.cn2": "Floor 4",
"cave2_agart_cavity_01.cn2": "Floor 1",
"cave2_agart_cavity_02.cn2": "Floor 2",
"cave2_agart_cavity_03.cn2": "Floor 3",
"cave2_dragonknights_01.cn2": "Floor 1",
"cave2_lodestone_01.cn2": "Floor 1 (entrance)",
"cave2_lodestone_02.cn2": "Floor 2",
"cave2_lodestone_03.cn2": "Floor 4",
"cave2_lodestone_04.cn2": "Floor 3",
"cave2_lodestone_05.cn2": "Floor 5",
"cave2_lodestone_06.cn2": "Floor 7",
"cave2_lodestone_07.cn2": "Floor 6",
"cave2_lodestone_08.cn2": "Floor 8",
"cave2_lodestone_09.cn2": "Floor 1 (story scene)",
"cave2_lodestone_10.cn2": "Floor 6 (story scene)",
"cave2_lodestone_11.cn2": "Floor 9",
"cave2_lodestone_12.cn2": "Floor 5 (story scene)",
"cave2_lodestone_13.cn2": "Floor 10",
"cave2_lunar_ruins_01.cn2": "Floor 14",
"cave2_lunar_ruins_02.cn2": "Floor 15",
"cave2_memory_floor_02.cn2": "Floor 1",
"cave2_memory_floor_03.cn2": "Floor 2",
"cave2_memory_floor_04.cn2": "Side room off Floor 1",
"cave2_paladins_trial_01.cn2": "Floor 2",
"cave2_paladins_trial_02.cn2": "Floor 1",
"cave2_pald_01.cn2": "Floor 5",
"cave2_passage_eidolons_01.cn2": "Floor 1",
"cave2_rydiad_01.cn2": "Floor 1",
"cave2_rydiad_02.cn2": "Floor 2",
"cave2_rydiad_03.cn2": "Floor 3",
"cave2_rydiad_04.cn2": "Floor 4",
"cave2_rydiad_05.cn2": "Floor 5",
"cave2_rydiad_06.cn2": "Floor 6",
"cave2_rydiad_07.cn2": "Floor 7",
"cave2_rydiad_08.cn2": "Floor 8",
"cave2_rydiad_09.cn2": "Floor 9",
"cave2_rydiad_10.cn2": "Floor 10",
"cave2_sealed_cave_01.cn2": "Side room off Floor 1 (story scene)",
"cave2_sealed_cave_02.cn2": "Floor 1",
"cave2_sealed_cave_03.cn2": "Floor 2",
"cave2_sealed_cave_04.cn2": "Floor 3",
"cave2_sealed_cave_05.cn2": "Floor 5",
"cave2_sealed_cave_06.cn2": "Floor 4",
"cave2_sealed_cave_07.cn2": "Floor 8",
"cave2_sealed_cave_08.cn2": "Floor 7",
"cave2_sealed_cave_09.cn2": "Side room off Floor 4",
"cave2_sealed_cave_10.cn2": "Floor 9",
"cave2_sealed_cave_11.cn2": "Floor 10",
"cave2_sealed_cave_12.cn2": "Floor 12",
"cave2_sealed_cave_13.cn2": "Floor 11",
"cave2_sealed_cave_14.cn2": "Floor 13",
"cave2_sealed_cave_15.cn2": "Floor 14",
"cave2_sealed_cave_16.cn2": "Floor 15",
"cave2_sealed_cave_17.cn2": "Floor 16",
"cave2_sealed_cave_18.cn2": "Floor 6",
"cave2_sealed_cave_19.cn2": "Floor 17",
"cave2_sealed_cave_20.cn2": "Floor 18",
"cave2_sealed_cave_21.cn2": "Side room off Floor 1",
"crystal1_baron_castle_01.cn2": "Crystal Room",
"crystal1_cave_ordeals_01.cn2": "Crystal Room",
"crystal1_crystal_palace_01.cn2": "Crystal Room",
"crystal1_crystal_palace_02.cn2": "Crystal Room",
"crystal1_crystal_palace_03.cn2": "Crystal Room",
"crystal1_damcyan_02.cn2": "Crystal Room",
"crystal1_devil_load_01.cn2": "Floor 1",
"crystal1_devil_load_02.cn2": "Floor 2",
"crystal1_devil_load_03.cn2": "Floor 3",
"crystal1_devil_load_04.cn2": "Floor 4",
"crystal1_dragonknights_trial_01.cn2": "Crystal Room",
"crystal1_edged_01.cn2": "Crystal Room",
"crystal1_lodestone_01.cn2": "Crystal Room",
"crystal1_mount_ordeals_01.cn2": "Crystal Room",
"crystal1_mount_ordeals_02.cn2": "Crystal Room",
"crystal1_mysidia_01.cn2": "Crystal Room",
"crystal1_mysidia_02.cn2": "Crystal Room (story scene)",
"crystal1_mysidia_03.cn2": "Crystal Room (story scene)",
"crystal1_new_developer_room_01.cn2": "Crystal Room",
"crystal1_pald_01.cn2": "Crystal Room",
"crystal1_pald_02.cn2": "Crystal Room",
"crystal1_sealed_cave_01.cn2": "Crystal Room",
"crystal1_tower_babil_01.cn2": "Crystal Room",
"crystal1_troia_castle_03.cn2": "Crystal Room (story scene)",
"crystal2_gold1_01.cn2": "Floor 7",
"crystal2_gold2_01.cn2": "Floor 13",
"crystal2_gold2_02.cn2": "Floor 14",
"crystal2_gold2_03.cn2": "Floor 15",
"crystal2_lunar_ruins_01.cn2": "Crystal Room",
"crystal2_lunar_ruins_02.cn2": "Crystal Room",
"crystal2_lunar_subterrane_18.cn2": "Floor 12",
"crystal2_lunar_subterrane_19.cn2": "Floor 13",
"crystal2_lunar_subterrane_20.cn2": "Floor 14",
"crystal2_lunar_subterrane_21.cn2": "Floor 15",
"crystal2_lunar_subterrane_22.cn2": "Floor 16",
"crystal2_lunar_subterrane_24.cn2": "Floor 18",
"crystal2_lunar_subterrane_25.cn2": "Floor 19",
"crystal2_lunar_subterrane_26.cn2": "Floor 20",
"crystal2_lunar_subterrane_27.cn2": "Floor 21",
"crystal2_lunar_subterrane_28.cn2": "Floor 22",
"crystal2_lunar_subterrane_29.cn2": "Floor 23",
"crystal2_memory_floor_02.cn2": "Crystal Room",
"dcastle1_baron_castle_01.cn2": "Floor 6",
"dcastle1_damcyan_01.cn2": "Floor 10",
"dcastle1_fabul_01.cn2": "Room 1 (story scene)",
"dcastle1_ta_eblan_castle_01.cn2": "Floor 11",
"dcastle1_troia_castle_01.cn2": "Room 1 (story scene)",
"dcastleroom1_baron_castle_01.cn2": "Floor 1",
"dcastleroom1_baron_castle_02.cn2": "Floor 2",
"dcastleroom1_baron_castle_03.cn2": "Floor 3",
"dcastleroom1_baron_castle_04.cn2": "Floor 4",
"dcastleroom1_baron_castle_05.cn2": "Floor 5",
"dcastleroom1_fabul_01.cn2": "Room 2 (story scene)",
"dcastleroom1_fabul_02.cn2": "Floor 1",
"dcastleroom1_fabul_03.cn2": "Armor & Weapon Shop (story scene)",
"dcastleroom1_fabul_04.cn2": "Room 4 (story scene)",
"dcastleroom1_fabul_05.cn2": "Room 7 (story scene)",
"dcastleroom1_fabul_06.cn2": "Room 3 (story scene)",
"dcastleroom1_fabul_07.cn2": "Room 6 (story scene)",
"dcastleroom1_fabul_08.cn2": "Room 9 (story scene)",
"dcastleroom1_fabul_09.cn2": "Room 5 (story scene)",
"dcastleroom1_fabul_10.cn2": "Room 8 (story scene)",
"dcastleroom1_fabul_11.cn2": "Room 10 (story scene)",
"dcastleroom1_ta_eblan_castle_01.cn2": "Floor 7",
"dcastleroom1_ta_eblan_castle_02.cn2": "Floor 8",
"dcastleroom1_ta_eblan_castle_03.cn2": "Floor 9",
"dcastleroom1_ta_eblan_castle_04.cn2": "Room 4 (story scene)",
"dcastleroom1_ta_eblan_castle_05.cn2": "Room 10 (story scene)",
"dcastleroom1_ta_eblan_castle_06.cn2": "Room 6 (story scene)",
"dcastleroom1_ta_eblan_castle_07.cn2": "Room 12 (story scene)",
"dcastleroom1_ta_eblan_castle_08.cn2": "Floor 10",
"dcastleroom1_troia_castle_01.cn2": "Room 3 (story scene)",
"dcastleroom1_troia_castle_02.cn2": "Room 9 (story scene)",
"dcastleroom1_troia_castle_03.cn2": "Room 5 (story scene)",
"dcastleroom2_damcyan_01.cn2": "Floor 1",
"dcastleroom2_damcyan_02.cn2": "Floor 2",
"dcastleroom2_damcyan_03.cn2": "Floor 3",
"dcastleroom2_damcyan_04.cn2": "Floor 4",
"dcastleroom2_damcyan_05.cn2": "Floor 5",
"dcastleroom2_damcyan_06.cn2": "Floor 6",
"dcastleroom2_damcyan_07.cn2": "Floor 7",
"dcastleroom2_damcyan_08.cn2": "Floor 8",
"dcastleroom2_damcyan_09.cn2": "Floor 9",
"dtown_agart_01.cn2": "Room 1 (story scene)",
"dtown_agart_02.cn2": "Room 3 (story scene)",
"dtown_baron_01.cn2": "Floor 1",
"dtown_chocobo_01.cn2": "Room 1 (story scene)",
"dtown_kaipo_01.cn2": "Floor 1",
"dtown_mist_01.cn2": "Floor 1",
"dtown_mysidia_01.cn2": "Room 1 (story scene)",
"dtown_mythril_01.cn2": "Room 1 (story scene)",
"dtown_troia_01.cn2": "Room 2 (story scene)",
"last1_depths3_01.cn2": "Floor 38",
"last1_depths3_02.cn2": "Floor 39",
"last1_depths3_03.cn2": "Floor 40",
"last1_depths3_04.cn2": "Floor 41",
"last1_depths3_05.cn2": "Floor 42",
"last1_depths3_06.cn2": "Floor 43",
"last1_depths3_07.cn2": "Floor 44",
"last1_depths3_08.cn2": "Floor 45",
"last1_depths3_09.cn2": "Floor 46",
"last1_depths3_10.cn2": "Floor 47",
"last2_depths1_01.cn2": "Floor 18",
"last2_depths1_02.cn2": "Floor 19",
"last2_depths1_03.cn2": "Floor 20",
"last2_depths1_04.cn2": "Floor 21",
"last2_depths1_05.cn2": "Floor 22",
"last2_depths1_06.cn2": "Floor 7",
"last2_depths1_07.cn2": "Floor 8",
"last2_depths1_08.cn2": "Floor 9",
"last2_depths1_09.cn2": "Floor 10",
"last2_depths1_10.cn2": "Floor 11",
"last2_depths1_11.cn2": "Floor 12",
"last2_depths1_12.cn2": "Floor 13",
"last2_depths1_13.cn2": "Floor 14",
"last2_depths1_14.cn2": "Floor 15",
"last2_depths1_15.cn2": "Floor 16",
"last2_depths1_16.cn2": "Floor 1",
"last2_depths1_17.cn2": "Floor 2",
"last2_depths1_18.cn2": "Floor 3",
"last2_depths1_19.cn2": "Floor 4",
"last2_depths1_20.cn2": "Floor 5",
"last2_depths1_21.cn2": "Floor 17",
"last2_depths1_22.cn2": "Floor 6",
"last2_depths2_01.cn2": "Floor 27",
"last2_depths2_02.cn2": "Floor 28",
"last2_depths2_03.cn2": "Floor 30",
"last2_depths2_04.cn2": "Floor 31",
"last2_depths2_05.cn2": "Floor 32",
"last2_depths2_06.cn2": "Floor 33",
"last2_depths2_07.cn2": "Floor 34",
"last2_depths2_08.cn2": "Floor 35",
"last2_depths2_09.cn2": "Floor 36",
"last2_depths2_10.cn2": "Floor 23",
"last2_depths2_11.cn2": "Floor 24",
"last2_depths2_12.cn2": "Floor 25",
"last2_depths2_13.cn2": "Floor 26",
"last2_depths2_14.cn2": "Floor 29",
"last2_depths2_15.cn2": "Floor 37",
"last3_depths3_11.cn2": "Floor 48",
"last3_depths3_12.cn2": "Floor 49",
"last3_depths3_13.cn2": "Floor 50",
"last3_depths3_14.cn2": "Floor 51",
"last3_depths3_15.cn2": "Floor 52",
"llusiontown_lunar_ruins_01.cn2": "Room 2",
"llusiontown_lunar_subterrane_01.cn2": "Room 8",
"llusiontown_memory_floor_01.cn2": "Room 1",
"llusiontown_passage_eidolons_01.cn2": "Room 1 (entrance)",
"llusiontown_passage_eidolons_02.cn2": "Room 2",
"llusiontown_passage_eidolons_03.cn2": "Room 3",
"llusiontown_passage_eidolons_04.cn2": "Room 2 (story scene)",
"machine1_edged_01.cn2": "Floor 1",
"machine1_edged_02.cn2": "Floor 2",
"machine1_giant_babil_01.cn2": "Floor 11",
"machine1_giant_babil_02.cn2": "Floor 12",
"machine1_lunar_ruins_01.cn2": "Floor 13",
"machine1_memory_floor_01.cn2": "Floor 4",
"machine1_memory_floor_02.cn2": "Floor 5",
"machine1_new_developer_room_01.cn2": "Floor 1",
"machine1_tower_babil_01.cn2": "Floor 12",
"machine1_tower_babil_02.cn2": "Floor 13",
"machine1_tower_babil_03.cn2": "Floor 14",
"machine1_tower_babil_04.cn2": "Floor 15",
"machine1_tower_babil_05.cn2": "Floor 16",
"machine1_tower_babil_06.cn2": "Floor 1 (entrance)",
"machine1_tower_babil_07.cn2": "Floor 2",
"machine1_tower_babil_08.cn2": "Floor 4",
"machine1_tower_babil_09.cn2": "Floor 3",
"machine1_tower_babil_10.cn2": "Floor 5",
"machine1_tower_babil_11.cn2": "Floor 6",
"machine1_tower_babil_12.cn2": "Side room off Floor 5",
"machine1_tower_babil_13.cn2": "Floor 7",
"machine1_tower_babil_14.cn2": "Floor 10",
"machine1_tower_babil_15.cn2": "Floor 9",
"machine1_tower_babil_16.cn2": "Floor 8",
"machine1_tower_babil_17.cn2": "Floor 11",
"machine1_tower_babil_18.cn2": "Side room off Floor 14",
"machine1_tower_babil_19.cn2": "Floor 17",
"machine1_tower_babil_20.cn2": "Floor 18",
"machine1_tower_babil_21.cn2": "Floor 19",
"machine1_tower_babil_22.cn2": "Floor 20",
"machine1_zot_01.cn2": "Floor 1",
"machine1_zot_02.cn2": "Floor 2",
"machine1_zot_03.cn2": "Floor 3",
"machine1_zot_04.cn2": "Floor 4",
"machine1_zot_05.cn2": "Floor 5",
"machine1_zot_06.cn2": "Side room off Floor 5",
"machine1_zot_07.cn2": "Floor 6",
"machine1_zot_08.cn2": "Floor 7",
"machine2_giant_babil_01.cn2": "Floor 8",
"machine2_giant_babil_02.cn2": "Floor 1",
"machine2_giant_babil_03.cn2": "Floor 2",
"machine2_giant_babil_04.cn2": "Floor 3",
"machine2_giant_babil_05.cn2": "Floor 4",
"machine2_giant_babil_06.cn2": "Floor 5",
"machine2_giant_babil_07.cn2": "Floor 6",
"machine2_giant_babil_08.cn2": "Floor 7",
"machine2_giant_babil_09.cn2": "Floor 9",
"machine2_giant_babil_10.cn2": "Floor 10",
"machine2_memory_floor_01.cn2": "Floor 1",
"machine2_memory_floor_02.cn2": "Floor 2",
"machine2_memory_floor_03.cn2": "Floor 3",
"moonway_gold1_01.cn2": "Floor 1",
"moonway_gold1_02.cn2": "Floor 2",
"moonway_gold1_03.cn2": "Floor 3",
"moonway_gold1_04.cn2": "Floor 4",
"moonway_gold1_05.cn2": "Floor 5",
"moonway_gold1_06.cn2": "Floor 6",
"moonway_gold2_01.cn2": "Floor 8",
"moonway_gold2_02.cn2": "Floor 9",
"moonway_gold2_03.cn2": "Floor 10",
"moonway_gold2_04.cn2": "Floor 11",
"moonway_gold2_05.cn2": "Floor 12",
"moonway_lair_father_01.cn2": "Floor 1",
"moonway_lair_father_02.cn2": "Floor 2",
"moonway_lair_father_03.cn2": "Floor 3",
"moonway_lunar_ruins_01.cn2": "Floor 4",
"moonway_lunar_ruins_02.cn2": "Floor 5",
"moonway_lunar_ruins_03.cn2": "Floor 6",
"moonway_lunar_ruins_04.cn2": "Floor 7",
"moonway_lunar_ruins_05.cn2": "Floor 8",
"moonway_lunar_ruins_06.cn2": "Floor 9",
"moonway_lunar_ruins_07.cn2": "Floor 10",
"moonway_lunar_ruins_08.cn2": "Floor 11",
"moonway_lunar_ruins_09.cn2": "Floor 12",
"moonway_lunar_subterrane_01.cn2": "Floor 1 (entrance)",
"moonway_lunar_subterrane_02.cn2": "Floor 2",
"moonway_lunar_subterrane_03.cn2": "Floor 3",
"moonway_lunar_subterrane_04.cn2": "Floor 4",
"moonway_lunar_subterrane_05.cn2": "Side room off Floor 4",
"moonway_lunar_subterrane_06.cn2": "Floor 6",
"moonway_lunar_subterrane_07.cn2": "Floor 5",
"moonway_lunar_subterrane_08.cn2": "Side room off Floor 5",
"moonway_lunar_subterrane_09.cn2": "Side room off Floor 5",
"moonway_lunar_subterrane_10.cn2": "Floor 7",
"moonway_lunar_subterrane_11.cn2": "Floor 9",
"moonway_lunar_subterrane_12.cn2": "Floor 8",
"moonway_lunar_subterrane_13.cn2": "Floor 10",
"moonway_lunar_subterrane_14.cn2": "Floor 11",
"moonway_lunar_subterrane_15.cn2": "Side room off Floor 11",
"moonway_lunar_subterrane_16.cn2": "Side room off Floor 11",
"moonway_lunar_subterrane_17.cn2": "Side room off Floor 11",
"moonway_lunar_subterrane_23.cn2": "Floor 6 (story scene)",
"moonway_lunar_subterrane_30.cn2": "Floor 17",
"moonway_lunar_subterrane_31.cn2": "Floor 5 (story scene)",
"moonway_lunar_subterrane_32.cn2": "Floor 3 (story scene)",
"moonway_lunar_tunnel_01.cn2": "Floor 1",
"moonway_lunar_tunnel_02.cn2": "Floor 2",
"moonway_lunar_tunnel_03.cn2": "Floor 3",
"moonway_lunar_tunnel_04.cn2": "Floor 4",
"moonway_memory_floor_01.cn2": "Floor 2",
"mountain_cave_ordeals_01.cn2": "Floor 1 (entrance)",
"mountain_lunar_subterrane_01.cn2": "Floor 24",
"mountain_memory_floor_01.cn2": "Floor 1",
"mountain_memory_floor_02.cn2": "Floor 1",
"mountain_mist_01.cn2": "Floor 2",
"mountain_mist_02.cn2": "Floor 3",
"mountain_mist_03.cn2": "Floor 4",
"mountain_mist_04.cn2": "Floor 5",
"mountain_mist_cliff_01.cn2": "Floor 1",
"mountain_mist_cliff_02.cn2": "Floor 2",
"mountain_mist_cliff_03.cn2": "Floor 3",
"mountain_mist_cliff_04.cn2": "Floor 4",
"mountain_mist_cliff_05.cn2": "Floor 5",
"mountain_mist_cliff_06.cn2": "Floor 6",
"mountain_mist_cliff_07.cn2": "Floor 7",
"mountain_mount_hobs_01.cn2": "Floor 1 (entrance)",
"mountain_mount_hobs_02.cn2": "Floor 3",
"mountain_mount_hobs_03.cn2": "Floor 4",
"mountain_mount_hobs_04.cn2": "Floor 2 (entrance)",
"mountain_mount_hobs_05.cn2": "Floor 6",
"mountain_mount_hobs_06.cn2": "Floor 7",
"mountain_mount_hobs_07.cn2": "Floor 5",
"mountain_mount_hobs_08.cn2": "Floor 8",
"mountain_mount_hobs_09.cn2": "Floor 9",
"mountain_mount_hobs_10.cn2": "Floor 10",
"mountain_mount_hobs_11.cn2": "Floor 11",
"mountain_mount_ordeals_01.cn2": "Floor 2 (entrance)",
"mountain_mount_ordeals_02.cn2": "Floor 3",
"mountain_mount_ordeals_03.cn2": "Floor 5",
"mountain_mount_ordeals_04.cn2": "Floor 7",
"mountain_mount_ordeals_05.cn2": "Floor 14",
"mountain_mount_ordeals_06.cn2": "Floor 15",
"mountain_mount_ordeals_07.cn2": "Floor 16",
"mountain_mount_ordeals_08.cn2": "Floor 17",
"mountain_mount_ordeals_09.cn2": "Floor 18",
"mountain_mount_ordeals_10.cn2": "Floor 19",
"mountain_mount_ordeals_11.cn2": "Floor 20",
"mountain_mount_ordeals_12.cn2": "Floor 21",
"mountain_paladins_trial_01.cn2": "Floor 3",
"mountain_pald_01.cn2": "Floor 6",
"mountain_tower_babil_01.cn2": "Floor 21",
"ship_adamant_forest_01.cn2": "Room 1",
"ship_adamant_forest_02.cn2": "Room 2",
"ship_adamant_forest_03.cn2": "Room 3",
"ship_adamant_forest_04.cn2": "Room 4",
"ship_adamant_forest_05.cn2": "Room 5",
"ship_adamant_forest_06.cn2": "Room 6",
"ship_adamant_forest_07.cn2": "Room 7",
"ship_adamant_forest_08.cn2": "Room 8",
"ship_adamant_forest_09.cn2": "Room 9",
"ship_adamant_forest_10.cn2": "Room 10",
"ship_adamant_forest_11.cn2": "Room 11",
"ship_adamant_forest_12.cn2": "Room 12",
"ship_adamant_forest_13.cn2": "Room 13",
"ship_adamant_forest_14.cn2": "Room 14",
"ship_baron_castle_03.cn2": "Room 29",
"ship_baron_castle_04.cn2": "Room 30",
"ship_dwarven_01.cn2": "Room 25",
"ship_fabul_01.cn2": "Room 16",
"ship_fabul_02.cn2": "Room 15",
"ship_falcon_01.cn2": "Room 3",
"ship_falcon_02.cn2": "Room 4",
"ship_falcon_03.cn2": "Room 5",
"ship_falcon_04.cn2": "Room 6",
"ship_falcon_05.cn2": "Room 7",
"ship_falcon_06.cn2": "Room 1",
"ship_falcon_07.cn2": "Room 8",
"ship_falcon_08.cn2": "Room 9",
"ship_falcon_09.cn2": "Room 2",
"ship_falcon_10.cn2": "Room 10",
"ship_falcon_13.cn2": "Room 11",
"ship_falcon_14.cn2": "Room 12",
"ship_falcon_15.cn2": "Room 13",
"ship_giant_babil_01.cn2": "Room 1",
"ship_pald_01.cn2": "Room 5",
"ship_passage_eidolons_01.cn2": "Room 12",
"ship_redwing2_01.cn2": "Room 14",
"ship_redwing_01.cn2": "Room 2",
"ship_redwing_02.cn2": "Room 3",
"ship_redwing_03.cn2": "Room 1 (entrance)",
"ship_redwing_04.cn2": "Room 4",
"ship_redwing_05.cn2": "Room 5",
"ship_redwing_06.cn2": "Room 6",
"ship_redwing_07.cn2": "Room 7",
"ship_redwing_08.cn2": "Room 8",
"ship_redwing_09.cn2": "Room 9",
"ship_redwing_10.cn2": "Room 10",
"ship_redwing_11.cn2": "Room 11",
"ship_redwing_12.cn2": "Room 12",
"ship_redwing_13.cn2": "Room 13",
"ship_tomra_01.cn2": "Room 6",
"ship_tower_babil_01.cn2": "Room 1",
"ship_tower_babil_02.cn2": "Room 4",
"ship_tower_babil_03.cn2": "Room 2",
"ship_tower_babil_04.cn2": "Room 3",
"ship_troia_castle_01.cn2": "Room 19",
"town_agart_01.cn2": "Room 1 (entrance)",
"town_agart_03.cn2": "Room 11",
"town_baron_01.cn2": "Room 1 (entrance)",
"town_caid_01.cn2": "Room 3",
"town_caid_02.cn2": "Room 1",
"town_caid_03.cn2": "Room 2",
"town_chocobo_03.cn2": "Room 1 (story scene)",
"town_chocobo_04.cn2": "Room 2 (story scene)",
"town_dragonknights_trial_01.cn2": "Room 2",
"town_kaipo_01.cn2": "Room 1 (entrance)",
"town_kaipo_02.cn2": "Room 6",
"town_kaipo_03.cn2": "Room 7",
"town_kokkols_forge_01.cn2": "Room 1 (entrance)",
"town_lodestone_01.cn2": "Room 1",
"town_lunar_ruins_01.cn2": "Room 3",
"town_lunar_ruins_02.cn2": "Room 4",
"town_lunar_ruins_03.cn2": "Room 10",
"town_lunar_ruins_04.cn2": "Room 11",
"town_lunar_ruins_05.cn2": "Room 19",
"town_lunar_ruins_06.cn2": "Room 18",
"town_lunar_ruins_07.cn2": "Room 12",
"town_lunar_ruins_08.cn2": "Room 13",
"town_lunar_ruins_09.cn2": "Room 9",
"town_lunar_ruins_10.cn2": "Room 14",
"town_lunar_subterrane_01.cn2": "Room 11",
"town_mist_01.cn2": "Room 1 (entrance)",
"town_mist_02.cn2": "Room 6",
"town_mist_03.cn2": "Room 1 (story scene)",
"town_mist_04.cn2": "Room 1 (story scene)",
"town_mist_05.cn2": "Room 1 (story scene)",
"town_mysidia_01.cn2": "Room 1 (entrance)",
"town_mysidia_02.cn2": "Room 9",
"town_mythril_01.cn2": "Room 1 (entrance)",
"town_paladins_trial_01.cn2": "Room 11",
"town_paladins_trial_02.cn2": "Room 12",
"town_pald_01.cn2": "Room 4",
"town_pord_01.cn2": "Room 2",
"town_tomra_01.cn2": "Room 1 (entrance)",
"town_tomra_02.cn2": "Room 1 (story scene)",
"town_troia_01.cn2": "Room 2 (entrance)",
"town_underground_waterway_01.cn2": "Room 1",
"townroom_d_baron_01.cn2": "Room 1",
"townroom_d_baron_02.cn2": "Room 2",
"townroom_dragonknights_trial_01.cn2": "Room 1",
"townroom_dragonknights_trial_03.cn2": "Room 4",
"townroom_dragonknights_trial_04.cn2": "Room 3",
"townroom_dragonknights_trial_05.cn2": "Room 5",
"townroom_dragonknights_trial_06.cn2": "Room 7",
"townroom_kokkols_forge_02.cn2": "Room 2",
"townroom_lunar_ruins_01.cn2": "Room 15",
"townroom_lunar_ruins_02.cn2": "Room 20",
"townroom_lunar_ruins_03.cn2": "Room 16",
"townroom_lunar_ruins_04.cn2": "Room 17",
"townroom_lunar_ruins_05.cn2": "Room 6",
"townroom_lunar_ruins_06.cn2": "Room 7",
"townroom_lunar_ruins_07.cn2": "Room 5",
"townroom_lunar_ruins_08.cn2": "Room 8",
"townroom_lunar_subterrane_01.cn2": "Room 9",
"townroom_lunar_subterrane_02.cn2": "Room 10",
"townroom_paladins_trial_01.cn2": "Room 7",
"townroom_paladins_trial_02.cn2": "Room 8",
"townroom_paladins_trial_03.cn2": "Room 9",
"townroom_paladins_trial_04.cn2": "Room 10",
"townroom_pord_01.cn2": "Room 1",
"underground_developer_room_01.cn2": "Floor 2",
"underground_developer_room_02.cn2": "Floor 3",
"underground_developer_room_03.cn2": "Floor 4",
"underground_lunar_ruins_01.cn2": "Floor 16",
"underground_memory_floor_01.cn2": "Floor 1",
"underground_sylphs_01.cn2": "Floor 1 (entrance)",
"underground_sylphs_02.cn2": "Floor 2",
"underground_sylphs_03.cn2": "Floor 3",
"underground_sylphs_04.cn2": "Floor 4",
"underground_sylphs_05.cn2": "Floor 5",
"underground_sylphs_06.cn2": "Floor 6"
};
var FF4_SHOPKINDS = [0, 1, 2, 0, 1, 0, 1, 2, 0, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 2, 0, 1, 2, 2, 0, 1, 2, 2, 0, 2, 2, 2, 0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 2, 2];
var FF4_MAPINDEX = {};
var FF4_POTS = {"CN_CaiD": {"town_o_base.tm2": [[15, 49, -2, 0, 1], [144, 49, -2, 0, 1], [145, 49, -2, 0, 1], [236, 254, 0, 1, 0], [241, 102, 0, 0, 0], [250, 249, 0, 0, 0], [251, 252, 0, 0, 0]], "town_o_var.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "town_a_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1], [26, 193, 0, 0, 1], [27, 161, 0, 0, 1], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1]], "cave1_a_base.tm2": [[243, 72, 1, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_CeodoreD": {"cave1_d_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_EdgeD": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_GilD": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_GolD1": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_GolD2": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_PalD1": {"cave1_f_base.tm2": [[243, 72, 1, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_PalD2": {"cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_PalD3": {"town_a_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1], [26, 193, 0, 0, 1], [27, 161, 0, 0, 1], [174, 142, 0, 0, 1, ["town_a_var.tm2", 9]], [175, 7, 0, 0, 1, ["town_a_var.tm2", 9]], [190, 37, 0, 0, 1, ["town_a_var.tm2", 9], ["town_a_var.tm2", 25], null], [93, 21, 0, 0, 1, ["town_a_var.tm2", 9], ["town_a_var.tm2", 93], null]], "@maps": {"town_PalD_01.cn2": [[1, 28, 0], [1, 102, 0], [1, 473, 0], [1, 474, 0]]}}, "CN_PorD": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_a_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1], [26, 193, 0, 0, 1], [27, 161, 0, 0, 1], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_RydiaD": {"cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_YangD": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_adamant_forest": {"ship_c_base.tm2": [[158, 193, 0, 0, 0]]}, "CN_adamant_isle_cave": {"cave1_e_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_agart_cavity": {"cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_agart_mine": {"cave1_d_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_agart_village": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]]}, "CN_ancient_waterway": {"cave1_c_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_antlion_cave": {"cave1_b_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_baron_castle1": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_baron_castle2": {"ship_f_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_baron_d_castle": {"dcastleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "dcastleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_baron_d_town": {"dtown_a_base.tm2": [[15, 48, 0, 0, 1, ["dtown_a_var.tm2", 9]], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "dtown_a_var.tm2": [[25, 21, 0, 0, 1, ["dtown_a_var.tm2", 9]], [26, 7, 0, 0, 1, ["dtown_a_var.tm2", 9]], [27, 161, 0, 0, 1, ["dtown_a_var.tm2", 9]], [93, 172, 0, 0, 1], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1], [190, 37, 0, 0, 1]], "dtownroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 203, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "dtownroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 151, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "@maps": {"dtown_baron_01.cn2": [[0, 630, 417], [1, 630, 0], [1, 665, 0], [1, 687, 0], [1, 943, 0]]}}, "CN_baron_town": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]], "town_a_base.tm2": [[15, 48, 0, 0, 1, ["town_a_var.tm2", 9]], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1, ["town_a_var.tm2", 9]], [26, 193, 0, 0, 1, ["town_a_var.tm2", 9]], [27, 161, 0, 0, 1, ["town_a_var.tm2", 9]], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1]], "@maps": {"town_baron_01.cn2": [[0, 630, 417], [1, 630, 0], [1, 665, 0], [1, 687, 0], [1, 943, 0]]}}, "CN_bga_op": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_cave_eblan": {"castleroom1_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_b_var.tm2": [[108, 85, 0, 0, 0], [109, 159, 0, 0, 0], [120, 99, 0, 0, 0], [121, 102, 0, 0, 0]]}, "CN_chocobo": {"town_a_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1], [26, 193, 0, 0, 1], [27, 161, 0, 0, 1], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1]], "dtown_a_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "dtown_a_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 161, 0, 0, 1], [93, 172, 0, 0, 1], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1], [190, 37, 0, 0, 1]]}, "CN_cid1": {"cave2_c_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_cid2": {"town_g_base.tm2": [[15, 48, 0, 0, 1]], "town_g_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 23, 0, 0, 1]]}, "CN_cid3": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_damcyan": {"castleroom2_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom2_b_var.tm2": [[76, 51, 0, 0, 0], [108, 85, 0, 0, 0], [109, 51, 0, 0, 0], [121, 51, 0, 0, 0]]}, "CN_damcyan_d": {"dcastleroom2_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "dcastleroom2_b_var.tm2": [[76, 51, 0, 0, 0], [108, 85, 0, 0, 0], [109, 51, 0, 0, 0], [121, 51, 0, 0, 0]]}, "CN_developer_room": {"castleroom2_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0], [245, 30, 0, 0, 0]], "castleroom2_a_var.tm2": [[108, 85, 0, 0, 0], [109, 114, 0, 0, 0], [121, 114, 0, 0, 0]]}, "CN_dragon_trial1": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_a_base.tm2": [[15, 48, 0, 0, 1, ["town_a_var.tm2", 9]], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1, ["town_a_var.tm2", 9]], [26, 193, 0, 0, 1, ["town_a_var.tm2", 9]], [27, 161, 0, 0, 1, ["town_a_var.tm2", 9]], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]], "@maps": {"town_dragonknights_trial_01.cn2": [[0, 630, 417], [1, 630, 0], [1, 665, 0], [1, 687, 0], [1, 943, 0]]}}, "CN_dragon_trial2": {"cave2_c_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_dwarven1": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "castleroom2_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0], [245, 30, 0, 0, 0]], "castleroom2_a_var.tm2": [[108, 85, 0, 0, 0], [109, 114, 0, 0, 0], [121, 114, 0, 0, 0]]}, "CN_dwarven_minepath": {"cave1_a_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_eblan_castle": {"castleroom1_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_b_var.tm2": [[108, 85, 0, 0, 0], [109, 159, 0, 0, 0], [120, 99, 0, 0, 0], [121, 102, 0, 0, 0]]}, "CN_edge": {"underground_a_base.tm2": [[140, 125, 0, 0, 0]], "cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "castleroom2_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom2_b_var.tm2": [[76, 51, 0, 0, 0], [108, 85, 0, 0, 0], [109, 51, 0, 0, 0], [121, 51, 0, 0, 0]]}, "CN_enter_plz": {"ship_f_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_etc1": {"cave1_e_base.tm2": [[243, 72, 1, 0, 0]], "cave1_a_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_etc2": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_etc3": {"ship_f_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_fabul1": {"castleroom1_d_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_d_var.tm2": [[108, 85, 0, 0, 0], [109, 132, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_fabul2": {"ship_c_base.tm2": [[158, 193, 0, 0, 0]]}, "CN_fabul_d": {"dcastleroom1_d_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "dcastleroom1_d_var.tm2": [[108, 85, 0, 0, 0], [109, 132, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_falcon": {"ship_e_var.tm2": [[209, 4, 0, 0, 0], [210, 34, 0, 0, 0]], "ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_falcon2": {"ship_h_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_falcon3": {"ship_i_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_giant_babil2": {"ship_f_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_gilbart": {"cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "castleroom2_c_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom2_c_var.tm2": [[76, 51, 0, 0, 0], [108, 85, 0, 0, 0], [109, 14, 0, 0, 0], [121, 102, 0, 0, 0]]}, "CN_kaipo": {"townroom_b_base.tm2": [[21, 7, 0, 0, 0], [135, 134, 0, 1, 0]], "townroom_b_var.tm2": [[74, 111, 0, 1, 0], [244, 240, 0, 0, 0]], "town_g_base.tm2": [[15, 48, 0, 0, 1, ["town_g_var.tm2", 9]], [181, 48, 0, 0, 1, ["town_g_var.tm2", 9], ["town_g_base.tm2", 15], ["town_g_var.tm2", 9]]], "town_g_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1, ["town_g_var.tm2", 9]], [27, 23, 0, 0, 1]], "dtown_g_base.tm2": [[15, 48, 0, 0, 1, ["dtown_g_var.tm2", 9]], [181, 48, 0, 0, 1, ["dtown_g_var.tm2", 9], ["dtown_g_base.tm2", 15], ["dtown_g_var.tm2", 9]]], "dtown_g_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1, ["dtown_g_var.tm2", 9]], [27, 23, 0, 0, 1]], "@maps": {"town_kaipo_01.cn2": [[1, 387, 0], [1, 467, 0], [1, 501, 0], [1, 585, 0], [1, 586, 0]], "town_kaipo_02.cn2": [[1, 457, 0], [1, 543, 0], [1, 580, 0], [1, 673, 0], [1, 674, 0]], "town_kaipo_03.cn2": [[1, 494, 0], [1, 580, 0], [1, 617, 0], [1, 710, 0], [1, 711, 0]], "dtown_kaipo_01.cn2": [[1, 457, 0], [1, 543, 0], [1, 580, 0], [1, 673, 0], [1, 674, 0]]}}, "CN_kokkols_forge": {"townroom_c_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [192, 179, 0, 0, 0]], "townroom_c_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [75, 208, 0, 0, 0], [214, 208, 0, 0, 0], [229, 208, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_f_base.tm2": [[15, 70, -2, 0, 1]], "town_f_var.tm2": [[25, 151, -1, 0, 1], [27, 101, -2, 0, 1]]}, "CN_lair_father": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_learning_tower": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_lodestone": {"cave2_b_base.tm2": [[131, 158, 0, 0, 0]]}, "CN_lunar_ruins1": {"cave1_f_base.tm2": [[243, 72, 1, 0, 0]], "cave1_a_base.tm2": [[243, 72, 1, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_lunar_ruins2": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]], "underground_a_base.tm2": [[140, 125, 0, 0, 0]]}, "CN_lunar_ruins3": {"town_l_base.tm2": [[15, 48, 0, 0, 1, ["town_l_var.tm2", 9]]], "town_l_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 58, 0, 0, 1]], "townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "@maps": {"town_lunar_ruins_07.cn2": [[1, 212, 0]]}}, "CN_lunar_ruins4": {"cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_lunar_ruins5": {"town_m_base.tm2": [[15, 48, 0, 0, 1, ["town_m_var.tm2", 9]], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_m_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1, ["town_m_var.tm2", 9]], [27, 92, 0, 0, 1], [110, 31, 0, 0, 1], [126, 31, 0, 0, 1]], "town_f_base.tm2": [[15, 70, -2, 0, 1]], "town_f_var.tm2": [[25, 151, -1, 0, 1], [27, 101, -2, 0, 1]], "@maps": {"town_lunar_ruins_06.cn2": [[1, 336, 0]], "town_lunar_ruins_05.cn2": [[1, 1543, 0]]}}, "CN_lunar_ruins6": {"underground_b_base.tm2": [[140, 137, 0, 0, 0]]}, "CN_lunar_subterrane1": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_lunar_subterrane1_2": {"castleroom1_f_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_f_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_lunar_subterrane2": {"castleroom2_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom2_b_var.tm2": [[76, 51, 0, 0, 0], [108, 85, 0, 0, 0], [109, 51, 0, 0, 0], [121, 51, 0, 0, 0]]}, "CN_lunar_subterrane3": {"castleroom1_d_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_d_var.tm2": [[108, 85, 0, 0, 0], [109, 132, 0, 0, 0], [121, 99, 0, 0, 0]], "castleroom1_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_b_var.tm2": [[108, 85, 0, 0, 0], [109, 159, 0, 0, 0], [120, 99, 0, 0, 0], [121, 102, 0, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_lunar_subterrane5": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]]}, "CN_lunar_tunnel": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_magic_ship": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_memory_floor1": {"cave1_c_base.tm2": [[243, 72, 1, 0, 0]], "cave1_b_base.tm2": [[243, 72, 1, 0, 0]], "cave1_a_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_memory_floor10": {"town_a_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_a_var.tm2": [[25, 21, 0, 0, 1], [26, 193, 0, 0, 1], [27, 161, 0, 0, 1], [174, 142, 0, 0, 1], [175, 7, 0, 0, 1]]}, "CN_memory_floor2": {"underground_a_base.tm2": [[140, 125, 0, 0, 0]]}, "CN_memory_floor4": {"cave1_f_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_memory_floor5": {"underground_b_base.tm2": [[140, 137, 0, 0, 0]]}, "CN_memory_floor7": {"cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_memory_floor8": {"cave2_b_base.tm2": [[131, 158, 0, 0, 0]]}, "CN_memory_floor9": {"moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_mini_map": {"town_n_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_n_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 56, 0, 0, 1]], "cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_mist_cave": {"cave1_a_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_mist_d_village": {"dtown_c_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "dtown_c_var.tm2": [[26, 192, 0, 0, 1], [27, 46, 0, 0, 1]]}, "CN_mist_village": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_c_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_c_var.tm2": [[27, 46, 0, 0, 1]]}, "CN_mysidia1": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]]}, "CN_mysidia2": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_mysidia3": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_mysidia4": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_mysidia5": {"castleroom1_e_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_e_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_mythril_village": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_b_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "town_b_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 46, 0, 0, 1]], "dtown_b_base.tm2": [[15, 48, 0, 0, 1], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1]], "dtown_b_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 46, 0, 0, 1]]}, "CN_new_developer_room": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_paladins_trial1": {"cave2_b_base.tm2": [[131, 158, 0, 0, 0]], "cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_paladins_trial2": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_l_base.tm2": [[15, 48, 0, 0, 1]], "town_l_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 58, 0, 0, 1, ["town_l_var.tm2", 9]]], "@maps": {"town_paladins_trial_01.cn2": [[1, 201, 0], [1, 202, 0]]}}, "CN_passage_eidolons": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]], "underground_a_base.tm2": [[140, 125, 0, 0, 0]], "cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_rakka1": {"rakka_a_base.tm2": [[243, 72, 0, 0, 0]]}, "CN_rakka2": {"rakka_a_base.tm2": [[243, 72, 0, 0, 0]]}, "CN_rakka3": {"rakka_a_base_bg.tm2": [[243, 72, 0, 0, 0]], "rakka_a_base.tm2": [[243, 72, 0, 0, 0]]}, "CN_redwing": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_redwing2": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_rosa": {"town_m_base.tm2": [[15, 48, 0, 0, 1, ["town_m_var.tm2", 9]], [144, 48, 0, 0, 1], [145, 48, 0, 0, 1], [181, 48, 0, 0, 1, ["town_m_var.tm2", 9], ["town_m_base.tm2", 15], ["town_m_var.tm2", 9]]], "town_m_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1, ["town_m_var.tm2", 9]], [27, 92, 0, 0, 1], [110, 31, 0, 0, 1], [126, 31, 0, 0, 1, ["town_m_var.tm2", 111]]], "cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "@maps": {"town_rosa_01.cn2": [[1, 412, 0], [1, 452, 0], [1, 566, 0], [1, 567, 0], [1, 868, 0], [1, 869, 0], [1, 977, 0], [1, 1017, 0], [1, 1209, 0], [1, 1210, 0]], "town_rosa_02.cn2": [[1, 566, 0], [1, 977, 0], [1, 1017, 0], [1, 1209, 0]]}}, "CN_sealed_cave": {"cave2_a_base.tm2": [[131, 80, 0, 0, 0]]}, "CN_staff_roll": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_summoner": {"cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "cave1_a_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_sylphs": {"underground_b_base.tm2": [[140, 137, 0, 0, 0]]}, "CN_ta_eblan_castle": {"castleroom1_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_b_var.tm2": [[108, 85, 0, 0, 0], [109, 159, 0, 0, 0], [120, 99, 0, 0, 0], [121, 102, 0, 0, 0]]}, "CN_ta_eblan_d_castle": {"dcastleroom1_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "dcastleroom1_b_var.tm2": [[108, 85, 0, 0, 0], [109, 159, 0, 0, 0], [120, 99, 0, 0, 0], [121, 102, 0, 0, 0]]}, "CN_ta_event1": {"castleroom1_b_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_b_var.tm2": [[108, 85, 0, 0, 0], [109, 159, 0, 0, 0], [120, 99, 0, 0, 0], [121, 102, 0, 0, 0]]}, "CN_ta_event2": {"ship_a_var.tm2": [[209, 4, 0, 0, 0]]}, "CN_ta_event4": {"castleroom2_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0], [245, 30, 0, 0, 0]], "castleroom2_a_var.tm2": [[108, 85, 0, 0, 0], [109, 114, 0, 0, 0], [121, 114, 0, 0, 0]]}, "CN_ta_kaisou": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]]}, "CN_ta_ship": {"ship_c_base.tm2": [[158, 193, 0, 0, 0]]}, "CN_ta_sougen": {"town_l_base.tm2": [[15, 48, 0, 0, 1]], "town_l_var.tm2": [[25, 21, 0, 0, 1], [26, 7, 0, 0, 1], [27, 58, 0, 0, 1]]}, "CN_tomra_village": {"townroom_c_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [192, 179, 0, 0, 0]], "townroom_c_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [75, 208, 0, 0, 0], [214, 208, 0, 0, 0], [229, 208, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "town_f_base.tm2": [[15, 70, -2, 0, 1]], "town_f_var.tm2": [[25, 151, -1, 0, 1], [27, 101, -2, 0, 1]], "ship_j_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_tower_babil2": {"ship_j_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_troia_castle1": {"castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_troia_castle2": {"ship_f_var.tm2": [[210, 34, 0, 0, 0]]}, "CN_troia_d_castle": {"dcastleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "dcastleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_troia_town": {"townroom_a_base.tm2": [[20, 9, 0, 0, 0], [21, 7, 0, 0, 0], [135, 134, 0, 1, 0], [192, 179, 0, 0, 0]], "townroom_a_var.tm2": [[55, 224, 0, 0, 0], [71, 224, 0, 0, 0], [74, 230, 0, 1, 0], [193, 208, 0, 0, 0], [229, 201, 0, 0, 0], [242, 225, 0, 0, 0], [245, 224, 0, 0, 0]], "castleroom1_c_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_c_var.tm2": [[108, 85, 0, 0, 0], [109, 151, 0, 0, 0], [121, 151, 0, 0, 0]]}, "CN_troia_waterway": {"cave1_f_base.tm2": [[243, 72, 1, 0, 0]], "castleroom1_a_base.tm2": [[98, 30, 0, 0, 0], [105, 5, 0, 0, 0]], "castleroom1_a_var.tm2": [[52, 99, 0, 0, 0], [76, 99, 0, 0, 0], [108, 85, 0, 0, 0], [109, 131, 0, 0, 0], [121, 99, 0, 0, 0]]}, "CN_true_moon1": {"moonway_b_base.tm2": [[252, 56, 0, 0, 0]], "moonway_a_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_true_moon2": {"moonway_e_base.tm2": [[252, 56, 0, 0, 0]], "moonway_d_base.tm2": [[252, 56, 0, 0, 0]], "moonway_c_base.tm2": [[252, 56, 0, 0, 0]]}, "CN_true_moon3": {"underground_c_base.tm2": [[140, 125, 0, 0, 0]]}, "CN_twin_wizard_boss": {"cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "cave1_g_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_under_waterway": {"cave1_h_base.tm2": [[243, 72, 1, 0, 0]]}, "CN_yang": {"cave2_c_base.tm2": [[131, 80, 0, 0, 0]], "cave1_a_base.tm2": [[243, 72, 1, 0, 0]]}};
var FF4_DEAD = {"castle1_a_anm.tm2":"804000ee7c9b7dcee06ceeeecc0eeadee53feaefeeeeeeeee6efeffffeefff6e","castle1_a_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","castle1_a_base.tm2":"004010000200000004822080000c0210d00000003806f0008002000300000040","castle1_a_base_bg.tm2":"0000000000000000f000f000f000f000f000fc00fc00fc00fc00fc00ff00fc00","castle1_a_var.tm2":"00604a13aa0602ce80ec60c401000400040880382018008000fe030000e000fe","castle1_a_var_bg.tm2":"0100000000000000000000000000000000000000000000000000000000000000","castle1_b_anm.tm2":"eceeefeefeffffffffffffffffffeeeeeeeeeeeeffffffffffffeeeeeeeeeeee","castle1_b_base.tm2":"00000c00000040008001e08080002000c0fefffffffffffffffffffffffffeff","castle1_b_var.tm2":"8002c001000000000830a03fc0bfc7ffffffffffffffffffffffffffffffffff","castle1_c_anm.tm2":"eceeefeeeeffffffffffffffffffeeffeeffeeffeefffeffffefffffffffefee","castle1_c_base.tm2":"5c811f000000000016808000c07e3bb0d0a03f008020c2d879f72180323000a3","castle1_c_var.tm2":"d09beb03a30f08ce007b407c70f87de0bee07e44fcff08002300f000d0004390","castle2_a_anm.tm2":"eeeeefeefeeeeeeefeffeeeeefeefeffffffffffefffeeffeffeeeeffefeffee","castle2_a_base.tm2":"ced9110000f0b05a0703a0f0d07e98b850019b19902785defffe73cd7ffe68ff","castle2_a_var.tm2":"5f98631faf1df4ff80ffe01f785f67f026407f84f76f000000a800f200c0a42a","castle2_b_anm.tm2":"eeeeeefeeeefeeeeeeeefeffffffffffefffffffeffffeeeffffefefefffefff","castle2_b_base.tm2":"cc811f0000c060fe9780ff80ff8ffbbc599e443db966fcc9ffff33802d0002fe","castle2_b_var.tm2":"5cfc7977bf0bfe01800fe03ff33f5983be8200ca000a8081f43fc63f07fc43d0","castle2_c_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffeffffeffffffffffffffffff","castle2_c_base.tm2":"fe9d1f00d5e14040560001f8c7fffb3cff01001880d8c1d87df731f001fe00e0","castle2_c_var.tm2":"dfdfff2fb31feacfd8ffeefcf7fefdf0fee0ffc4fcfe28202300c000c000c790","castleroom1_a_anm.tm2":"00004000c44afc000138f12d10192411fc2d9bef7ffffefeffffdfff3ffc8e33","castleroom1_a_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","castleroom1_a_base.tm2":"0000000000000000000000000000000000002002f80200000040000000000000","castleroom1_a_base_bg.tm2":"0000008000800080008000800080008000800080008000800080008000800080","castleroom1_a_var.tm2":"0000000000000000000001020100008020001400070007802942181040000020","castleroom1_a_var_bg.tm2":"01000080008000800080fcfff0fff0ffffffffffffffffffffffffffffffffff","castleroom1_b_anm.tm2":"ecffeffeeffffffffffffffffeeefffffffffffffffffeefffffffffffffffff","castleroom1_b_base.tm2":"003007809007008044cce70400b0301800a0bde3ffffefed67c001fcfffffeff","castleroom1_b_var.tm2":"006061a09c001f00f80f4f3f0b0b1db2c080eb02bf20fb30fbffdfffd7068302","castleroom1_c_anm.tm2":"eeffeffeefffffffffffffffffffeefefffffffffffffeffffffffffffffffff","castleroom1_c_base.tm2":"400007be0107ffd078fe23028cf3bf1f0ffef1fffffffb9dffcfc0ffe0ffe0ff","castleroom1_c_var.tm2":"20654968250267007afc8fff69ffffff8c583f7fffff7fff79fe1f7eedc4fd78","castleroom1_d_anm.tm2":"c0b8aefecc6bbcfffd7ff7ffdffffffffdfffffffffffefffeffffffffffffff","castleroom1_d_base.tm2":"00007dbe4207c0504438000200a1701c05a2fffffffffefdbd0ec8fffbffe0ff","castleroom1_d_var.tm2":"006041801e004700d08e0f2b931a0da000fef6feb7fff5fff8f39f7d5c1c0122","castleroom1_e_anm.tm2":"eeffeffeffffffffffffffffffffffffffffffffffffffffffffffffffffffff","castleroom1_e_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","castleroom1_e_base.tm2":"d011ffffef87ffffffffffffffffff9fffffffffffffffffffcfffffffffffff","castleroom1_e_base_bg.tm2":"0000008000800080008000800080008000800080008000800080008000800080","castleroom1_e_var.tm2":"a0f961f8ff03ff1fffff8fffbbffffffff01ff01ff01ffffffffffffffffffff","castleroom1_e_var_bg.tm2":"01000080008000800080fcffffffffffffffffffffffffffffffffffffffffff","castleroom1_f_anm.tm2":"eeffeffeffffffffffffffffffffffffffffffffffffffffffffffffffffffff","castleroom1_f_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","castleroom1_f_base.tm2":"d011ffffef87ffffffffffffffffff9fffffffffffffffffffcfffffffffffff","castleroom1_f_base_bg.tm2":"0000008000800080008000800080008000800080008000800080008000800080","castleroom1_f_var.tm2":"a1f961f8ff03ff1fffff8fffbbffffffff01ff01ff01ffffffffffffffffffff","castleroom1_f_var_bg.tm2":"01000080008000800080fcffffffffffffffffffffffffffffffffffffffffff","castleroom2_a_anm.tm2":"20a24b6eeefbaefffdf7fffffeeefffffdfffffffffffefeffffffffffffffff","castleroom2_a_base.tm2":"002000b080070000c80900008005101a0022f979f8f3cc917500002380a24003","castleroom2_a_var.tm2":"0000402018010200f00f0f0d010b03c8044031003f007f006f7e676c50042120","castleroom2_b_anm.tm2":"eeffefffeceefffffffffffffffffffffffffffffffffeffffffffffffffffff","castleroom2_b_base.tm2":"00000380020100c08001000080a8301400e238e001e0e778b301c0fc50fe78fe","castleroom2_b_var.tm2":"00600068ba00030020048f2f030f039e040917003f083f0028001b0040182120","castleroom2_c_anm.tm2":"efffefffeeeeffffffffffffffffffffffffffffffffffffffffffffffffffff","castleroom2_c_base.tm2":"40011f8c8781007fceb3fff08fbdfb9cffff3fe001e0fffbfbcfe0fcffffffff","castleroom2_c_var.tm2":"a1b94168bf03df0effff8fffa3fffffffffdfffd3ffe7fe07f021f1c4c1d692b","cave1_a_anm.tm2":"00780fdffdfbffdfffffffcfcefffffffffffffffffffffeffefffffffffee6e","cave1_a_base.tm2":"004000018000000000022820b1004000c00b4050c438805f0090010800000080","cave1_a_var.tm2":"00200000000000300008060003080f80010001004100610fff000f00f800f810","cave1_b_anm.tm2":"b8feeee846eeeeeeeeeefefffefffefffeffffffffffffffffffffffffffffff","cave1_b_base.tm2":"00f000e180860022006620e0b00a10b6200bc04fcc3fa05f9b7f0b0004c0eb03","cave1_b_var.tm2":"007800e840f801fd01887f880f080e8800000900c515760dfec00fc0fff8dfd0","cave1_c_anm.tm2":"20faccaeeceaeeeeee6ef6feeeeeeefeecfefeffffffefeeeeeeeeeeeeeefefe","cave1_c_base.tm2":"005000a080060022000230e03002b012a0eac04fc4bfe09f1bd80b0c00fec903","cave1_c_var.tm2":"000000000020013000480e280d280e80010008004120304ff3007000c010c008","cave1_d_anm.tm2":"0004ee6ec4eaeeeeeceeeeecceeaeceeeceeeeeeeeeeeeeeeefeffefffffee6e","cave1_d_base.tm2":"00400000a00000020006603030cbc08ee00b8c0fcf3b745f0d0e06c1d70181fc","cave1_d_var.tm2":"00000000007981f9c0c8fac80a090e8801800700c1a5d7079b00eb00f878f046","cave1_e_anm.tm2":"ecefefefefefefffeeeeeefeeeefeeeeeefefffeeeeeeeffffffffffffffffff","cave1_e_base.tm2":"005000f2a0868082004668e1bcc9dcbeef2f9f1fff3b7f5ffdff03a8ff010f03","cave1_e_var.tm2":"00688000c0078185419cfa8c0a080e8809080908d9bdf707fc00ec00ff00ff78","cave1_f_anm.tm2":"80e82002e4c2e4ceceeceefeeeeeaeeeee7eee6eeeedfeeeeeefeeeeeeeeffee","cave1_f_base.tm2":"000000c000060022008220801080a0020000800f84e0c80f1d180501f8ff0103","cave1_f_var.tm2":"0000002000680048008840080108008a01400100c504230df6c00cc09f289f40","cave1_g_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","cave1_g_base.tm2":"70f320fdf0e641e6c0c67ff976ebffdcffffff5ff5fdfd5f9fff878607f1c7fc","cave1_g_var.tm2":"99f881f841f941f941e9ffedcf06cf8f03400708ff7fffcfffc1ffc1ff78ff7a","cave1_h_anm.tm2":"00806cceeeeaeeeee8eefc66eeeeeeeeefeeeeeeeeefefeeeeefeecfeffffeee","cave1_h_base.tm2":"00010040808200020046210031012106e082804f30c346101d7f05070000d883","cave1_h_var.tm2":"00008010007801f8008800480008048a090009008144030df4c01cc00f288f40","cave1water_a_anm.tm2":"e0fceeeeeeebee4eedeefefeeefeeefeeefeeeeeefeeeeeeeeeeeeeeeeffeeee","cave1water_a_base.tm2":"004000a08002000200062020b000000080ca804f85bbe10f18fe018780ffc103","cave1water_a_var.tm2":"1040002000780078008804080008048801000100df4c3307e2c018c0cc68d040","cave2_a_anm.tm2":"00a044eaeefbff5bbdfdfffdf7bfeac56eed4bdf729defffffffffffffffffff","cave2_a_base.tm2":"0000000000400000000000800000101400000000002000100010001000108091","cave2_a_var.tm2":"0000000000000294e0ffe0ddc0ffe0dff0ffe0fbe0ffe0efe0ff00ffc0ffc4ff","cave2_b_anm.tm2":"e8eecff7ff7fffffffffffffffffffffffffffffffdfffffffffffb70dffffff","cave2_b_base.tm2":"0000000000800080068000a000080a403500000c000000100010001000100110","cave2_b_var.tm2":"0cb67ffbfdfff7dff4ffffffe0ffe0fff0ffe0ffc0bfe0ffe0ff00ffc0ffc4ff","cave2_c_anm.tm2":"efffefffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","cave2_c_base.tm2":"00c0c0c131c0018a3faee8efe8cf1fffff0f7fbfff1bcf1bf71f771ee7ffffff","cave2_c_var.tm2":"ffffffffffffffffffffffffe0ffe0fff4ffe0ffe0ffe0ffe0ff28ffd3ffc7ff","crystal1_a_anm.tm2":"0060cf066dfbf653f9ffefffdfcdebfffdff7fffddff7cfbffffffffffffffff","crystal1_a_base.tm2":"00000000000000000000000000000080801030b01f068000401540fd40d5407d","crystal1_a_var.tm2":"00000000800f001c000c0210a8a2001c0038003ce01b004efcffdcfb8efffcff","crystal1_b_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","crystal1_b_base.tm2":"00fc19f85ff937f937fdffff49feff86fffffffffffffffbffffffffffffffbf","crystal1_b_var.tm2":"fffffffffff3fefffefffefffffffefdfeffbefdffffffffffffffffffff1fd4","crystal1_c_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","crystal1_c_base.tm2":"00f819f85ff937f937f9ffff49feff86ffffffff1ffffffbffffffffffffffbf","crystal1_c_var.tm2":"b0367f7eff83fefffefffeffffffeec1eec7aec5ffffffffffffffffffff1f00","crystal1_d_anm.tm2":"beffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","crystal1_d_base.tm2":"00fc1ffe7ffcfffefffcffff79fef5fffc33f3bffff6ffffffffffffffffffff","crystal1_d_var.tm2":"bcffffff3ffcfee3ffe3fee7fffffefffffff6ff40f0500a00fefcfffeffffff","crystal1_e_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","crystal1_e_base.tm2":"00fc1dfe7ffdd7fddffdfffffffffffefcf3ffffffffffff60ff0fe0efffffff","crystal1_e_var.tm2":"ffffffffffffffffffffffffffffe4ffe5fbe1fffcfffcfffefffdfffeffffff","crystal2_a_anm.tm2":"0000c3796173ff5bfdffbfffffffffdffdfffffefbff0782ffffffefffffff7f","crystal2_a_anm_bg.tm2":"0000c3796173ff5bfdffbfffffffffdffdfffffefbff0782ffffffefffffff7f","crystal2_a_base.tm2":"000040000115691414f82dfa17c270cc30d038f838fe3cdf01d600c363c0fe0d","crystal2_a_base_bg.tm2":"000000000000000000f8006000000000006000e000fe3cdfe7ff17efe3f0fe1d","crystal2_a_var.tm2":"000080d8e6df9bfffcffffff8fffffdefdffffffdfffff3fff7ffcffffffffff","crystal2_a_variation_bg.tm2":"000000d8e6df9bfffcffffff8fffffdefdffffffdfffff3fff7ffcffffffffff","crystal2_b_anm.tm2":"003c4bffffdbff5ffff7ff035dfffffffffffffffffffffffbfeffffffffff7f","crystal2_b_anm_bg.tm2":"80befbfffffbff5ffffffffffffffffffffffffffffffffffbfeffffffffff7f","crystal2_b_base.tm2":"00119009d9111117300008c8ffc20cdf3ff33bff3bfe3fff63dce09e639cff0f","crystal2_b_base_bg.tm2":"0010800900c000c000a8006000000000006000e000feffffffffffffffffff7f","crystal2_b_var.tm2":"00021801f10339cf637f640760a7ffffffffffc7ff07c8e37f5f2d9efaffffff","crystal2_b_variation_bg.tm2":"00eef923f783bfcffbffff77ffb7ffffffffffffff7fdcfb7fdf6dbefeffffff","dcastle1_a_anm.tm2":"eceeefeefeffffeeeeeeeeeeeeeefefeefffeeefeeeeeeeeeeefeffffeefffee","dcastle1_a_base.tm2":"c0f11e00034000001683e080c07f1330d0180000f807f241800200870486fec3","dcastle1_a_var.tm2":"c062ea33af0f06ce80ff60c4314004e044ff82fff0ff0080ffffff07ffe7ffff","dcastle1_b_anm.tm2":"eceeefeefeffffffffffffffffffeeeeeeeeeeeeffffffffffffeeeeeeeeeeee","dcastle1_b_base.tm2":"00000c00000040008001e08080002000c0fefffffffffffffffffffffffffeff","dcastle1_b_var.tm2":"8002c001000000000830a03fc0bfc7ffffffffffffffffffffffffffffffffff","dcastle1_c_anm.tm2":"fdffffffffffffffffffffffffffffffffffffffeffffeffffffffffffffffff","dcastle1_c_base.tm2":"fc811f00d4e140c09680fff0effffbfcfffe3fe0ffe1c3d8ffff3ffa33f000fb","dcastle1_c_var.tm2":"dcffff0fbb0ffacfc8ff60fc77fefde0bef8ff44fcffff9fe7ffffffffff7f9f","dcastleroom1_a_anm.tm2":"ecffeffeeefefffffffffffffffffffffffffffffffffefeffffffffffffffff","dcastleroom1_a_base.tm2":"0001073e8f070900403c000200ca739eff7ff0ffffffffff3f40ecfffeffffff","dcastleroom1_a_var.tm2":"00e04140b0ff3f0000780f822bc3fcfbbffffffebfff7fff7ff39f13d303533a","dcastleroom1_b_anm.tm2":"ecffeffeeffffffffffffffffffffffffffffffffffffeefffffffffffffffff","dcastleroom1_b_base.tm2":"003007beb007009a44fce7040cb9301a80e9bdffffffffed77cea1fffffffeff","dcastleroom1_b_var.tm2":"006061a09c001f00f86f4f3f8b0b1db2c0ffefffbffffbfffbffdfffd7078323","dcastleroom1_d_anm.tm2":"c4beaefefeeffefffffffffffffffffffffffffffffffefffeffffffffffffff","dcastleroom1_d_base.tm2":"0001fdbf4207c050443c0003f0a1701c05a2ffffffffffffbd4ecbffffffe1ff","dcastleroom1_d_var.tm2":"00e141c01e024700d08e0f2f931f1fb41ffef6feb7fff5fff8f39f7d5c1c0122","dcastleroom2_b_anm.tm2":"feffefffecfefffffffffffffffffffffffffffffffffeffffffffffffffffff","dcastleroom2_b_base.tm2":"0000fbbf820700c0c00db00788a8701400e23ffeffffff7db78fc8ffd1fffcff","dcastleroom2_b_var.tm2":"00604168ba00170038048f2f0b0f079e04ff17ffffffbfffa8839b0fd01e2122","dtown_a_anm.tm2":"a8ffebeeff6efeeffeffffffeffffffffeffffffffffffeeffffffeefeeeeeee","dtown_a_base.tm2":"0000c800000406023c033a105c007f1098470330fffffffffffbdffbffffffff","dtown_a_var.tm2":"002820d0009820ff00f47efc70fcf4fff6ffe0ffc8f870f8fd380010c001e001","dtown_b_anm.tm2":"fcfffdffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","dtown_b_base.tm2":"00a040c0ffffbfffffff1f365f8f9fc2e78fffff1f004af89f7cff63ffff00c0","dtown_b_var.tm2":"a0fb993f9c63bf006bab89f30ffdcfffcffffffffff87ff8ff38ff37c083d003","dtown_c_anm.tm2":"8867e8ff7debfeffffffffffefeeffeefdffffffffffffffffffffffffffffff","dtown_c_base.tm2":"8062c8d0ffff8f15fe353f17fdcbff82b6ffffff1fc00e90f8fce0fefff90700","dtown_c_var.tm2":"00d1b91f7efffbffff9d9dcf1fe0ffd4fde7ffdfffdfff9eff3dbf17c083c003","dtown_d_anm.tm2":"c46eeef9edebfe4efdfeeffefeeefefffefffffffffffffffffffffffefeffff","dtown_d_base.tm2":"80a28c5000a90405fc031a061f001f8180affbf7ffffff07e0ffdfffbfdeafef","dtown_d_var.tm2":"80a8a014e0dfebffc0ffefff4ff8ed80a9a685ff8bfff83bf803f883c083c011","dtown_e_anm.tm2":"edeefeefefefeeffeefffffefffeefffffffffffffefeeeffffffffeffffeeff","dtown_e_base.tm2":"c0fc30dcfeffff477845fa17fceffd21977f0f7c1fc00680f0fcbfe3ffdeff7f","dtown_e_var.tm2":"d0bbf8fff6fffff88affbfe74feccfcfe3cfebfbe1030102014a23b0f083f011","dtown_g_anm.tm2":"4081efeaffebeffffdffffffffffffffeeefeeeeeefeffffffffefffffffee7e","dtown_g_base.tm2":"4076dcdc80b98807f8031e005f073d0ef8770b261fe003ff3fff6480fef7ffff","dtown_g_var.tm2":"0030607a879ee207f00febffef7fefffffffffff7f407f417f703f7e00f034f0","dtown_h_anm.tm2":"e8fffefeefefeffefffeeffeffeefefffffffffffffffffffffffffffffffffe","dtown_h_base.tm2":"008c8c98d2ffcf05e807fa57e727e0a392ffff3f1fd0fe07e0b4dffbf718feff","dtown_h_var.tm2":"00fa01d200fef803e01fdf7f39c0398039823f801fc0038003f8636c40ca4098","dtownroom_a_anm.tm2":"f4ffeefffffbffffffffffffffffffffffffffffffffffffffffffffffffffff","dtownroom_a_base.tm2":"60eca4400580c33f9ff9ff8740f9f0ffffffffffff7ff8ffffffffff1fffffff","dtownroom_a_var.tm2":"80d783df9fff9fff9f3faf7fdffffdfffffffffffffffffffcffefffdffbdeff","last1_a_anm.tm2":"aa2aaa2aba00ea2aba2a000080e000a007a0010000c800e0000000108603fcff","last1_a_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last1_a_base.tm2":"00000000000002000100000000001855188000a0aaffffffffffffffffff0000","last1_a_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last1_a_var.tm2":"50c6c076c0cee8bee8c000fb2a1accc2d0f8a8f405ff01fff2fffcfff5fff3ff","last1_a_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last2_a_anm.tm2":"0000100000001000000400000000000000000000000000300002ffffffffffff","last2_a_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last2_a_base.tm2":"00000000c80560822420108103b7ff3abae3a6c73b180072df1fff9fffe70000","last2_a_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last2_a_var.tm2":"dcff41f3eab3ce80dc92c03f8a1acc02d8723391bba3fefbbffbff1fff0fffff","last2_a_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last2_b_anm.tm2":"0000000600827c80001114000000020100c00000000003000020000820e000fc","last2_b_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last2_b_base.tm2":"00000000008180b32420607042307ff788620040743f5a028c1ece6fec0c0000","last2_b_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last2_b_var.tm2":"c0ff42fed0bbedfac49c007b0a5acc00f17aeb8f978fffb8a78caff09ff06d6f","last2_b_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last2_c_anm.tm2":"00008400400000800008200000000000ff77ffffffffffffffffffffffffff7f","last2_c_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last2_c_base.tm2":"0000800040b5e0b6062029f37e97ffffbafe01003f7f6712ac0ae83fe0070000","last2_c_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last2_c_var.tm2":"802280724002800cc07000394beb4c10fffafbffbabfdbf3a8fbfb02ff0029ff","last2_c_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last2_d_anm.tm2":"0002040840f810d800800000000004602000001000aaa0aa80ffffffffffffff","last2_d_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last2_d_base.tm2":"000000000081008e242000f846ff7f1fbaf600c0f7602392ac06a424fe1f8000","last2_d_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last2_d_var.tm2":"00a820fa40bb48dae4fa0033ea3acc80fe739a4faf8ffe129732ff20bf00ffff","last2_d_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last2_e_anm.tm2":"00c200e000001000000000000000040020000000000c00000020000200ff00ff","last2_e_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last2_e_base.tm2":"0000000000808086262021f046b7fff098c000c03f7f7b82e89acc07cf0f0000","last2_e_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last2_e_var.tm2":"047c59e2f06ae89ccc7a827ffa7ecc10f27efb0fbe8fbf20ffa04bf02ef0a0ff","last2_e_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last2_f_anm.tm2":"0003000240000041000800200000000000100202440010080020000000000000","last2_f_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last2_f_base.tm2":"000000000095009200003170de77fff898e600c0573f6b02e0164e1fff060000","last2_f_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last2_f_var.tm2":"000088f0a0b308edc800900b5e3bcc10f27a938faa0fea8002908bf0b8b0003a","last2_f_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","last3_a_anm.tm2":"00082cb864fbbadbfdffffffeffffffffffffffffffffffffffffffffffffffb","last3_a_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","last3_a_base.tm2":"00008080000100028043209302007e58a0007880ebfffed7ffffafffff5f0000","last3_a_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","last3_a_var.tm2":"0000000800ce0000c04000fb0a0acc00d0f0239327b00b32f37fffffffffffdf","last3_a_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","llusiontown_a_anm.tm2":"d8ffffef7dfbffdfffffffffffffffffffffffffffffffffffffaaaaaaeaffff","llusiontown_a_base.tm2":"00c400808e40010000480000fcffffdfffbefffffffffffffffff8fff8fff8ff","llusiontown_a_var.tm2":"c42ee7fffeff000000000008000800d080c0aaeaabeaaaa2afffaaaaaaaaaaea","luna_a_anm.tm2":"fdffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","luna_a_base.tm2":"000004000400004068a1a00148e00060f0efffff20f020f0e3ff00fe00fe00fe","luna_a_var.tm2":"f4ffefffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","luna_a_variation.tm2":"f4ffefffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","machine1_a_anm.tm2":"808a2a8aa02aa88a8028aa2a802aaaaaa3aaaeeaeefeeeeeeeffffbfffffffff","machine1_a_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","machine1_a_base.tm2":"0008000080418008c0002009c80c0010700dd803007b0003002cfc1fff0fff7f","machine1_a_base_bg.tm2":"feffffffffffffffffff7ffffffffffffffffffffffffffffffff0ffffffffff","machine1_a_var.tm2":"000000800000008000c000a000c808f01dc01fce1fee1fff1fffdc70fe009600","machine1_a_variation_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","machine1_b_anm.tm2":"aaaaa2faaaaababbaaaaeeeeaeffffffffffffffffffffffffffffffffffffff","machine1_b_base.tm2":"0cb9df3e71e5a1e42be00fe15fe650fe17fe3ff872fbc1ffc8ffc0ff81ff3bcf","machine1_b_var.tm2":"0004c168c80048201a000afe8eff8effffffffffffffffffffffffffffffffff","machine1_c_anm.tm2":"aefeaebeafeaafeaaaeeaaeeaaeeaaefffffffffffffeeeaeeeaeeffffffffff","machine1_c_base.tm2":"fcfbe532f9f3a0aaffbb7fbbffb68fdaf80ff8ebcb7ac1c69feffff7ffffffff","machine1_c_var.tm2":"ac9f70efe63ce4fcfcf0fcfdfb9bf51ff70ffd0fff9bfff3fffffffffffdff9e","machine2_a_anm.tm2":"aafeaabeaeaaaeaabaabaaeaaaeeaabfffffffffffafeeeaeeeaeeffffffffff","machine2_a_anm_bg.tm2":"fffffffffffffffffffffffffffffffffffffffffffffefffefffeffffffffff","machine2_a_base.tm2":"2c38023c183c70f8faf97ff800e00050001440a83b03c0c77f070010388000a5","machine2_a_base_bg.tm2":"feffffffffffffffffffffffffffffffffffffffffffffffffffffff3880ccff","machine2_a_var.tm2":"018400c8fe3ce63cf8c0fcd0f900e500f700f900ff90fff0ffffff81ff3fff94","machine2_a_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","machine2_b_anm.tm2":"000a008b80daab8900e8aabaaaeeaaeffffbfaffffffeeffeeffeefbffffffff","machine2_b_base.tm2":"0038c20fd4546002d1073f07ffb78fbff81ff8fbff7af1fefcf7fffffcffffff","machine2_b_var.tm2":"00000000000bb60e288ff88ffb87ea8fe81ffe9ffffffff0dffffffeff3ebfff","moonway_a_anm.tm2":"00000008715b005ae0f7ffff5dd78f7f75bfffffffffffff75b0d6fdffffff2f","moonway_a_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","moonway_a_base.tm2":"0000000000000000000000000028f614f6de080228f3fff34e50fce3f1ff7d05","moonway_a_base_bg.tm2":"32eac7f808eda9f302e390fa04f44fe1cae496f928e001fe92e8ffffffffffff","moonway_a_var.tm2":"000000000000001000b840ad00fc00c000c001f800fe00fb025f00deaaff2a7f","moonway_a_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","moonway_b_anm.tm2":"000000c9f1f9ffdffdffffffffd78f7f7fbfffffffffffffffffffffffffffbf","moonway_b_base.tm2":"000000000014000004002120022cff1ffedfffffefffffff4e70fcfffdff6799","moonway_b_var.tm2":"00000000000200b800b840bc00fc04c002c027fe03fe44ffc3ffdcffbfffef7f","moonway_c_anm.tm2":"b8feeffe17eaefeeee6eeeeefeeffffefeeeefffffffffffffffffffffffffff","moonway_c_base.tm2":"00140403101f10009cc9efdff1bff9dffffffffffffffffffffffdffffff7ffd","moonway_c_var.tm2":"80b310031883f18300c761ff07ff06d01ed071fe7ffefffffdffcfffffffffff","moonway_d_anm.tm2":"b4f6ffffff0fecffffeffffffffffffffffffeffffffffffffffffffffffffff","moonway_d_base.tm2":"00141000141414104ce0e59f72bedb1fffffffffffffb7fffefdfeefbffffffd","moonway_d_var.tm2":"04bf90029003b54301bb41bb00fc16e01fe031fc2ffef7ffdfffdffffffffffd","moonway_e_anm.tm2":"00466a3812026c00ec4eeeeefeefe6feeeeeeeffffffffffffffffffffffffff","moonway_e_base.tm2":"00000000000400000c80248f10bed91ffeffffffffffb7fffefdfccfbfff7f6c","moonway_e_var.tm2":"0000000000020001008341ba00fc06c01cc021fc0bfed1ffddffcffffffffffd","mountain_a_anm.tm2":"b4ecee8e7dd1fcdff77dffffcd0ee2fff5bfffffffffffffffffffffffffffff","mountain_a_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","mountain_a_base.tm2":"0000000800000000003023200100822a0328ff637b6bef7801020080251e030c","mountain_a_base_bg.tm2":"0000000000000000f000f000f000f000f000fc00fc00fc00fc00fc00ff00fc00","mountain_a_var.tm2":"00000080c088400000800000000100010000000080019003000000800090c093","mountain_a_var_bg.tm2":"0100000000000000000000000000000000000000000000000000000000000000","mountain_b_anm.tm2":"00206e2fdd587a1b14fcfcdfffffffdffdfffffffffbfffffefffffffffff77f","mountain_b_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","mountain_b_base.tm2":"0000000038c020402100202100c1900ba0b1fc6ffffbeffd000211701000d201","mountain_b_base_bg.tm2":"00000000000000000000000000000000000000000000f0fffefffeffffffffff","mountain_b_var.tm2":"00000080808c1100009c009e03070206000000000000100200fc00fc00fcc07f","mountain_b_var_bg.tm2":"0100000000000000000000000000000000000000000000000000000000000000","mountain_c_anm.tm2":"5c590d0d2d60316039f26ce37cdbcccbdccb44eeeccaec7fffdbffed7c06fff1","mountain_c_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","mountain_c_base.tm2":"c078025f201e3006280c001c7f1cbffffffffffffffffffffffffffffcffffff","mountain_c_base_bg.tm2":"0000000000000000000000f800fe00fe00ff00ff00feffffffffffffffffffff","mountain_c_var.tm2":"00f8c0d4f0dc71c064c664462b072b07f00ff00f80139013000000000090c093","mountain_c_var_bg.tm2":"0100000000000000000000000000000000000000000000000000000000000000","mountain_d_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","mountain_d_base.tm2":"feffffffffff7bffffffffffffffffffffffffffffffffffffffffffffffffff","mountain_d_var.tm2":"fffffffffffffffff7fff7ffefffeffffffffffffffffffffc03fc03fc93fc93","rakka_a_anm.tm2":"cceeeaeffeeeeeeeefeefffffeffeffeffeeffeffeffeffeeefeffffffffffff","rakka_a_anm_bg.tm2":"eeeeeeeeeeeeeeeeeeeeeeffffffffffffffffffffffffffffffffffffffffff","rakka_a_base.tm2":"004100e928e0314031f06ce03c110c08ccf8ffafffe2ffb7fea7fdb01f180700","rakka_a_base_bg.tm2":"dcffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","rakka_a_var.tm2":"d0fcf0fcf1fc81fd043c043e00000000000000880002100010001001000000f8","rakka_a_var_bg.tm2":"dcffff6fff9fffbfff7fffdfffffffffffffffffffffff23ff9dffddff9dffe3","ship_a_anm.tm2":"8002ea2efcdbf7dfbdfff7ffffffffffffffffffffffffffffffffffffffff7f","ship_a_anm_bg.tm2":"fffffffffffffffffffffffffffffefeeeeeeeeeeeeeeeffffffefffffffffff","ship_a_base.tm2":"004000100000000000001c86ff7e3f00c0df0080000002289000580090001900","ship_a_base_bg.tm2":"20c0038000e2ffffffffffffffffffffffffffffffffffffbffe80ff00fec0ff","ship_a_var.tm2":"0000000400c050fc10c0fffff3ff0000000c0400000016000080018008802081","ship_a_var_bg.tm2":"01c001d0088700d7ffffffffffbff0fff0ffdbffffffffffffffffffffffffff","ship_b_anm.tm2":"082aea2accf2eecea8ee20eeeefacaeeeceeeeeeeeeeeefeeefeeefeeaeeee6e","ship_b_base.tm2":"0000000000000000000000000100000000000000800e00000010000200000000","ship_b_var.tm2":"000000000000000000000000008000000000feff000000f000fcdd0fff0fff0f","ship_c_anm.tm2":"0002280c6cf2e84ea8eeaceeeefaeaceec6eeeeeeeeeeeeeeeeeeeffeaefee6e","ship_c_base.tm2":"0000000000100000008000000000000000400000000020000000000000090003","ship_c_var.tm2":"000000000000000000000000000000000000085c000000010840000401020000","ship_d_anm.tm2":"efeeffeeffffefffefffffffffffffffffffffffffffffffffffffffffffffff","ship_d_anm_bg.tm2":"feffffffffffefffefffffffffffffffffffffffffffffffffffffffffffffff","ship_d_base.tm2":"5a40cf130000b0001000fcf7ff7fff03f8ffffff00fc00fc00001c83ffffffff","ship_d_base_bg.tm2":"feffffffffffffffffffffffff3fffffffff008000fc00fc00801c83ffffffff","ship_d_var.tm2":"2f001076df80f0f000800000ffffffffffffffffffffffffffffffffffffffff","ship_d_variation_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","ship_e_anm.tm2":"8000ee2edcfaff9fb9dff7ffffffffdffdffffffffffffffffffffffffffffff","ship_e_base.tm2":"00400000000000000000bc9bfc7f1f01c0ff00f8a9ff012c90ff38ffb0ff9993","ship_e_var.tm2":"000000040020720fff7fffbf01000000000c0c000078c007008ffc8fff81ff81","ship_f_anm.tm2":"efeeffeeffeeffeeffffffffffffffffffffffffffffffffffffffffffffffff","ship_f_anm_bg.tm2":"fffffffffffffffffffffffffffffefeeeeeeeeeeeeeeeffffffefffffffffff","ship_f_base.tm2":"5840cf13000030001000fcf7ff7fff0320c8f84700003f2c90c05c40974099e1","ship_f_base_bg.tm2":"20c0038000e2ffffffffffffffffffffffffffffffffffffbffe80ff00fec0ff","ship_f_var.tm2":"2c001076dfe0f0f0008000000000000000008bf8ff78fffb7ff0ff0c00820080","ship_f_var_bg.tm2":"01c001d0088700d7ffffffffffbff0fff0ffdbffffffffffffffffffffffffff","ship_g_anm.tm2":"cceeffeefefffefffeffeeeeeeeeeeeeeeeeffffffffffffffffffffffffffff","ship_g_anm_bg.tm2":"feeeeeeeeeeeffeeeeeeeeeeffffffffffffffffffffffffffffffffffffffff","ship_g_base.tm2":"02400010000000001000fc97ffffff03d8fffffffffffffff8fffcffffffffff","ship_g_base_bg.tm2":"00fd0afee4ffe4ffe7fdf7ff0000ffffffffffffffffffffffffc09fc0afc09f","ship_g_var.tm2":"0000000400e070e000800000ffff2a002a402a000000800c000000802483e4ff","ship_g_variation_bg.tm2":"ffffffffffffffffffffffffffff2a002ac02a02ffffffffffffff7ffcfffcff","ship_h_anm.tm2":"8020ef6edffbffbfbdffffffffffffffffffffffffffffffffffffffffffffff","ship_h_anm_bg.tm2":"feeeeeeeeeeeffeeeeeeeeeeffffffffffffffffffffffffffffffffffffffff","ship_h_base.tm2":"004000020000000010a0bc9fffffdf03c0ff7ffaa9ff91ffffffbffffdffffff","ship_h_base_bg.tm2":"00fd0afee4ffe4ffe7fdf7ffffffffffffffffffffffffffffffc09fc0afc09f","ship_h_var.tm2":"0000000400e172efffffffbfffffffdfffffffffffffffffffffffffffffffff","ship_h_var_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","ship_i_anm.tm2":"84eaeeeefffaffffbbdfffffffffffdfffffffffffffffffffffffffffffffff","ship_i_anm_bg.tm2":"fffffffffffffffffffffffffffffefeeeeeeeeeeeeeeeffffffefffffffffff","ship_i_base.tm2":"0040cf1300ff00001040bcffffffff03e0ffffffffffffffffffffffffffffff","ship_i_base_bg.tm2":"20c0038000e2ffffffffffffffffffffffffff40fff8fff83fffc0fe02ffc0ff","ship_i_var.tm2":"00001356c0a1fbffffffffffffffffffffffffffffffffff7fffffffffffffff","ship_i_var_bg.tm2":"01c001d0088700d7ffffffffffbff0fff0ffdbffffffffffffffffffffffffff","ship_j_anm.tm2":"efeeffeeffffffffffffffffffffffffffffffffffffffffffffffffffffffff","ship_j_anm_bg.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","ship_j_base.tm2":"5a40cf13000030001000fcf7ffffff03ffffffffffffffffffffffffffffffff","ship_j_base_bg.tm2":"feffffffffffffffffffffffffffffffffffffffffff0f00ff3fff7fff7fffff","ship_j_var.tm2":"2f001076dfe0f0f000800000ffffffffffffffffffffffffffffffffffffffff","ship_j_var_bg.tm2":"feffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","town_a_anm.tm2":"08bfea4afa2eb6effeffffffeffffffffeff3f7f1fffffeeffffffeefeeeeeee","town_a_base.tm2":"0000c000000006003c011a101c001f10000002301e100300803850683c800000","town_a_var.tm2":"00200000001800000004020000000000c0210000480030003c00000000000000","town_b_anm.tm2":"fcfffdffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","town_b_base.tm2":"00a040c0ffffbfffffff1f365f8f9fc2e78fffff1f004af89f7cff63ffff00c0","town_b_var.tm2":"a0fb993f9c63bf006bab89f30ffdcfffcffffffffff87ff8ff38ff37c083d003","town_c_anm.tm2":"8867e8ff7debfeffffffffffefeeffeefdffffffffffffffffffffffffffffff","town_c_base.tm2":"8062c8d0ffff8f15fe353f17fdcbff82b6ffffff1fc00e90f8cce0fefff90000","town_c_var.tm2":"00d0011c06fdc3ffff9d9dcf1fe0ffd4fde13fc0ffd9c39e433d0117c083c003","town_d_anm.tm2":"046eeee9edebfe4eecfeeffefeeefefffeffffffffeffeeffffffffffefeeeff","town_d_base.tm2":"00808c4000a90405f8031a0618001f8180af0bf6ffffff07e0ffdfffbfdeafef","town_d_var.tm2":"80a8a014e0dfebffc0ffefff4ff8ed80a9a685ff8bfff83bf803f883c083c011","town_e_anm.tm2":"edeefeefefefeeffeefffffefffeefffffffffffffefeeeffffffffeffffeeff","town_e_base.tm2":"c0fc30dcfeffff477845fa17fceffd21977f0f7c1fc00680f0fcbfe3ffdeff7f","town_e_var.tm2":"d0bbf8fff6fffff88affbfe74feccfcfe3cfebfbe1030102014a23b0f083f011","town_f_anm.tm2":"edeeeaeefeffeefeeefefeffeefeeeeeeeeefeffffffffffffffefeeefeeefee","town_f_base.tm2":"8082bce240af40031c371f161f001f4c186c0b6c13c0ff3fff1c000383000000","town_f_var.tm2":"60bc10ba803ec080c08f308384f30410062060003a00291071b8f96700c40050","town_g_anm.tm2":"4081cfeae6ebaefffdffffffffffffffeeefeeeeeefeffffffffefffffffee7e","town_g_base.tm2":"003248dc80b98807f8031e005f073d0ef8770b261fe003ff3fbf6480fef7ffff","town_g_var.tm2":"0010603a869ee207e00febffef7fefffffffffff7f407f417f703f7e00f034f0","town_h_anm.tm2":"28ee7eeeedeaeefeeefeeffeffeeeeffeeefeefeeeeeeeefffffeffeffffeefe","town_h_base.tm2":"0004008080b98c05600110104407200090770b241fc0020020b40080f610fe7f","town_h_var.tm2":"00380152009ee000e00f8b6708c0098021822b80010000000140232000800010","town_i_anm.tm2":"8867e8ff7debfeffffffffffefeeffeefdffffffffffffffffffffffffffffff","town_i_base.tm2":"8020c8c0ffff8e15fe353f17fdcbff82b6ffffff1fc00e90f8cce0fefff90000","town_i_var.tm2":"00d001180080c080f99091ce18e0f0d0f8e03fc0d0d0c29e403d0103c081c001","town_k_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","town_k_base.tm2":"02820763006040965ffc7ffc7ffcffffffffffffffffffffffffffffffffffff","town_k_var.tm2":"7ff98fefbfe7716679f670fef0ffe0fff0fbf0fff0ebffffefdffffffffeffff","town_l_anm.tm2":"00eaec6eecebeedeeceeeefefeeeefdeeeeeefffffeffeefffffeffeffffeefe","town_l_base.tm2":"00000000000800002804081608040c000000005602000200803c404000040000","town_l_var.tm2":"00308206e0178900ff0f91072fe08317c11705000130013803382018c001c011","town_m_anm.tm2":"effefeeefeefeeffeefffefffefffefffeffeeeeefeeffeffffffffeffffeefe","town_m_base.tm2":"8000cce000009007c807081018070c46987f0ab63de29b3fbf3f000087000000","town_m_var.tm2":"623c013a809e4767d7bf8c838443000006204000000001000100092200840054","town_n_anm.tm2":"a0f7fffffffbfffffdffffffffffffffffffffffffffffffffffffffffffff7f","town_n_base.tm2":"0080cce0ff3dbffffeff7ddfffff7ff39fffffffffdffffffff97ffdffe7ffff","town_n_var.tm2":"a89ffdfffffffffffffffffffffffffffbffffff1ff81f381f38f433c0c9c011","town_o_anm.tm2":"ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff","town_o_base.tm2":"c0e0cc600000f7fdffffff575fff1fb1fafff7f7efffff17e0ffffffaf804080","town_o_var.tm2":"48f0c93f0080b8eff2ff837b03fdc0dd01fbdffffbf8fff83fb8f783ffc1ff83","townroom_a_anm.tm2":"0000e8c6c47afedffdbfefffdffdebfffdffffffffffffffffffffffffffffff","townroom_a_base.tm2":"0000000000000000048000070000803a022202fb3000100030c9000a080be0a5","townroom_a_var.tm2":"000000008004000300028e100100200000006202e8ffffff04fc00fc08f800f8","townroom_b_anm.tm2":"c0fefce8e5fbfedffffffffffffffffffdffffffffffffffffffffffffffff7f","townroom_b_base.tm2":"0000905c0580033087f9ae8f4dff958effff8ffffbfff0cff8cf7f1f193efeff","townroom_b_var.tm2":"008483cb82ff9fff9effafffebfffdfff3fff3fffffffffffffffffefeff00f8","townroom_c_anm.tm2":"1070e8e6eefbfeffeceeeeeeeeeefeffffffffffffffffffffffffffffffffff","townroom_c_base.tm2":"000480c504003e322598020460e9507cf927ffff7bff90affe0e8ffd1bfffeff","townroom_c_var.tm2":"00c202cb803f0f2f0cf70ffcc3ffed7de87dff31ff01ff01c101800189019aff","underground_a_anm.tm2":"eeeefeeeeceeeeeeeeeeeeeeeeffeefeeeeeeeffffffffffffffffffffffffff","underground_a_base.tm2":"ecffffe3cefff3ff9fbfffff037000783fd7ffffffffffffffffffffffffffff","underground_a_var.tm2":"807f80ff80fffffffcffffffffffffffffffffffffffffffffffffffffffffff","underground_b_anm.tm2":"eceeffeeeeeeeeeeeeeeeeeeeeffffefeeeeeeffeeeeffffffffffffffffffff","underground_b_base.tm2":"00cc30faca57030018080fce027000700096ffffffffffffffffffffffffffff","underground_b_var.tm2":"00fc807f807fffdf84ff042efc1fc9ff4dff00f1e2ffffffffffffffffffffff","underground_c_anm.tm2":"00204208e6eaee4eecce06e2eeffffefeefeeeeeeeefffffffffffffffffff7f","underground_c_base.tm2":"0088007ed406000008083fc0007000180493fff7ffffffcfffffffffffffffff","underground_c_var.tm2":"0000009a80fd48ff7c9f24def8de8df8cdf880e1f0fff8fff8ffffffffffffff"};
var FF4_DECOR = {"CN_agart_village|dtown_h":["d1x3:,8,427,509,,","d1x2:,8,509,","d1x2:,29,266,"],"CN_agart_village|town_h":["1e6u194","1ur2e4o","d1x3:,8,427,509,,","d1x2:,29,266,"],"CN_agart_village|townroom_a":["14kx05h","mmm9hl","1v65r8z","7hidqk","166c3r4","iwzwil","ma29mf","tp7dt9","d2x2:,,107,108,268,284,,","d1x2:,142,280,","d1x2:,29,342,"],"CN_ancient_waterway|cave1_c":["1qst4or"],"CN_antlion_cave|cave1_b":["1kwvav5"],"CN_baron_castle1|castle1_b":["1ordasy","w9rrni"],"CN_baron_castle1|castleroom1_a":["edc4p0","1arbs62","11mdffy","x5ja25","1fm7h2a","un1ygw","16s9n7y","1t7loyk","15ajki3","1yjr1pw","1ncmi94","ukwdly","i8occr","1iluwoj","14wd76t","szxqvt","jyhbpc","kj26l","2xrgn4","ypq5mt","91m89d","d3x1:60,61,62,,,","d4x2:,,,,108,108,108,109,348,348,348,349,,,,"],"CN_baron_castle1|ship_d":[],"CN_baron_castle2|crystal1_a":["19p6h57"],"CN_baron_castle2|ship_f":[],"CN_baron_town|castleroom1_a":["ajqw2w","82bxyq","1q4c114","d1x2:,176,173,"],"CN_baron_town|town_a":["172ib8w","6yqhyx","18uvzw6","xv97fo","fkh2tc","1k0lvoj","d1x3:,491,24,509,,","d1x2:,29,266,"],"CN_baron_town|townroom_a":["14kx05h","c7djse","1ywpanv","188j2p","k1r8u3","1wch3lp","1v8bwgm","105rtxe","a4u5y2","aw5xqu","178zyc2","93b5n6","4bfh7c","1bl2lgg","4dwjal","1wshn89","q5k8uj","195lvnk","1imca9x","106wqn","d1x2:,188,45,","d1x2:,29,342,","d4x2:,,,,108,108,108,107,284,284,284,268,,,,"],"CN_bga_op|crystal1_a":[],"CN_bga_op|ship_a":[],"CN_cave_eblan|castleroom1_b":["18l732s","1vjn82s","1nxgox3","usk052","eld4gr","h2gkmr","eg4voe","1dzmsxw","1slon7i","1y1pdye","13m5m7v"],"CN_cave_eblan|cave1water_a":["1b7trqy","1po2gjd","1siu671","8m4sp9","d1x2:,199,200,"],"CN_cave_ordeals|cave1water_a":["8m4sp9"],"CN_cave_ordeals|crystal1_a":["eyggb7"],"CN_cave_ordeals|mountain_a":["drrjh2","p9g9bi","gddz1e"],"CN_chocobo|dtown_a":[],"CN_chocobo|town_a":["172ib8w","1tqyyzn","1j31ev2"],"CN_cid1|castle1_a":["ps5lf2","1l0id7y","m6uakg"],"CN_cid1|cave2_c":["v1lyqx"],"CN_cid1|town_d":["cfmgwl","1ny69wz","1p3p4zm","1q9d6r5","d1x3:,475,463,510,,"],"CN_cid2|town_h":["1e6u194","1ur2e4o","d1x3:,8,427,509,,","d1x2:,8,509,"],"CN_cid3|ship_a":[],"CN_crystal_palace|crystal1_a":["oqm0xs"],"CN_damcyan|castle1_c":["1hxopsa","1oxvcgj"],"CN_damcyan|castleroom2_b":["11varwq","bunxi2","1e5lxj0","19ti54","xthqi0","64n8m6","1ucwiyp","1s1mq97","1603z41","1wfbh50","1x6o45d","kgqdyz","1iunrvj","bd9erf","d1x3:,132,133,127,,","d1x3:,136,34,135,,"],"CN_damcyan|crystal1_a":[],"CN_dragon_trial1|castleroom1_a":["ajqw2w","82bxyq","1q4c114","d1x2:,176,173,"],"CN_dragon_trial1|town_a":["172ib8w","6yqhyx","18uvzw6","xv97fo","fkh2tc","1k0lvoj","d1x3:,491,24,509,,","d1x2:,29,266,"],"CN_dragon_trial1|townroom_a":["14kx05h","c7djse","1ywpanv","1ofofsz","188j2p","1wch3lp","105rtxe","a4u5y2","aw5xqu","178zyc2","93b5n6","k1r8u3","4bfh7c","1wshn89","q5k8uj","106wqn","d1x2:,29,342,","d1x2:,188,45,","d4x2:,,,,108,108,108,107,284,284,284,268,,,,"],"CN_dragon_trial2|cave2_c":["v1lyqx"],"CN_dragon_trial2|crystal1_a":["f4y6td"],"CN_dwarven1|castle2_b":[],"CN_dwarven1|castleroom2_a":["l39pq7","129qf0u","1xrtxl","12juald","1beprbl","uwdss4","96g3m6","1g0ps8t","57jxpe","10p2h44","1yufm2b","jklajt","f2u8cg","ll1nf3","b7vgo0","194jdlh","1yyrxga","tlndfs","1e547dj","itnzzs","1vzgqwl","9sa85h","wx1oop","i9vjlx","hp8vo3","evehks","1goxunq","1qdyist","114c4yd","4rot55","d1x3:,132,133,127,,","d1x2:,195,8,","d2x2:,,109,108,349,348,,","d1x3:,189,190,135,,","d1x2:,189,135,"],"CN_dwarven1|crystal1_a":[],"CN_dwarven1|townroom_a":["10oo66j","iwzwil","166ljvb","d1x2:,108,284,","d1x2:,46,45,"],"CN_eblan_castle|castle1_c":[],"CN_eblan_castle|castleroom1_b":["qbyiyh","18l732s","c4vocd","1gbbulx","16bk7rn","za13yv","dia15","d1x2:,101,185,"],"CN_edge|castleroom2_b":["11varwq","19rh3br","xthqi0","doc3zi","eo5n7r"],"CN_edge|cave2_c":["v1lyqx"],"CN_enter_plz|ship_f":[],"CN_etc1|cave1_e":["1atrn8z"],"CN_etc2|machine1_b":["1lbzec8","1gbfaro","jdvs56"],"CN_etc2|moonway_a":[],"CN_fabul1|castle1_a":["ps5lf2","1l0id7y","1a7kyvq","m6uakg"],"CN_fabul1|castleroom1_d":["58cmsh","fnft0t","1pg5ygq","tt2i2y","1280zj8","nwbkj6","5sacld","aau67f","128zv2t","1f2kg03","1dts5nv","1rgvhfk","pgwqb7","1hr1wyx","1lji66l","cfoh1f","58iw98","1i5agx5","4ruzkz","1ivt0hk","afjpkx","d1x3:,132,133,127,,","d1x2:,136,135,","d1x2:,108,348,"],"CN_fabul1|crystal1_a":["19p6h57"],"CN_fabul2|ship_c":[],"CN_falcon2|ship_h":["d1x3:,23,23,294,,"],"CN_falcon3|ship_i":[],"CN_falcon|ship_a":[],"CN_falcon|ship_e":["1qvk84e","p81d8p","d1x3:,22,22,295,,","d1x3:,23,23,294,,","d1x3:,195,245,197,,","d1x2:,195,197,"],"CN_feymarch|llusiontown_a":["18blqf4","dhh8az","hzjtq6","u72rhb","1of6ijb","1orfuih","1bikwx8"],"CN_giant_babil2|ship_f":[],"CN_giant_babil|machine1_b":[],"CN_giant_babil|machine2_a":[],"CN_gilbart|castle2_c":["f5giir"],"CN_gilbart|castleroom2_c":["1yvkult","sb3q5i","2bccsp","d1x2:,12,161,","d1x3:,,12,161,172,"],"CN_gilbart|cave1water_a":[],"CN_gilbart|cave2_c":["v1lyqx"],"CN_kaipo|dtown_g":[],"CN_kaipo|town_g":["1kurh2b","g5u8bv"],"CN_kaipo|townroom_b":["pa3qke","fklz44","rdivuh","2bwpwx","1cx0gez","1sods6q","bneoxf","2i3svm","164djs6","ukoeqx","q777ev","c9fop3","1tp1xap","zwm67t","d1x2:,29,342,","d2x2:,,188,189,268,284,,"],"CN_kokkols_forge|town_f":["d2x2:,,,,482,483,498,","d2x2:,,,,488,489,,505"],"CN_kokkols_forge|townroom_c":["1yh7k0m","7si0es","c6zc9h","1u441rz","17hcjy9","1gllsnw","1aihod7","1lfirt0","d1x3:,12,12,343,,","d1x2:,46,45,"],"CN_lair_father|moonway_a":["ravp0c"],"CN_lodestone|cave2_b":["18zay7d","10f6szp","1heg0ig","d1x2:,85,150,"],"CN_lodestone|crystal1_a":["19p6h57"],"CN_lodestone|town_k":["d1x3:,8,61,31,,"],"CN_lunar_ruins1|castleroom1_a":["1q4c114","15s22hh","3and8n","aln3h4"],"CN_lunar_ruins1|cave1_f":["dbdbv4"],"CN_lunar_ruins2|machine1_a":[],"CN_lunar_ruins2|moonway_a":["d1x2:,52,36,"],"CN_lunar_ruins3|town_l":["12z9nu4","1gujnjo","1aoi335","asvy18","8l1prl","d1x2:,29,266,"],"CN_lunar_ruins3|townroom_a":["y3i96d","14kx05h","t2tqh4","1b1b4rt","c7djse","166c3r4","mmm9hl","184krge","1g83e8","d1x2:,188,45,","d2x2:,,238,239,112,113,112,113","d1x2:,108,284,","d1x2:,142,280,","d1x2:,29,342,"],"CN_lunar_ruins4|cave2_a":["qjf67f","1lyuhil","17ep0ev"],"CN_lunar_ruins4|crystal2_a":[],"CN_lunar_ruins5|town_m":["1jaokj6","1jrp30r","d1x3:,,233,509,478,","d1x2:,8,509,"],"CN_lunar_subterrane1_2|castleroom1_f":[],"CN_lunar_subterrane1_2|crystal2_a":[],"CN_lunar_subterrane1|moonway_a":["1uqqs2n"],"CN_lunar_subterrane2|castle2_b":[],"CN_lunar_subterrane2|castleroom2_b":["11varwq","84635k","1aa74bx","kfwf24"],"CN_lunar_subterrane3|castleroom1_d":["177luvd"],"CN_lunar_subterrane4|llusiontown_a":[],"CN_lunar_subterrane4|mountain_b":["zn1lr","8tr2uo","fvmf7v","m6slgw","1gu6x3r","nm3vr0","kndjht"],"CN_lunar_subterrane5|town_d":["cfmgwl","1ny69wz"],"CN_lunar_subterrane5|townroom_a":["14kx05h","xw9g8x","9kmgh7","7wf7fg","d1x2:,199,280,","d1x2:,108,284,","d1x2:,107,268,"],"CN_lunar_tunnel|moonway_a":["mytp4x"],"CN_memory_floor1|cave1_c":[],"CN_memory_floor2|machine1_a":["1nzc6ts"],"CN_memory_floor2|machine2_a":["d2x3:628,630,48,50,180,181,,,,,,"],"CN_memory_floor3|mountain_b":["cyharx","zn1lr","1jsxc9l","1lmbzzp","fvmf7v","kndjht"],"CN_memory_floor4|cave1_f":[],"CN_memory_floor5|crystal2_a":[],"CN_memory_floor5|underground_b":[],"CN_memory_floor7|cave2_a":["1lyuhil","17ep0ev"],"CN_memory_floor9|moonway_a":[],"CN_memory_floor9|mountain_a":["c9jp0v","gddz1e","1m06dcs","kndjht","p9g9bi","j7pfg7"],"CN_mist_cave|cave1_a":["16y3v1e"],"CN_mist_cave|mountain_c":["d1x3:,8,61,31,,"],"CN_mist_village|town_i":["7e4vlb","1ccavl3"],"CN_mist_village|townroom_a":["14kx05h","s7v4m2","1v65r8z","1ywpanv","178zyc2","subpny","10aipcc","d1x2:,46,45,","d1x2:,127,342,"],"CN_mount_hobs|mountain_a":["drrjh2","p9g9bi","gddz1e","vj1m33"],"CN_mount_ordeals|crystal1_a":["f4y6td"],"CN_mount_ordeals|mountain_b":["kmxmn0","8tr2uo","zn1lr"],"CN_mysidia1|dtown_d":[],"CN_mysidia1|town_d":["cfmgwl","1p3p4zm","1ny69wz","a5f5uh","1q9d6r5","d1x3:,475,463,510,,"],"CN_mysidia1|townroom_a":["1aq7mqm","xw9g8x","c7djse","1b1b4rt","1v65r8z","mmm9hl","1qt4c3w","178zyc2","l5n3lr","79mysf","d1x2:,108,284,","d1x2:,29,342,","d1x2:,199,332,","d1x2:,391,375,"],"CN_mysidia3|castleroom1_a":[],"CN_mysidia3|crystal1_a":[],"CN_mythril_village|dtown_b":["d1x2:,29,266,"],"CN_mythril_village|town_b":["qexzlc","1o3ghqe","45bloo","1rvplac","d1x2:,492,509,511","d1x2:,29,266,"],"CN_mythril_village|townroom_a":["14kx05h","c7djse","1b1b4rt","1ywpanv","1v65r8z","mmm9hl","178zyc2","166c3r4","1g83e8","d1x2:,188,45,","d1x2:,29,342,"],"CN_new_developer_room|castleroom1_a":[],"CN_new_developer_room|crystal1_e":["d2x2:192,193,194,195,,,,"],"CN_new_developer_room|machine1_b":[],"CN_new_entrance|mountain_a":[],"CN_paladins_trial1|castle1_c":["9na76q","r4cls5"],"CN_paladins_trial1|castleroom1_a":["j44z5n","1arbs62","1oa0n0y","lw34wg","1jyp6qd","1yi94jz","1ygoj2c","16s9n7y","1otutwk","1htpwqq","14auhby","d1x3:,,12,10,13,"],"CN_paladins_trial1|cave2_b":[],"CN_paladins_trial2|mountain_a":[],"CN_paladins_trial2|town_l":["h21oee","1hivpeq","1y14kic","1gujnjo","k1w8hw","z41qpv","d1x2:,29,266,"],"CN_paladins_trial2|townroom_a":["iwzwil","178zyc2","14kx05h","1gaa8r3","1k1q2fv","a4u5y2","3v7p64","1ywpanv","aw5xqu","1v65r8z","fwty9l","10qzy5g","d1x2:,136,315,","d1x2:,161,160,"],"CN_passage_eidolons|cave2_a":[],"CN_passage_eidolons|ship_a":["d1x3:,22,22,295,,","d1x3:,23,23,294,,","d1x3:,30,31,296,,"],"CN_redwing2|ship_a":[],"CN_redwing|ship_a":["6923sy","bdpdgg","1ge7lg5","d1x3:,252,119,121,,"],"CN_rosa|cave2_c":["v1lyqx"],"CN_rosa|town_m":["1n1ttd","b10p5z","c8qwo2"],"CN_sealed_cave|cave2_a":["1rrla87","zj4j6s","qf2upw","d1x2:,62,516,532"],"CN_sealed_cave|crystal1_a":["mc8d2z"],"CN_summoner|cave1_a":[],"CN_summoner|cave2_c":["v1lyqx"],"CN_sylphs|underground_b":["bpiw8q","1ooqprh","1rhejqa","n2fsq","gsb9m6","d1x2:,26,405,"],"CN_tomra_village|ship_j":[],"CN_tomra_village|town_f":["d1x3:,286,286,265,,"],"CN_tomra_village|townroom_c":["k7rnvj","apcmry","1avn7t","ikesiy","1gllsnw","1lfirt0","165ihrn","170wvk0","d1x2:,29,342,","d1x3:,345,12,344,,","d1x2:,279,190,","d1x2:,108,284,"],"CN_tower_babil1|crystal1_a":[],"CN_tower_babil1|machine1_a":["1nzc6ts","14r2q0q"],"CN_tower_babil2|mountain_d":[],"CN_tower_babil2|ship_g":["d1x3:,23,23,294,,","d1x3:,30,31,296,,"],"CN_troia_castle1|castle1_a":["ps5lf2","1l0id7y"],"CN_troia_castle1|castleroom1_a":["1s69dn9","1yi94jz","n8igoj","1bacd0x","18eg3jt","1arbs62","1iluwoj","15s22hh","5nmpd9","l5zted","d1x2:,335,120,"],"CN_troia_castle1|crystal1_a":["19p6h57"],"CN_troia_castle2|ship_f":["d1x3:,364,380,516,,"],"CN_troia_town|castleroom1_c":["144topp","1famwol","i8ykrr","xry7a3","1o8erqu","18qcf4k","18svhv4","d1x3:,132,133,127,,","d1x3:,189,190,135,,","d1x3:,,12,10,13,"],"CN_troia_town|town_e":["nltr6w","15cso0j","bhv1jc","1enspx7","1s29p59","104qu8p","1cwbi06","d1x2:,29,266,"],"CN_troia_town|townroom_a":["14kx05h","c7djse","1iljkes","mmm9hl","1ywpanv","a4u5y2","178zyc2","cpt6f0","2eltz0","m83fb9","1b3ibqb","7hidqk","166c3r4","16235z","12ixb1t","184krge","128imac","d1x2:,29,342,","d1x2:,188,45,","d1x2:,136,315,","d1x2:,108,268,"],"CN_twin_wizard_boss|cave1_g":[],"CN_twin_wizard_boss|cave2_c":["v1lyqx"],"CN_twin_wizard_boss|crystal1_c":["kfey4j"],"CN_under_waterway|cave1_h":[],"CN_under_waterway|town_k":[],"CN_yang|cave1_a":[],"CN_yang|cave2_c":["v1lyqx"],"CN_zot|machine1_a":["1nzc6ts"]};
var FF4_OPLEN = [];
/* ===== FF4 Complete Collection Creator: engine (no DOM) =====
   Reads the player's own ISO piece by piece (it is far too big to hold in memory), unpacks the game's
   PAC archive, draws maps and edits text. Nothing from the game is stored in this page: every picture,
   map and line of text is read from the player's copy at run time.
   Formats worked out in this project (verified in PPSSPP on 2026-11-04): see FORMATS.md in the work folder. */
var FF4 = (function () {
  'use strict';
  var GAME = { id: 'ULUS10560', title: 'Final Fantasy IV: The Complete Collection', isoSize: 880771072 };

  /* ---------- reading the ISO ---------- */
  /* src: a browser File/Blob, or (in tests) any object with read(off, len) -> Promise<Uint8Array> */
  function Reader(src) {
    this.src = src; this.size = src.size;
  }
  Reader.prototype.read = function (off, len) {
    if (this.src.read) return this.src.read(off, len);
    return this.src.slice(off, off + len).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  };
  function u16(b, o) { return b[o] | b[o + 1] << 8; }
  function u32(b, o) { return (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0; }
  function put32(b, o, v) { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; b[o + 2] = (v >>> 16) & 255; b[o + 3] = (v >>> 24) & 255; }

  /* ISO9660: find a file by path, returns { lba, size } */
  function isoFind(rd, path) {
    return rd.read(16 * 2048, 2048).then(function (pvd) {
      if (String.fromCharCode(pvd[1], pvd[2], pvd[3], pvd[4], pvd[5]) !== 'CD001') throw new Error('not an ISO');
      var parts = path.replace(/^\//, '').toUpperCase().split('/');
      function walk(lba, size, i) {
        return rd.read(lba * 2048, size).then(function (d) {
          var p = 0;
          while (p < d.length) {
            var L = d[p];
            if (!L) { p = (Math.floor(p / 2048) + 1) * 2048; continue; }
            var nl = d[p + 32], nm = '';
            for (var k = 0; k < nl; k++) nm += String.fromCharCode(d[p + 33 + k]);
            nm = nm.replace(/;1$/, '').toUpperCase();
            if (nm === parts[i]) {
              var e = u32(d, p + 2), s = u32(d, p + 10);
              if (i === parts.length - 1) return { lba: e, size: s };
              return walk(e, s, i + 1);
            }
            p += L;
          }
          throw new Error('missing ' + path);
        });
      }
      return walk(u32(pvd, 156 + 2), u32(pvd, 156 + 10), 0);
    });
  }

  /* ISO9660: every file and folder with where its directory record sits (so a file can be moved or grown) */
  function isoList(rd) {
    return rd.read(16 * 2048, 2048).then(function (pvd) {
      var out = [];
      function walk(lba, size, pre) {
        return rd.read(lba * 2048, size).then(function (d) {
          var p = 0, subs = [];
          while (p < d.length) {
            var L = d[p];
            if (!L) { p = (Math.floor(p / 2048) + 1) * 2048; continue; }
            var nl = d[p + 32], nm = '';
            for (var k = 0; k < nl; k++) nm += String.fromCharCode(d[p + 33 + k]);
            if (nl > 1 || (d[p + 33] !== 0 && d[p + 33] !== 1)) {
              var e = { path: pre + '/' + nm.replace(/;1$/, '').toUpperCase(), lba: u32(d, p + 2), size: u32(d, p + 10), dir: !!(d[p + 25] & 2), rec: lba * 2048 + p };
              out.push(e); if (e.dir) subs.push(e);
            }
            p += L;
          }
          return subs.reduce(function (pr, e) { return pr.then(function () { return walk(e.lba, e.size, e.path); }); }, Promise.resolve());
        });
      }
      return walk(u32(pvd, 156 + 2), u32(pvd, 156 + 10), '').then(function () { return { pvd: pvd, files: out }; });
    });
  }
  function put32be(b, o, v) { b[o] = (v >>> 24) & 255; b[o + 1] = (v >>> 16) & 255; b[o + 2] = (v >>> 8) & 255; b[o + 3] = v & 255; }

  /* ---------- the PAC archive (PAC0 = index, PAC1 = data) ---------- */
  function pacTable(pac0) {
    var nrec = u32(pac0, 0), nfiles = u32(pac0, 4), nnames = u32(pac0, 8);
    var recs = [], files = [], i, base = 0x20 + nrec * 0x20, nb = base + nfiles * 64, out = {};
    for (i = 0; i < nrec; i++) recs.push([u32(pac0, 0x20 + i * 32 + 8), u32(pac0, 0x20 + i * 32 + 12)]);
    for (i = 0; i < nfiles; i++) {
      var b = base + i * 64;
      files.push({ b: b, isFile: u16(pac0, b + 2), fnOff: u32(pac0, b + 4), off: u32(pac0, b + 12), real: u32(pac0, b + 16), full: u32(pac0, b + 28) });
    }
    function name(o) { var s = ''; for (var k = nb + o; pac0[k]; k++) s += String.fromCharCode(pac0[k]); return s; }
    var counter = 1;
    (function walk(ri, prefix) {
      var fo = recs[ri][0], nf = recs[ri][1];
      for (var k = 0; k < nf; k++) {
        var fi = files[fo + k], p = (prefix ? prefix + '/' : '') + name(fi.fnOff);
        if (fi.isFile) { fi.path = p; out[p] = fi; } else { var nx = counter++; walk(nx, p); }
      }
    })(0, '');
    return out;
  }

  /* ---------- LZSS (the game's own compression) ---------- */
  var N = 4096, F = 18;
  function lzssDecode(src) {
    var size = u32(src, 0), out = new Uint8Array(size), ring = new Uint8Array(N), r = N - F, s = 4, d = 0, flags = 0, n = 0;
    while (s < src.length && d < size) {
      if (n % 8 === 0) flags = src[s++];
      if (flags & 1) { var c = src[s++]; out[d++] = c; ring[r] = c; r = (r + 1) & 4095; }
      else {
        var i = src[s], j = src[s + 1]; s += 2; i |= (j & 0xF0) << 4; j = (j & 15) + 2;
        for (var k = 0; k <= j; k++) { var x = ring[(i + k) & 4095]; if (d < size) out[d++] = x; ring[r] = x; r = (r + 1) & 4095; }
      }
      flags >>= 1; n++;
    }
    return out;
  }
  /* the start of every group of 8 tokens: where its flag byte is in the stream, and how much was decoded before it */
  function lzssGroups(src) {
    var size = u32(src, 0), s = 4, d = 0, g = [];
    while (s < src.length && d < size) {
      var flags = src[s]; g.push([s, d]); s++;
      for (var t = 0; t < 8 && s < src.length && d < size; t++) {
        if (flags & 1) { s++; d++; } else { d += (src[s + 1] & 15) + 3; s += 2; }
        flags >>= 1;
      }
    }
    g.push([s, Math.min(d, size)]);
    return g;
  }
  /* tokens for data[a..b), using data[a-4078..a) as the window already in the ring. lazy matching, deep search */
  function lzssTokens(data, a, b, chain) {
    chain = chain || 256;
    var heads = new Map(), toks = [];
    function key(p) { return data[p] | data[p + 1] << 8 | data[p + 2] << 16; }
    function addPos(p) { if (p + 3 > data.length) return; var k = key(p), l = heads.get(k); if (l) l.push(p); else heads.set(k, [p]); }
    for (var p = Math.max(0, a - (N - F)); p < a; p++) addPos(p);
    function find(d) {
      var bl = 0, bs = 0;
      if (d + 3 > b) return [0, 0];
      var lst = heads.get(key(d)); if (!lst) return [0, 0];
      var maxl = Math.min(F, b - d), lo = Math.max(0, lst.length - chain);
      for (var q = lst.length - 1; q >= lo; q--) {
        var src = lst[q]; if (d - src > N - F) break;
        var l = 3; while (l < maxl && data[src + l] === data[d + l]) l++;
        if (l > bl) { bl = l; bs = src; if (l === maxl) break; }
      }
      return [bl, bs];
    }
    var d = a;
    while (d < b) {
      var m = find(d);
      if (m[0] >= 3 && m[0] < F && d + 1 < b) {
        addPos(d); var m2 = find(d + 1); heads.get(key(d)).pop();
        if (m2[0] > m[0] + 1) m = [0, 0];
      }
      var step;
      if (m[0] >= 3) { toks.push([m[0], m[1]]); step = m[0]; } else { toks.push([1, -1]); step = 1; }
      for (var k = d; k < d + step; k++) addPos(k);
      d += step;
    }
    return toks;
  }
  /* split tokens until their count is a multiple of 8 (so the original stream can follow on a group boundary) */
  function padTokens(toks, d0) {
    var guard = 0;
    while (toks.length % 8 && guard++ < 64) {
      var need = 8 - toks.length % 8, i = toks.length - 1, done = false;
      for (; i >= 0; i--) {
        var t = toks[i];
        if (t[1] >= 0 && t[0] >= 4) { toks.splice(i, 1, [1, -1], [t[0] - 1, t[1] + 1]); done = true; break; }
        if (t[1] >= 0 && t[0] === 3 && need >= 2) { toks.splice(i, 1, [1, -1], [1, -1], [1, -1]); done = true; break; }
      }
      if (!done) throw new Error('cannot align tokens');
    }
    return toks;
  }
  function writeTokens(data, d, toks, out) {
    for (var i = 0; i < toks.length; i += 8) {
      var fp = out.length, flags = 0; out.push(0);
      for (var k = 0; k < 8 && i + k < toks.length; k++) {
        var t = toks[i + k];
        if (t[1] < 0) { flags |= 1 << k; out.push(data[d]); d += 1; }
        else { var pos = (N - F + t[1]) & 4095; out.push(pos & 255, ((pos >> 4) & 0xF0) | (t[0] - 3)); d += t[0]; }
      }
      out[fp] = flags;
    }
    return d;
  }
  function lzssEncode(data) {
    var out = [data.length & 255, (data.length >>> 8) & 255, (data.length >>> 16) & 255, (data.length >>> 24) & 255];
    writeTokens(data, 0, lzssTokens(data, 0, data.length), out);
    return new Uint8Array(out);
  }
  /* Re-compress an edited file while keeping every untouched part of the original compressed stream byte for byte.
     Returns { bytes, pieces } where pieces say which parts are the original's ('src', from, len) and which are new.
     That keeps patches tiny: they carry the edit and a few KB around it, not the game. */
  function lzssResync(orig, origDec, nd) {
    var G = lzssGroups(orig), diffs = [], i, L = Math.max(origDec.length, nd.length);
    for (i = 0; i < L; i++) if (i >= origDec.length || i >= nd.length || origDec[i] !== nd[i]) diffs.push(i);
    var out = [], pieces = [];
    function hdr() { out.push(nd.length & 255, (nd.length >>> 8) & 255, (nd.length >>> 16) & 255, (nd.length >>> 24) & 255); }
    hdr();
    if (!diffs.length && nd.length === origDec.length) { for (i = 4; i < orig.length; i++) out.push(orig[i]); return { bytes: new Uint8Array(out), pieces: [['new', 0, 4], ['src', 4, orig.length - 4]] }; }
    var gi = 0, di = 0, pos = 4;   /* pos = where we are in the original stream */
    function copyOrig(toS) { if (toS > pos) { pieces.push(['src', pos, toS - pos, out.length]); for (var k = pos; k < toS; k++) out.push(orig[k]); pos = toS; } }
    while (di < diffs.length) {
      var lo = diffs[di];
      /* last group that starts at or before the first change */
      /* (never the end marker: the original's last group may be only partly full, so new data must start inside it) */
      while (gi + 2 < G.length && G[gi + 1][1] <= lo) gi++;
      copyOrig(G[gi][0]);
      var start = G[gi][1];
      /* a group at least 4096 bytes past the last change in this cluster, with no change before it */
      var hi = lo, k2 = gi, ok = false;
      while (!ok) {
        while (di < diffs.length && diffs[di] <= hi + N) { hi = diffs[di]; di++; }
        k2 = gi; while (k2 + 1 < G.length && G[k2][1] < hi + N + 1) k2++;
        if (G[k2][1] >= hi + N + 1 && G[k2][1] < Math.min(origDec.length, nd.length) && k2 < G.length - 1) {
          if (di < diffs.length && diffs[di] < G[k2][1]) { hi = diffs[di]; continue; }
          ok = true;
        } else break;
      }
      var end = ok ? G[k2][1] : nd.length, from = out.length;
      var toks = lzssTokens(nd, start, end);
      if (ok) padTokens(toks);
      writeTokens(nd, start, toks, out);
      pieces.push(['new', from, out.length - from]);
      if (ok) { pos = G[k2][0]; gi = k2; } else { pos = orig.length; break; }
    }
    copyOrig(orig.length);
    pieces.unshift(['new', 0, 4]);
    return { bytes: new Uint8Array(out), pieces: pieces };
  }

  /* ---------- containers inside a PAC file (maps, tilesets...) ---------- */
  /* each 64-byte record: flags, offset, size, index (16 bytes) then the name (48 bytes).
     (Nov 4 night: reading the name first paired every name with the next file's data) */
  function entries(c) {
    var n = u32(c, 0) & 0xFFFF, out = [];
    for (var k = 0; k < n; k++) {
      var e = 64 * k; if (e + 64 > c.length) break;
      var nm = ''; for (var q = 16; q < 64 && c[e + q]; q++) nm += String.fromCharCode(c[e + q]);
      out.push({ name: nm, off: u32(c, e + 4), size: u32(c, e + 8) });
    }
    return out;
  }
  /* TIM2 8-bit (or 4-bit) picture: RGBA with the PSP's 16x8 swizzle undone; alpha 0..128 shown as 0..255 */
  function tim2(c, o) {
    if (!(c[o] === 0x54 && c[o + 1] === 0x49 && c[o + 2] === 0x4D && c[o + 3] === 0x32)) return null;
    var p = o + 16, clut = u32(c, p + 4), img = u32(c, p + 8), hsz = u16(c, p + 12), it = c[p + 19], w = u16(c, p + 20), h = u16(c, p + 22);
    if ((it !== 5 && it !== 4) || h % 8 || (it === 5 ? w % 16 : w % 32) || p + hsz + img + clut > c.length) return null;
    var px = p + hsz, pal = px + img, rgba = new Uint8ClampedArray(w * h * 4), four = it === 4, per = four ? w / 32 : w / 16;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var ix;
      if (four) { var nb = ((y >> 3) * per + (x >> 5)) * 256 + (y & 7) * 32 + (x & 31), by = c[px + (nb >> 1)]; ix = nb & 1 ? by >> 4 : by & 15; }   /* 16 colours, 32x8 blocks */
      else ix = c[px + ((y >> 3) * per + (x >> 4)) * 128 + (y & 7) * 16 + (x & 15)];
      var q = pal + ix * 4, t = (y * w + x) * 4;
      rgba[t] = c[q]; rgba[t + 1] = c[q + 1]; rgba[t + 2] = c[q + 2]; rgba[t + 3] = Math.min(255, c[q + 3] * 2);
    }
    return { w: w, h: h, rgba: rgba };
  }
  /* a picture entry that may be packed: 'LZTX' + LZSS (field sprites, fChara_###.tm2) */
  function pic(c, o, size) {
    if (c[o] === 0x4C && c[o + 1] === 0x5A && c[o + 2] === 0x54 && c[o + 3] === 0x58) { try { return tim2(lzssDecode(c.subarray(o + 4, o + size)), 0); } catch (e) { return null; } }
    return tim2(c, o);
  }
  /* a field map: w,h then 3 planes of w*h u16 (checked against a real PPSSPP frame, Nov 4 night).
     cells are 32x32 px. value & 0x3FF = bank*256 + tile: bank 0 = <family>_base, 1 = _var, 2 = _anm,
     each sheet 512x512 = 16x16 tiles of 32 px. plane 0 is drawn first, plane 1 on top; 0 = empty. */
  var CELL = 32;
  function mapCells(c, o, size) {
    var w = u16(c, o), h = u16(c, o + 2);
    if (!w || !h || w > 256 || h > 256 || 4 + w * h * 4 > size) return null;
    var np = 4 + w * h * 6 <= size ? 3 : 2, pl = [[], [], []];   /* world maps have two layers */
    for (var L = 0; L < 3; L++) for (var i = 0; i < w * h; i++) pl[L].push(L < np ? u16(c, o + 4 + (L * w * h + i) * 2) : 0);
    return { w: w, h: h, pl: pl };
  }
  function drawMap(m, banks, cs) {
    cs = cs || CELL; var st = CELL / cs;   /* big maps (the world) are drawn smaller: every st-th pixel of each 32px tile */
    var W = m.w * cs, H = m.h * cs, out = new Uint8ClampedArray(W * H * 4);
    [0, 1].forEach(function (L) {
      for (var cy = 0; cy < m.h; cy++) for (var cx = 0; cx < m.w; cx++) {
        var v = m.pl[L][cy * m.w + cx] & 0x3FF; if (!v) continue;
        var sh = banks[v >> 8]; if (!sh) continue;
        var t = v & 255, per = sh.w / CELL; if (t >= per * (sh.h / CELL)) continue;
        var tx = (t % per) * CELL, ty = Math.floor(t / per) * CELL;
        for (var y = 0; y < cs; y++) for (var x = 0; x < cs; x++) {
          var s = ((ty + y * st) * sh.w + tx + x * st) * 4; if (!sh.rgba[s + 3]) continue;
          var d = ((cy * cs + y) * W + cx * cs + x) * 4;
          out[d] = sh.rgba[s]; out[d + 1] = sh.rgba[s + 1]; out[d + 2] = sh.rgba[s + 2]; out[d + 3] = 255;
        }
      }
    });
    return { w: W, h: H, rgba: out };
  }
  /* walk/block data: 1 byte per cell (layer 0), bit 0 = blocked, 0x40 = exit (verified in PPSSPP) */
  function hitLayer(c, o, size, w, h) { if (size < w * h || size % (w * h)) return null; return c.subarray(o, o + w * h); }
  /* which tileset family a map uses: the one whose name starts like the map's (townroom_baron_01 -> townroom_a).
     returns the three sheet names for banks 0, 1, 2 */
  function sheetFor(ents, mapName, pick) {
    var stem = mapName.replace(/\.[^.]+$/, '').toLowerCase(), bg = /_bg$/.test(stem), pre = stem.split('_')[0];
    var suf = '_base' + (bg ? '_bg' : '') + '.tm2', fams = [];
    ents.forEach(function (e) { var n = e.name.toLowerCase(); if (n.slice(-suf.length) === suf) { var f = n.slice(0, -suf.length); if (f.replace(/_[^_]+$/, '') === pre) fams.push(f); } });
    if (!fams.length && bg) return sheetFor(ents, mapName.replace(/_bg(\.[^.]+)$/i, '$1'), pick);
    if (pick && fams.indexOf(pick) >= 0) fams = [pick];
    if (!fams.length) return null;
    var b = bg ? '_bg' : '';
    var varName = fams[0] + '_var' + b + '.tm2';
    if (!ents.some(function (e) { return e.name.toLowerCase() === varName; })) varName = fams[0] + '_variation' + b + '.tm2';   /* world maps */
    return { fam: fams[0], banks: [fams[0] + '_base' + b + '.tm2', varName, fams[0] + '_anm' + b + '.tm2'] };
  }

  /* ---------- text (message_en.lzs) ---------- */
  var T = {}, REV = {};
  (function () {
    var i; T[0xFD] = ' '; T[0xFE] = '\n'; T[0x40] = '.'; T[0x3F] = ','; T[0x41] = '!'; T[0x42] = '?'; T[0x46] = '\'';
    for (i = 0; i < 26; i++) { T[0x0B + i] = String.fromCharCode(97 + i); T[0x25 + i] = String.fromCharCode(65 + i); }
    for (i = 0; i < 10; i++) T[0x01 + i] = String(i);
    Object.keys(T).forEach(function (k) { REV[T[k]] = +k; });
  })();
  function h2(n) { return (n < 16 ? '0' : '') + n.toString(16); }
  function textDecode(s) {
    var o = '', i = 0;
    while (i < s.length) {
      var x = s[i]; if (x === 0) break;
      if ((x === 0xF1 || x === 0xF2) && s[i + 1] === 0xF5 && i + 2 < s.length) { o += '{' + (x === 0xF2 ? 'speaker' : 'name') + ':' + h2(s[i + 2]) + '}'; i += 3; continue; }
      if (x === 0xFF) { o += '{page}'; i++; continue; }
      if ((x === 0xC8 || x === 0xC9) && i + 1 < s.length) { o += '{' + h2(x) + h2(s[i + 1]) + '}'; i += 2; continue; }
      if (x === 0x92) { o += '{:}'; i++; continue; }
      if (T[x] !== undefined) { o += T[x]; i++; continue; }
      o += '{' + h2(x) + '}'; i++;
    }
    return o;
  }
  /* returns { bytes } or { bad: 'the letters it cannot write' } */
  function textEncode(t) {
    var out = [], i = 0, bad = '';
    while (i < t.length) {
      var ch = t[i];
      if (ch === '{') {
        var j = t.indexOf('}', i); if (j < 0) { bad += '{'; i++; continue; }
        var tag = t.slice(i + 1, j);
        if (tag === 'page') out.push(0xFF); else if (tag === ':') out.push(0x92);
        else if (/^(speaker|name):[0-9a-f]{2}$/i.test(tag)) { var kv = tag.split(':'); out.push(kv[0] === 'speaker' ? 0xF2 : 0xF1, 0xF5, parseInt(kv[1], 16)); }
        else if (/^([0-9a-f]{2})+$/i.test(tag)) for (var q = 0; q < tag.length; q += 2) out.push(parseInt(tag.substr(q, 2), 16));
        else bad += '{' + tag + '}';
        i = j + 1; continue;
      }
      if (ch === '’') ch = '\'';
      if (REV[ch] === undefined) bad += ch; else out.push(REV[ch]);
      i++;
    }
    out.push(0);
    return bad ? { bad: bad } : { bytes: new Uint8Array(out) };
  }
  function textLoad(d) {
    var first = u32(d, 0), n = first / 4, offs = [], out = [], i;
    for (i = 0; i < n; i++) offs.push(u32(d, i * 4));
    for (i = 0; i < n; i++) { var a = offs[i], e = a; while (e < d.length && d[e]) e++; out.push(d.subarray(a, e + 1)); }
    return { offs: offs, raw: out };
  }
  /* edited lines go at the end of the file and only their offset changes: every other byte stays as it was,
     so the patch stays small (and holds only the new lines) */
  function textApply(d, edits) {
    var n = u32(d, 0) / 4, keys = Object.keys(edits).map(Number).sort(function (a, b) { return a - b; }), add = 0;
    /* brand-new lines (numbers n, n+1, …) grow the line table by 4 bytes each; everything else moves along by that much */
    var extra = keys.filter(function (k) { return k >= n; }).length, sh = 4 * extra;
    keys.forEach(function (k) { add += edits[k].length; });
    var out = new Uint8Array(d.length + sh + add), p = d.length + sh;
    if (!sh) out.set(d);
    else {
      for (var i = 0; i < n; i++) put32(out, i * 4, u32(d, i * 4) + sh);
      out.set(d.subarray(4 * n), 4 * n + sh);
    }
    keys.forEach(function (k) { put32(out, k * 4, p); out.set(edits[k], p); p += edits[k].length; });
    return out;
  }

  /* ---------- the patch (BPS, streamed) ---------- */
  var _crcT = null;
  function crcTable() { if (_crcT) return _crcT; _crcT = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); _crcT[n] = c >>> 0; } return _crcT; }
  function crcUpd(crc, b) { var t = crcTable(); for (var i = 0; i < b.length; i++) crc = t[(crc ^ b[i]) & 255] ^ (crc >>> 8); return crc >>> 0; }
  function sha256(b) { var c = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : require('crypto').webcrypto; return c.subtle.digest('SHA-256', b).then(function (x) { return new Uint8Array(x); }); }

  /* Build the changed game files. changes: { 'data/x.lzs': newDecodedBytes } -> list of replacements in the ISO
     ({ at, bytes, pieces }), including the updated PAC0 index (sizes and checksums). */
  function buildReplacements(game, changes) {
    var reps = [], moved = [], pac0 = game.pac0.slice(), list = Object.keys(changes);
    return list.reduce(function (pr, path) {
      return pr.then(function () {
        var fi = game.table[path], at = game.pac1.lba * 2048 + fi.off;
        return game.rd.read(at, fi.real).then(function (orig) {
          /* a change can be worked out on its turn (a function of the original), so big batches never sit in memory all at once */
          var od = lzssDecode(orig), nd = typeof changes[path] === 'function' ? changes[path](od) : changes[path], r = lzssResync(orig, od, nd);
          if (r.bytes.length > fi.full) {
            /* no room in its old place: the file moves to the end of PAC1 (which grows; see growPac1) */
            moved.push({ fi: fi, bytes: r.bytes, path: path });
            put32(pac0, fi.b + 16, r.bytes.length);
            return sha256(r.bytes).then(function (h) { pac0.set(h, fi.b + 32); });
          }
          var full = new Uint8Array(fi.full); full.set(r.bytes);
          var pieces = r.pieces.map(function (p) { return p[0] === 'src' ? ['src', p[3], p[2], at + p[1]] : ['new', p[1], p[2]]; });
          if (fi.full > r.bytes.length) pieces.push(['new', r.bytes.length, fi.full - r.bytes.length]);
          reps.push({ at: at, bytes: full, pieces: pieces, path: path });
          put32(pac0, fi.b + 16, r.bytes.length);
          return sha256(r.bytes).then(function (h) { pac0.set(h, fi.b + 32); });
        });
      });
    }, Promise.resolve()).then(function () {
      return moved.length ? growPac1(game, moved, pac0, reps) : null;
    }).then(function () {
      reps.push({ at: game.pac0Loc.lba * 2048, bytes: pac0, pieces: null, path: 'PAC0.BIN' });
      reps.sort(function (a, b) { return a.at - b.at; });
      return reps;
    });
  }
  /* Files that outgrew their place go after the end of PAC1. PAC1 gets longer, the few small files that sat after it on the
     disc (icons, the menu tune) slide down to make room, and the ISO's folder records and volume size are updated to match.
     Sets reps.size to the new ISO size (the patch handles a bigger target). */
  function growPac1(game, moved, pac0, reps) {
    var B = 2048, rd = game.rd, p1 = game.pac1, p1end = p1.lba * B + p1.size;
    function up(n, a) { return Math.ceil(n / a) * a; }
    return isoList(rd).then(function (iso) {
      var off = up(p1.size, B);
      moved.forEach(function (m) { m.off = off; m.full = up(m.bytes.length, B); off += m.full;
        put32(pac0, m.fi.b + 12, m.off); put32(pac0, m.fi.b + 28, m.full); });
      var newP1Size = off, newP1End = p1.lba * B + newP1Size;
      var after = iso.files.filter(function (e) { return !e.dir && e.lba * B >= p1end; }).sort(function (a, b) { return a.lba - b.lba; });
      var vs = u32(iso.pvd, 80), firstOld = after.length ? after[0].lba : vs;
      var delta = Math.max(0, up(newP1End / B, 16) - firstOld), newVs = vs + delta, tsize = newVs * B;
      /* the tail: from the old end of PAC1 to the new end of the disc */
      var tail = new Uint8Array(tsize - p1end), pieces = [], cur = 0;
      function gap(to) { if (to > cur) pieces.push(['new', cur, to - cur]); cur = Math.max(cur, to); }
      moved.forEach(function (m) { tail.set(m.bytes, p1.lba * B + m.off - p1end); });
      return after.reduce(function (pr, e) {
        return pr.then(function () {
          var len = up(e.size, B), from = e.lba * B, to = (e.lba + delta) * B - p1end;
          return rd.read(from, len).then(function (b) { tail.set(b, to); gap(to); pieces.push(['src', to, len, from]); cur = to + len; });
        });
      }, Promise.resolve()).then(function () {
        gap(tail.length);
        reps.push({ at: p1end, bytes: tail, pieces: pieces, path: 'PAC1.BIN (end)' });
        /* folder records and the volume size */
        var sectors = {};
        function sec(abs) { var s = Math.floor(abs / B); return sectors[s] || (sectors[s] = rd.read(s * B, B)); }
        var p1rec = iso.files.filter(function (e) { return e.path === '/PSP_GAME/USRDIR/PAC1.BIN'; })[0];
        var edits = [{ rec: p1rec.rec, f: function (d, o) { put32(d, o + 10, newP1Size); put32be(d, o + 14, newP1Size); } }];
        if (delta) after.forEach(function (e) { edits.push({ rec: e.rec, f: function (d, o) { put32(d, o + 2, e.lba + delta); put32be(d, o + 6, e.lba + delta); } }); });
        edits.push({ rec: 16 * B, f: function (d) { put32(d, 80, newVs); put32be(d, 84, newVs); } });
        var bySec = {};
        edits.forEach(function (x) { var s = Math.floor(x.rec / B); (bySec[s] = bySec[s] || []).push(x); });
        return Promise.all(Object.keys(bySec).map(function (s) {
          return sec(s * B).then(function (d) { d = d.slice(); bySec[s].forEach(function (x) { x.f(d, x.rec - s * B); }); reps.push({ at: s * B, bytes: d, pieces: null, path: 'ISO folder' }); });
        })).then(function () { reps.size = tsize; game.moved = moved.map(function (m) { return m.path; }); });
      });
    });
  }
  /* BPS for a same-size target. Untouched bytes: SourceRead. Moved original bytes: SourceCopy.
     Only the edits are written into the patch. progress(frac) is called while reading the ISO for the checksums. */
  function buildBps(game, reps, meta, progress) {
    var out = [], size = game.rd.size, tsize = Math.max(size, reps.size || size), srcRel = 0;
    function num(x) { while (true) { var y = x % 128; x = Math.floor(x / 128); if (x === 0) { out.push(0x80 | y); break; } out.push(y); x--; } }
    function rel(off) { num(Math.abs(off) * 2 + (off < 0 ? 1 : 0)); }
    out.push(0x42, 0x50, 0x53, 0x31); num(size); num(tsize);
    var m = Array.from(new TextEncoder().encode(meta || '')); num(m.length); m.forEach(function (x) { out.push(x); });
    var pos = 0;
    function sourceRead(n) { while (n > 0) { var k = Math.min(n, 1 << 28); num((k - 1) * 4); n -= k; } }
    return Promise.all(reps.map(function (r) { var n = Math.max(0, Math.min(r.bytes.length, size - r.at)); return n ? game.rd.read(r.at, n) : Promise.resolve(new Uint8Array(0)); })).then(function (olds) {
      reps.forEach(function (r, ri) {
        if (r.at > pos) sourceRead(r.at - pos);
        var old = olds[ri], pieces = r.pieces || [['new', 0, r.bytes.length]];
        pieces.forEach(function (p) {
          if (p[0] === 'src') { num((p[2] - 1) * 4 + 2); rel(p[3] - srcRel); srcRel = p[3] + p[2]; return; }
          /* new bytes: skip runs that equal the original in place */
          var a = p[1], b = p[1] + p[2], i = a;
          while (i < b) {
            if (r.bytes[i] === old[i]) { var s = i; while (i < b && r.bytes[i] === old[i]) i++; if (i - s >= 8) { num((i - s - 1) * 4); continue; } i = s; }
            var q = i; while (q < b && !(r.bytes[q] === old[q] && q + 8 <= b && r.bytes.subarray(q, q + 8).every(function (v, z) { return v === old[q + z]; }))) q++;
            num((q - i - 1) * 4 + 1); for (var k = i; k < q; k++) out.push(r.bytes[k]); i = q;
          }
        });
        pos = r.at + r.bytes.length;
      });
      if (pos < tsize) { if (tsize > size) throw new Error('patch: the new end of the disc is not covered'); sourceRead(tsize - pos); }
      /* checksums: stream the ISO once (and the part past its old end, if the game grew) */
      var sc = 0xFFFFFFFF, tc = 0xFFFFFFFF, CH = 8 << 20, at = 0;
      function step() {
        if (at >= tsize) return Promise.resolve();
        var len = Math.min(CH, tsize - at), sl = Math.max(0, Math.min(len, size - at));
        return (sl ? game.rd.read(at, sl) : Promise.resolve(new Uint8Array(0))).then(function (b) {
          sc = crcUpd(sc, b);
          var t = b;
          if (sl < len) { t = new Uint8Array(len); t.set(b); }
          reps.forEach(function (r) {
            var a = Math.max(r.at, at), e = Math.min(r.at + r.bytes.length, at + len);
            if (a < e) { if (t === b) t = b.slice(); t.set(r.bytes.subarray(a - r.at, e - r.at), a - at); }
          });
          tc = crcUpd(tc, t); at += len; if (progress) progress(at / tsize);
          return step();
        });
      }
      return step().then(function () {
        function w32(v) { out.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255); }
        w32((sc ^ 0xFFFFFFFF) >>> 0); w32((tc ^ 0xFFFFFFFF) >>> 0);
        var pc = crcUpd(0xFFFFFFFF, new Uint8Array(out)); w32((pc ^ 0xFFFFFFFF) >>> 0);
        return { bytes: new Uint8Array(out), srcCrc: (sc ^ 0xFFFFFFFF) >>> 0, tgtCrc: (tc ^ 0xFFFFFFFF) >>> 0 };
      });
    });
  }
  /* the new ISO as a Blob made of slices of the player's file plus the changed parts (no huge copy in memory) */
  function buildIsoBlob(game, reps) {
    var parts = [], pos = 0, f = game.rd.src;
    reps.forEach(function (r) { if (r.at > pos) parts.push(f.slice(pos, r.at)); parts.push(r.bytes); pos = r.at + r.bytes.length; });
    if (pos < f.size) parts.push(f.slice(pos));
    return new Blob(parts, { type: 'application/octet-stream' });
  }

  /* ---------- open the game ---------- */
  function open(src) {
    var rd = new Reader(src), g = { rd: rd };
    if (rd.size !== GAME.isoSize) return Promise.reject(new Error('size'));
    return isoFind(rd, '/PSP_GAME/USRDIR/PAC0.BIN').then(function (l0) {
      g.pac0Loc = l0;
      return Promise.all([rd.read(l0.lba * 2048, l0.size), isoFind(rd, '/PSP_GAME/USRDIR/PAC1.BIN'), isoFind(rd, '/PSP_GAME/PARAM.SFO')]);
    }).then(function (r) {
      g.pac0 = r[0]; g.pac1 = r[1]; g.table = pacTable(r[0]);
      return rd.read(r[2].lba * 2048, r[2].size);
    }).then(function (sfo) {
      var s = ''; for (var i = 0; i < sfo.length; i++) s += sfo[i] >= 32 && sfo[i] < 127 ? String.fromCharCode(sfo[i]) : ' ';
      if (s.indexOf(GAME.id) < 0) throw new Error('id');
      g.cache = {};
      return g;
    });
  }
  /* a decoded file from PAC1 (cached) */
  function file(g, path) {
    if (g.cache[path]) return Promise.resolve(g.cache[path]);
    var fi = g.table[path]; if (!fi) return Promise.reject(new Error('no file ' + path));
    return g.rd.read(g.pac1.lba * 2048 + fi.off, fi.real).then(function (b) {
      var d = /\.lzs$/i.test(path) ? lzssDecode(b) : b; g.cache[path] = d; return d;
    });
  }

  /* ---------- from here on: the same work done by the PC program itself, because it is slow in a script (src/fast.cpp). Functions of the same name above are replaced by these; tests/same.js checks that every byte is the same ---------- */
  function lzssDecode(src) { return H.unpack(src); }
  function lzssResync(orig, od, nd) { return H.repack(orig, od, nd); }
  function crcUpd(c, b) { return H.crc(c, b); }
  function tim2(c, o) { return H.tim2(c, o); }
  function drawMap(m, banks, cs) { cs = cs || CELL; return { w: m.w * cs, h: m.h * cs, rgba: H.map(m.w, m.h, cs, Uint16Array.from(m.pl[0]), Uint16Array.from(m.pl[1]), [0, 1, 2, 3].map(function (i) { return banks[i] || null; })) }; }
  return { GAME: GAME, Reader: Reader, isoFind: isoFind, pacTable: pacTable, lzssDecode: lzssDecode, lzssEncode: lzssEncode, lzssResync: lzssResync, lzssGroups: lzssGroups,
    entries: entries, tim2: tim2, pic: pic, mapCells: mapCells, drawMap: drawMap, CELL: CELL, hitLayer: hitLayer, sheetFor: sheetFor,
    textDecode: textDecode, textEncode: textEncode, textLoad: textLoad, textApply: textApply,
    buildReplacements: buildReplacements, isoList: isoList, buildBps: buildBps, buildIsoBlob: buildIsoBlob, crcUpd: crcUpd, open: open, file: file, u32: u32 };
})();
if (typeof module !== 'undefined') module.exports = FF4;
/* FF4 Complete Collection Creator: the game's world data, read live from your own ISO.
   - The program file (EBOOT.BIN) is unlocked in your browser the same way PPSSPP does it (PSP type-2 PRX, AES-CBC with the
     public PSP keys) and locked again when you save, so your patch only carries the changed, still-locked bytes.
   - Map list, people, treasure chests and exits come from the program's own tables; what people say comes from the event
     scripts (data/event.lzs -> script.bin). Nothing from the game is stored in this page. */
var FF4W = (function () {
  'use strict';
  var OPLEN = FF4_OPLEN;
  function hx(s) { var a = new Uint8Array(s.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(s.substr(i * 2, 2), 16); return a; }
  /* public PSP keys (as in PPSSPP's libkirk / PrxDecrypter): kirk key 0x5D, the KIRK1 master key, the tag 0xD91613F0 key */
  var K5D = hx('115a5d20d53a8dd39cc5af410f0f186f'), KIRK1 = hx('98c940975c1d10e87fe60ea3fd03a8ba'), KD9 = hx('ebff40d8b41ae166913b8f64b6fcb712');
  var SUBTLE = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : require('crypto').webcrypto.subtle;
  var Z16 = new Uint8Array(16);
  function u16(b, o) { return b[o] | b[o + 1] << 8; }
  function u32(b, o) { return (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0; }
  function p16(b, o, v) { b[o] = v & 255; b[o + 1] = (v >> 8) & 255; }
  function p32(b, o, v) { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; b[o + 2] = (v >>> 16) & 255; b[o + 3] = (v >>> 24) & 255; }
  function cat(a, b) { var o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }
  function key(k) { return SUBTLE.importKey('raw', k, { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']); }
  /* AES-CBC without padding (WebCrypto always pads, so add a block that decrypts to a full padding block) */
  function cbcDec(k, data, iv) {
    iv = iv || Z16;
    return key(k).then(function (K) {
      var pad = new Uint8Array(16).fill(16);
      return SUBTLE.encrypt({ name: 'AES-CBC', iv: data.slice(data.length - 16) }, K, pad).then(function (c) {
        return SUBTLE.decrypt({ name: 'AES-CBC', iv: iv }, K, cat(data, new Uint8Array(c).slice(0, 16)));
      });
    }).then(function (p) { return new Uint8Array(p); });
  }
  function cbcEnc(k, data, iv) {
    return key(k).then(function (K) { return SUBTLE.encrypt({ name: 'AES-CBC', iv: iv || Z16 }, K, data); }).then(function (c) { return new Uint8Array(c).slice(0, data.length); });
  }
  function xor(a, b, bo) { var o = new Uint8Array(a.length); for (var i = 0; i < a.length; i++) o[i] = a[i] ^ b[bo + i]; return o; }

  /* ---------- the program file ---------- */
  /* the locked header, unpacked (as PPSSPP's PRXType2): t = tag, empty, id, sha1, kirk header, kirk metadata, prx header */
  function unpackHeader(inb) {
    var t = new Uint8Array(0x150);
    t.set(inb.subarray(0xD0, 0xD4), 0); t.set(inb.subarray(0xD4, 0x12C), 4);
    t.set(inb.subarray(0x140, 0x150), 0x5C); t.set(inb.subarray(0x12C, 0x140), 0x6C);
    t.set(inb.subarray(0x80, 0xB0), 0x80); t.set(inb.subarray(0xC0, 0xD0), 0xB0); t.set(inb.subarray(0xB0, 0xC0), 0xC0); t.set(inb.subarray(0, 0x80), 0xD0);
    return t;
  }
  function ebootInfo(inb) {
    if (u32(inb, 0xD0) !== 0xD91613F0) return Promise.reject(new Error('This game’s program file is a different version than expected.'));
    var seed = new Uint8Array(0x90);
    for (var i = 0; i < 9; i++) { seed.set(KD9, i * 16); seed[i * 16] = i; }
    var xb, h, t = unpackHeader(inb);
    return cbcDec(K5D, seed).then(function (x) { xb = x; return cbcDec(K5D, t.slice(0x5C, 0xBC)); }).then(function (d) {
      t.set(d, 0x5C);
      return cbcDec(K5D, xor(t.subarray(0x80, 0xC0), xb, 0x10));
    }).then(function (hh) {
      h = xor(hh, xb, 0x50);
      return cbcDec(KIRK1, h.slice(0, 32));
    }).then(function (k) {
      var n = u32(t, 0xC0), off = u32(t, 0xC4);
      return { aes: k.slice(0, 16), cmk: k.slice(16, 32), n: n, m: (n + 15) & ~15, st: 0x40 + 0x90 + off, doff: off, t: t, h: h, xb: xb };
    });
  }
  /* AES-CMAC (RFC 4493) on top of AES-CBC */
  function cmac(k, data) {
    function dbl(b) { var o = new Uint8Array(16), c = 0; for (var i = 15; i >= 0; i--) { var v = (b[i] << 1) | c; c = b[i] >> 7; o[i] = v & 255; } if (b[0] & 0x80) o[15] ^= 0x87; return o; }
    return cbcEnc(k, Z16).then(function (L) {
      var k1 = dbl(L), k2 = dbl(k1), n = Math.max(1, Math.ceil(data.length / 16)), full = data.length && data.length % 16 === 0;
      var m = new Uint8Array(n * 16); m.set(data); if (!full) m[data.length] = 0x80;
      var kk = full ? k1 : k2; for (var i = 0; i < 16; i++) m[(n - 1) * 16 + i] ^= kk[i];
      return cbcEnc(k, m).then(function (c) { return c.slice(c.length - 16); });
    });
  }
  function openEboot(g) {
    if (g.eb) return g.eb;
    return g.eb = FF4.isoFind(g.rd, '/PSP_GAME/SYSDIR/EBOOT.BIN').then(function (loc) {
      return g.rd.read(loc.lba * 2048, loc.size).then(function (enc) {
        return ebootInfo(enc).then(function (inf) {
          return cbcDec(inf.aes, enc.slice(inf.st, inf.st + inf.m)).then(function (plain) {
            var elf = plain.slice(0, inf.n), ph = u32(elf, 0x1C);
            if (u32(elf, 0) !== 0x464C457F) throw new Error('Could not unlock the program file.');
            for (var ol = 0; ol < 284; ol++) FF4_OPLEN[ol] = elf[0x28D638 + ol] + 1;   /* how long each script command is */
            return { loc: loc, enc: enc, inf: inf, plain: plain, elf: elf, vo: u32(elf, ph + 4) - u32(elf, ph + 8) };
          });
        });
      });
    });
  }
  /* the changed program, locked again. PPSSPP checks a CMAC over the locked data and a SHA-1 over the header, so both are
     worked out again (public PSP keys, same as PPSSPP's own decrypter). Only the header and the bytes from the first change on differ. */
  function ebootReplacement(g, elfNew) {
    return openEboot(g).then(function (E) {
      var I = E.inf, m = I.m, np = E.plain.slice(); np.set(elfNew.subarray(0, I.n));
      var first = -1;
      for (var i = 0; i < m; i += 16) { for (var j = 0; j < 16; j++) if (np[i + j] !== E.plain[i + j]) { first = i; break; } if (first >= 0) break; }
      if (first < 0) return null;
      var st = I.st, iv = first ? E.enc.slice(st + first - 16, st + first) : Z16, out = E.enc.slice(), t = I.t.slice(), h = I.h.slice();
      return cbcEnc(I.aes, np.slice(first, m), iv).then(function (c) {
        out.set(c, st + first);
        var hdr = new Uint8Array(0x30); p32(hdr, 0, 1); hdr.set(t.subarray(0xC0, 0xD0), 0x10);
        var body = new Uint8Array(0x30 + I.doff + m); body.set(hdr); body.set(out.subarray(0, I.doff), 0x30); body.set(out.subarray(st, st + m), 0x30 + I.doff);
        return cmac(I.cmk, body);
      }).then(function (dm) {
        h.set(dm, 0x30);
        return cbcEnc(K5D, xor(h, I.xb, 0x50));
      }).then(function (kh) {
        t.set(xor(kh, I.xb, 0x10), 0x80);
        var sh = new Uint8Array(4 + 16 + 0x58 + 0x10 + 0x40 + 0x10 + 0x80), o = 0;
        [t.subarray(0, 4), I.xb.subarray(0, 16), t.subarray(4, 0x5C), t.subarray(0x5C, 0x6C), t.subarray(0x80, 0xC0), t.subarray(0xC0, 0xD0), t.subarray(0xD0, 0x150)].forEach(function (a) { sh.set(a, o); o += a.length; });
        return SUBTLE.digest('SHA-1', sh);
      }).then(function (d) {
        t.set(new Uint8Array(d), 0x6C);
        return cbcEnc(K5D, t.slice(0x5C, 0xBC));
      }).then(function (e) {
        t.set(e, 0x5C);
        out.set(t.subarray(0x5C, 0x6C), 0x140); out.set(t.subarray(0x6C, 0x80), 0x12C); out.set(t.subarray(0x80, 0xB0), 0x80); out.set(t.subarray(0xB0, 0xC0), 0xC0);
        return { at: E.loc.lba * 2048 + 0x80, bytes: out.slice(0x80), pieces: null, path: 'EBOOT.BIN' };
      });
    });
  }

  /* ---------- tables in the program (addresses inside the game's program) ---------- */
  var MAPLIST = 0x2BBB2C, NMAPS = 1216, MAPREC = 0x2D9B40 + 0x48, OBJTAB = 0x2D8308, TREAS = 0x2D9364, SHOPS = 0x28A434, NSHOPS = 53;
  function World(g, E, scr) {
    this.g = g; this.E = E; this.elf = E.elf; this.scr = scr; this.byName = {};
    for (var mid = 0; mid < NMAPS; mid++) {
      var nm = this.cstr(this.v(u32(this.elf, this.v(MAPLIST + 12 * mid)))).toLowerCase();
      (this.byName[nm] = this.byName[nm] || []).push(mid);
    }
  }
  World.prototype.v = function (va) { return va + this.E.vo; };
  /* which tile sheets the game itself loads for a map: the map list's field word, byte 0 = area, byte 1 = set; area pointer list at
     0x2BF42C -> 16-byte sets (container, base, var, anm). Mist village was drawn with the wrong sheets before this (Nov 9). */
  World.prototype.tileset = function (mapFile, cont) {
    var ids = this.byName[(mapFile || '').toLowerCase()] || [], self = this, fams = {};
    ids.forEach(function (mid) {
      var fld = u32(self.elf, self.v(MAPLIST + 12 * mid + 4)), area = fld & 255, set = (fld >> 8) & 255;
      var ap = u32(self.elf, self.v(0x2BF42C + 4 * area)); if (!(ap > 0x200000 && ap < 0x400000)) return;
      if (cont) { var c0 = u32(self.elf, self.v(ap)); if (!(c0 > 0x200000 && c0 < 0x400000) || self.cstr(self.v(c0)).toLowerCase() !== ('data/' + cont + '.lzs').toLowerCase()) return; }   /* same map name in another place */
      var p = u32(self.elf, self.v(ap + 16 * set + 4)); if (!(p > 0x200000 && p < 0x400000)) return;
      var nm = self.cstr(self.v(p)).toLowerCase(); if (/_base(_bg)?$/.test(nm)) { var f = nm.replace(/_base(_bg)?$/, ''); fams[f] = (fams[f] || 0) + 1; }
    });
    var best = null; Object.keys(fams).forEach(function (f) { if (!best || fams[f] > fams[best]) best = f; }); return best;
  };
  World.prototype.mapFile = function (mid) { return mid >= 0 && mid < NMAPS ? this.cstr(this.v(u32(this.elf, this.v(MAPLIST + 12 * mid)))) : ''; };
  /* doors: square marked 0x40+N in the walk file uses entry N of the map's exit list (28 bytes: target map, x, y, facing, …);
     the list ends at -4. Target -3 is the world map. */
  World.prototype.exits = function (mid) {
    var r = this.rec(mid), out = [];
    if (!(r.exl > 0x200000 && r.exl < 0x300000)) return out;
    for (var k = 0; k < 64; k++) {
      var o = this.v(r.exl) + 28 * k, t = u32(this.elf, o) | 0;
      if (t === -4) break;
      out.push({ n: k, target: t, x: u32(this.elf, o + 4) | 0, y: u32(this.elf, o + 8) | 0, dir: u32(this.elf, o + 12), off: o });
    }
    return out;
  };
  World.prototype.doors = function (mapFile, hit, w, h) {
    var ids = this.byName[mapFile.toLowerCase()] || [], cells = {}, out = [];
    if (hit) for (var i = 0; i < Math.min(hit.length, w * h); i++) { var v = hit[i]; if ((v & 0xC0) === 0x40) (cells[v & 0x3f] = cells[v & 0x3f] || []).push([i % w, Math.floor(i / w)]); }
    if (!ids.length) return out;
    var ex = this.exits(ids[0]);
    ex.forEach(function (e) { (cells[e.n] || []).forEach(function (c, j) { out.push(Object.assign({}, e, { cx: c[0], cy: c[1], id: 'ex:' + e.off, first: j === 0 })); }); });
    return out;
  };
  World.prototype.cstr = function (o) { var s = ''; while (this.elf[o] && s.length < 64) s += String.fromCharCode(this.elf[o++]); return s; };
  World.prototype.rec = function (mid) { var o = this.v(MAPREC + 24 * mid), e = this.elf; return { exits: u32(e, o), exl: u32(e, o + 4), group: u32(e, o + 8), ix: u32(e, o + 12) }; };
  /* World map ways in (found Nov 10 2026). Code at 0x1C1240 / 0xD05F8 checks the player's world square against lists of 5-byte
     records: x, y, width, height, way-in id (x = 0 ends a list). Lists: VA 0x2BF6A4 Overworld, 0x2BF753 Underworld, 0x2BF785 Moon,
     0x2BF7AD / 0x2BF7D5 more Overworld lists, 0x2BF7FD more Underworld (later story and the other games' modes). The id picks a
     28-byte record at VA 0x2BF808: map, x, y, facing (where you arrive). Coming back out uses the map's own exit list
     (target -3 Overworld, -2 Underworld, -1 Moon, then the world square). */
  var ENTS = [[0x2BF6A4, 0], [0x2BF753, 1], [0x2BF785, 2], [0x2BF7AD, 0], [0x2BF7D5, 0], [0x2BF7FD, 1]], ENTDEST = 0x2BF808;
  World.prototype.entrances = function () {
    if (this._ents) return this._ents;
    var out = [], e = this.elf, self = this;
    ENTS.forEach(function (t, li) {
      for (var o = self.v(t[0]), k = 0; e[o] && k < 80; o += 5, k++) {
        var d = self.v(ENTDEST + 28 * e[o + 4]);
        out.push({ off: o, list: li, world: t[1], x: e[o], y: e[o + 1], w: e[o + 2], h: e[o + 3], id: e[o + 4], map: u32(e, d) | 0 });
      }
    });
    return (this._ents = out);
  };
  /* exits back out to a world map: {off, world, x, y} (the door list entries with target -3 / -2 / -1) */
  World.prototype.worldExits = function () {
    if (this._wex) return this._wex;
    var out = [];
    for (var m = 0; m < NMAPS; m++) this.exits(m).forEach(function (x) { if (x.target >= -3 && x.target <= -1) out.push({ off: x.off, id: 'ex:' + x.off, map: m, target: x.target, world: -1 - x.target === 0 ? 2 : -1 - x.target === 1 ? 1 : 0, x: x.x, y: x.y }); });
    return (this._wex = out);
  };
  /* castles, towers and big mountains drawn as pictures: EBOOT VA 0x2B98AC, 32-byte records (u32 sheet name ptr, x, y in map
     pixels, 0, source x0, y0, x1, y1), a zero record ends each of the 5 groups */
  World.prototype.worldPics = function () {
    if (this._wpics) return this._wpics;
    var out = [], e = this.elf, o = this.v(0x2B98AC);
    for (var gi = 0; gi < 5; gi++) {
      for (var k = 0; k < 40 && u32(e, o); k++, o += 32) {
        var sh = this.cstr(this.v(u32(e, o))).replace(/\.tm2$/i, ''), wm = /earth02/.test(sh) ? 'wld_map00s' : /earth/.test(sh) ? 'wld_map00' : /under/.test(sh) ? 'wld_map01' : 'wld_map02';
        out.push({ off: o, group: gi, sheet: sh, area: wm, world: /under/.test(sh) ? 1 : /luna/.test(sh) ? 2 : 0, x: u32(e, o + 4), y: u32(e, o + 8), sx0: u32(e, o + 16), sy0: u32(e, o + 20), sx1: u32(e, o + 24), sy1: u32(e, o + 28) });
      }
      o += 32;
    }
    return (this._wpics = out);
  };
  /* story warps out to a world map: event op 81 00 08 x y (e.g. leaving Baron Castle at the start: 81 00 08 6B 91 = square 107,145) */
  World.prototype.worldWarps = function () {
    if (this._wwarp) return this._wwarp;
    var out = [];
    /* also 83 00 08 x y (same, other mode) and 03 00 00 00 x y facing (the Red Wings airship set down at Baron, scripts 154 / 1318).
       id = script:offset of the x byte */
    

    var OL = typeof FF4_OPLEN !== 'undefined' ? FF4_OPLEN : null;
    for (var i = 0; i < this.scr.n; i++) { var s = this.scr.get(i), bnd = {}; if (OL) for (var b0 = 0; b0 < s.length; b0 += Math.max(1, OL[s[b0]] || 1)) bnd[b0] = 1; for (var q = 0; q + 4 < s.length; q++) {
      if ((s[q] === 0x81 || s[q] === 0x83) && s[q + 1] === 0 && s[q + 2] === 8 && s[q + 3] && s[q + 4]) out.push({ id: i + ':' + (q + 3), script: i, pos: q + 3, x: s[q + 3], y: s[q + 4] });
      else if ((s[q] === 0x03 || (s[q] === 0x04 && bnd[q])) && q + 6 < s.length && s[q + 1] === 0 && s[q + 2] === 0 && s[q + 3] === 0 && s[q + 4] && s[q + 5] && s[q + 6] < 8) out.push({ id: i + ':' + (q + 4), script: i, pos: q + 4, x: s[q + 4], y: s[q + 5], ship: 1 });
    } }
    return (this._wwarp = out);
  };
  /* map-screen place names: 10-byte records u16 a (0x200-0x2FF), b (name), x, y, world, near VA 0x26F8A0..0x270700 */
  World.prototype.worldLabels = function () {
    if (this._wlab) return this._wlab;
    var out = [], e = this.elf, lo = this.v(0x26F8A0), hi = this.v(0x270700);
    for (var o = lo; o < hi; o += 2) {
      var a = u16(e, o), b = u16(e, o + 2), x = u16(e, o + 4), y = u16(e, o + 6), wd = u16(e, o + 8);
      if (a >= 0x200 && a < 0x300 && b >= 0x500 && b < 0x600 && x > 0 && x < 256 && y < 256 && wd < 3) { out.push({ off: o, world: wd, x: x, y: y }); o += 8; }
    }
    return (this._wlab = out);
  };
  World.prototype.shops = function () {
    var out = [];
    for (var k = 0; k < NSHOPS; k++) {
      var o = this.v(u32(this.elf, this.v(SHOPS + 4 * k))), kind = u16(this.elf, o), items = [];
      for (var q = o + 2; items.length < 24; q += 2) { var it = u16(this.elf, q); if (it === 255) break; items.push(it); }
      out.push({ kind: kind, items: items, off: o });
    }
    return out;
  };
  /* new shop stock {shop: [items]} -> program edits. The 53 lists sit packed together (kind, items, 255); they are written back
     packed in the same space, so a shop can grow when others have room to spare. Returns {edits, free} or {err}. */
  World.prototype.shopEdits = function (ch) {
    var sh = this.shops(), self = this, start = Infinity, end = 0;
    sh.forEach(function (s) { start = Math.min(start, s.off); end = Math.max(end, s.off + 4 + 2 * s.items.length); });
    var lists = sh.map(function (s, k) { return ch[k] ? ch[k] : s.items; }), need = 0;
    lists.forEach(function (l) { need += 4 + 2 * l.length; });
    var free = (end - start - need) >> 1;
    if (!Object.keys(ch).length) return { edits: [], free: free };
    if (free < 0) return { err: 'The shops need room for ' + -free + ' more item' + (free === -1 ? '' : 's') + ' than the game has. Take something out of a shop.' };
    var bytes = new Uint8Array(end - start), at = 0, ptr = [];
    lists.forEach(function (l, k) {
      ptr.push(start + at); bytes[at] = sh[k].kind & 255; bytes[at + 1] = sh[k].kind >> 8; at += 2;
      l.concat([255]).forEach(function (it) { bytes[at] = it & 255; bytes[at + 1] = it >> 8; at += 2; });
    });
    while (at < bytes.length) { bytes[at] = 255; bytes[at + 1] = 0; at += 2; }
    var edits = [{ off: start, bytes: bytes }];
    sh.forEach(function (s, k) {
      var po = self.v(SHOPS + 4 * k), va = (u32(self.elf, po) + ptr[k] - s.off) >>> 0;
      edits.push({ off: po, bytes: new Uint8Array([va & 255, (va >> 8) & 255, (va >> 16) & 255, va >>> 24]) });
    });
    return { edits: edits, free: free };
  };
  /* treasure list for a map: [{n, item (0xffff = gil), gil, kind (0 = hidden, else chest), off (in program)}] */
  World.prototype.treasures = function (mid) {
    var r = this.rec(mid); if (!(r.group > 0 && r.group < NGROUPS)) return [];
    var o = this.v(TREAS + 8 * r.group), p = u32(this.elf, o), c = u32(this.elf, o + 4), out = [];
    if (!(p > 0x200000 && p < 0x300000 && c > 0 && c < 40)) return [];
    for (var k = 0; k < c; k++) { var q = this.v(p) + 12 * k; out.push({ n: k, item: u16(this.elf, q + 2), gil: u32(this.elf, q + 4), kind: u32(this.elf, q + 8), off: q }); }
    return out;
  };
  /* new chests (v0.9.17). The treasure group table has 251 lists (groups 0-250); what follows it is the map records, so
     "groups" 251+ are not chest lists (v0.9.16 wrote into them and broke two Baron Castle rooms' doors: TEST49).
     A room that gets new chests has its list moved into CHESTROOM (VA 0x288D10-0x2892B0: the job 16/17 level-up tables, free
     with "Final Fantasy IV only", no relocations inside) and its group's pointer/count changed.
     Chest ids: a chest is marked opened by its id in the story-flag bits. The game keeps flags 0-2399 at save+0x4110 and
     2400+ in a second bank at +0x463C (check: 0x1B29F8); every game chest is 1600-2267, and TEST49's ids 2593/2594 reopened
     forever, so new chests take ids from 1600-2399 that no chest or script uses (freeChestIds). */
  var NGROUPS = 251, CHESTROOM = [0x288D10, 0x2892B0];
  World.prototype.groupAt = function (gr) { var o = this.v(TREAS + 8 * gr); return { tab: o, ptr: u32(this.elf, o), count: u32(this.elf, o + 4) }; };
  World.prototype.recAt = function (mid) { return this.v(MAPREC + 24 * mid); };
  World.prototype.chestRoom = function () {   /* {va, end}: free space for moved chest lists (after any lists an earlier save put there) */
    var lo = CHESTROOM[0];
    for (var gr = 0; gr < NGROUPS; gr++) { var G = this.groupAt(gr); if (G.ptr >= CHESTROOM[0] && G.ptr < CHESTROOM[1]) lo = Math.max(lo, G.ptr + 12 * G.count); }
    return { va: lo, end: CHESTROOM[1] };
  };
  World.prototype.freeChestIds = function () {
    if (this._cid) return this._cid;
    var used = {}, lo = 1e9, hi = -1, e = this.elf;
    for (var gr = 0; gr < NGROUPS; gr++) { var G = this.groupAt(gr); if (!(G.ptr > 0x200000 && G.ptr < 0x300000 && G.count > 0 && G.count < 40)) continue;
      for (var k = 0; k < G.count; k++) { var id = u16(e, this.v(G.ptr) + 12 * k); if (id >= 1000 && id < 4000) { used[id] = 1; lo = Math.min(lo, id); hi = Math.max(hi, id); } } }
    for (var si = 0; si < this.scr.n; si++) { var s = this.scr.get(si), q = 0, st = 0; while (q < s.length - 1 && st++ < 20000) { var o = u16(s, q); if (o >= 0x200 && o !== 0xffff) break; if (o === 0x2f || o === 0x30) used[u16(s, q + 2)] = 1; if (o === 0x31 || o === 0x35) used[u16(s, q + 3)] = 1; q += oplen(o); } }
    var out = []; for (var i = lo; i < 0x960; i++) if (!used[i]) out.push(i);   /* below 2400: the flag bank the chest code writes (ids 2400+ live in a second bank) */
    return (this._cid = out);
  };
  

  World.prototype.scriptFlags = function () {
    if (this._sfl) return this._sfl; var used = {};
    for (var si = 0; si < this.scr.n; si++) { var s = this.scr.get(si), q = 0, st = 0; while (q < s.length - 1 && st++ < 20000) { var o = u16(s, q); if (o >= 0x200 && o !== 0xffff) break; if (o === 0x2f || o === 0x30) used[u16(s, q + 2)] = 1; if (o === 0x31 || o === 0x35) used[u16(s, q + 3)] = 1; q += oplen(o); } }
    return (this._sfl = used);
  };
  World.prototype.chestIdAlone = function (cid, mapFile) {
    if (!(cid >= 1600 && cid < 0x960) || this.scriptFlags()[cid]) return false;
    var mids = this.byName[(mapFile || '').toLowerCase()] || [], grs = {}, e = this.elf;
    for (var gr = 1; gr < NGROUPS; gr++) { var G = this.groupAt(gr); if (!(G.ptr > 0x200000 && G.ptr < 0x300000 && G.count > 0 && G.count < 40)) continue;
      for (var k = 0; k < G.count; k++) if (u16(e, this.v(G.ptr) + 12 * k) === cid) grs[gr] = 1; }
    for (var mid = 0; mid < NMAPS; mid++) { var g = this.rec(mid).group; if (grs[g] && mids.indexOf(mid) < 0) return false; }
    return true;
  };
  /* every treasure in the game (all groups), for whole-game swaps such as the FF2 US Heal option */
  World.prototype.allTreasures = function () {
    var out = [], seen = {};
    for (var gr = 1; gr < 400; gr++) {
      var o = this.v(TREAS + 8 * gr), p = u32(this.elf, o), c = u32(this.elf, o + 4);
      if (!(p > 0x200000 && p < 0x300000 && c > 0 && c < 16)) continue;
      for (var k = 0; k < c; k++) { var q = this.v(p) + 12 * k; if (seen[q]) continue; seen[q] = 1; out.push({ item: u16(this.elf, q + 2), off: q }); }
    }
    return out;
  };
  /* the program's people list for a map: 16-byte entries (type, sprite, x | y<<8, facing, flags, 0, talk offset, script+1) */
  World.prototype.objList = function (mid) {
    var r = this.rec(mid); if (r.ix >= 4000) return { main: -1, list: [] };
    var o = this.v(OBJTAB + 8 * r.ix), p = u32(this.elf, o), c = u32(this.elf, o + 4), list = [], main = -1;
    if (!(p > 0 && p < 0x400000 && c > 0 && c < 200)) return { main: -1, list: [] };
    for (var k = 0; k < c; k++) {
      var q = this.v(p) + 16 * k, e = this.elf;
      var it = { t: u16(e, q), s: u16(e, q + 2), x: e[q + 4], y: e[q + 5], u: u16(e, q + 6), f: u16(e, q + 8), talk: u16(e, q + 12), scr: u16(e, q + 14) - 1, off: q };
      if (k === 0) main = it.talk - 1;
      list.push(it);
    }
    return { main: main, list: list, tab: o };
  };

  /* ---------- event scripts ---------- */
  function Scripts(bin) {
    this.bin = bin; var n = u32(bin, 0); this.n = n; this.base = 4 + 4 * n; this.offs = [];
    for (var i = 0; i < n; i++) this.offs.push(u32(bin, 4 + 4 * i));
  }
  Scripts.prototype.get = function (i) { var a = this.base + this.offs[i], b = i + 1 < this.n ? this.base + this.offs[i + 1] : this.bin.length; return this.bin.subarray(a, b); };
  function oplen(o) { return OPLEN[o] || 2; }
  /* one talk path: lines shown, story-flag branches, and whether it opens the inn or a shop */
  function walk(s, p, stops) {
    var texts = [], br = [], steps = 0, svc = null, p0 = p;
    while (p < s.length - 1 && steps++ < 300) {
      if (p !== p0 && stops[p]) break;
      var o = u16(s, p);
      if (o === 0xffff || o >= 0x200 || o === 0xa5) break;
      var L = oplen(o), a = p + 2;
      if (o === 0x31) { br.push([u16(s, a + 1), u16(s, a + 3), s[a]]); p += L; continue; }
      if (o === 0x21 && s[a] === 0x29) { svc = ['inn', u16(s, a + 2)]; break; }
      if (o === 0x71) { svc = ['shop', s[a]]; break; }
      if (o === 0x10 || o === 0x0e || o === 0x0d) { texts.push(u16(s, a)); if (o === 0x10 || texts.length >= 8) break; }
      p += L;
    }
    return { texts: texts, br: br, svc: svc };
  }
  World.prototype.talk = function (si, off, stops) {
    if (!(si >= 0 && si < this.scr.n)) return [];
    var s = this.scr.get(si), w = walk(s, off, stops || {}), out = [];
    if (w.texts.length || w.svc) out.push({ flag: 0, msg: w.texts, svc: w.svc, at: off });
    var later = [];
    w.br.forEach(function (b) { var w2 = walk(s, b[1], stops || {}); if (w2.texts.length || w2.svc) later.push({ flag: b[0], set: b[2], msg: w2.texts, svc: w2.svc, at: b[1] }); });
    return out.concat(later.reverse());   /* the game checks the newest story flag first; show them in story order */
  };
  /* everyone standing on a map: from the program's list and from the map's own script (command 0x65) */
  World.prototype.people = function (mapFile) {
    var self = this, ids = this.byName[mapFile.toLowerCase()] || [], out = [], seen = {}, stops = {};
    var all = [];
    ids.forEach(function (mid) {
      var L = self.objList(mid);
      L.list.forEach(function (o, k) { if (k > 0 && o.t && o.s) all.push({ src: 'eb', mid: mid, k: k, spr: o.s, x: o.x, y: o.y, face: [0, 1, 2, 3][o.u & 0xff] || 0, talk: o.talk, scr: o.scr, off: o.off, type: o.t }); });
      if (L.main >= 0 && L.main < self.scr.n) {
        var s = self.scr.get(L.main), q = 0, steps = 0, back = {};
        while (q < s.length - 1 && steps++ < 4000) {
          var op = u16(s, q); if (op >= 0x200 && op !== 0xffff) break;
          /* added people: a jump at the start leads to code at the end, which jumps back to where the old start code ends */
          if (op === 0x1e) { var tg = u16(s, q + 2); if ((q === 0 && tg > q || tg < q && !back[q]) && tg < s.length) { back[q] = 1; q = tg; continue; } }
          if (op === 0x65) {
            var a = q + 2, mode = s[a], spr = u16(s, a + 1), talk = u16(s, a + 9), sc = u16(s, a + 11) - 1;
            if (spr && (mode === 2 || (mode === 3 && talk) || (mode === 8 && spr === 96))) all.push({ src: 'sc', mid: mid, fx: mode === 8 ? 'fire' : undefined, spr: spr, x: s[a + 3], y: s[a + 4], face: { 0: 1, 2: 3, 4: 0, 6: 2 }[s[a + 5] & 0x7f] || 0, talk: talk, scr: sc, script: L.main, pos: q });
          }
          q += oplen(op);
        }
      }
    });
    all.forEach(function (p) { if (p.talk && p.scr >= 0) { (stops[p.scr] = stops[p.scr] || {})[p.talk] = 1; } });
    all.forEach(function (p) {
      var k = p.x + ',' + p.y; if (seen[k]) return; seen[k] = 1;
      p.lines = p.talk && p.scr >= 0 ? self.talk(p.scr, p.talk, stops[p.scr]) : [];
      p.id = p.src === 'eb' ? 'eb:' + p.off : 'sc:' + p.script + ':' + p.pos;
      out.push(p);
    });
    return out;
  };
  World.prototype.chests = function (mapFile, hit, w, h) {
    var ids = this.byName[mapFile.toLowerCase()] || [], self = this, out = [], cells = {};
    if (hit) for (var i = 0; i < hit.length; i++) { var v = hit[i], j = i % (w * h); if (v >= 0x20 && v < 0x40 && cells[v - 0x20] === undefined) cells[v - 0x20] = [j % w, Math.floor(j / w)]; }
    for (var z = 0; z < ids.length && !out.length; z++) self.treasures(ids[z]).forEach(function (t) { if (cells[t.n]) { t.x = cells[t.n][0]; t.y = cells[t.n][1]; t.id = 'tr:' + t.off; out.push(t); } });
    return out;
  };

  function load(g) {
    if (g.world) return g.world;
    return g.world = Promise.all([openEboot(g), FF4.file(g, 'data/event.lzs')]).then(function (r) {
      var ev = r[1], e = FF4.entries(ev).filter(function (x) { return x.name === 'script.bin'; })[0];
      if (!e) throw new Error('No event scripts found.');
      return new World(g, r[0], new Scripts(ev.subarray(e.off, e.off + e.size)));
    });
  }

  /* ---------- writing ---------- */
  /* program edits: [{off, bytes}] -> replacement block (or null) */
  function programEdits(g, edits) {
    if (!edits.length) return Promise.resolve(null);
    return openEboot(g).then(function (E) {
      var elf = E.elf.slice();
      /* copies read the game as it was (so they are done first, from the untouched program) */
      edits.forEach(function (e) { if (e.from !== undefined) elf.set(E.elf.subarray(e.from, e.from + e.len), e.off); });
      edits.forEach(function (e) { if (e.from === undefined) elf.set(e.bytes, e.off); });
      return ebootReplacement(g, elf);
    });
  }
  /* rebuild data/event.lzs: script edits in place [{script, pos, bytes}] and code added to the end of scripts {script: bytes} */
  function eventFile(g, inPlace, appended) {
    return FF4.file(g, 'data/event.lzs').then(function (ev) {
      var ents = FF4.entries(ev), sc = ents.filter(function (x) { return x.name === 'script.bin'; })[0];
      var S = new Scripts(ev.subarray(sc.off, sc.off + sc.size)), parts = [];
      for (var i = 0; i < S.n; i++) {
        var s = S.get(i).slice();
        inPlace.forEach(function (e) { if (e.script === i) s.set(e.bytes, e.pos); });
        if (appended[i]) s = cat(s, appended[i]);
        parts.push(s);
      }
      var total = S.base; parts.forEach(function (p) { total += p.length; });
      var bin = new Uint8Array(total); p32(bin, 0, S.n); var at = S.base;
      parts.forEach(function (p, i) { p32(bin, 4 + 4 * i, at - S.base); bin.set(p, at); at += p.length; });
      /* container: same records, script.bin resized, the files after it moved along (32-byte aligned) */
      var out = [], off = ents[0].off, recs = ev.slice(0, ents[0].off), pos = off;
      var datas = ents.map(function (x) { return x.name === 'script.bin' ? bin : ev.subarray(x.off, x.off + x.size); });
      var size = off; datas.forEach(function (d) { size = ((size + 31) & ~31) + d.length; });
      var res = new Uint8Array((size + 31) & ~31); res.set(recs);
      datas.forEach(function (d, k) { pos = (pos + 31) & ~31; res.set(d, pos); p32(res, 64 * k + 4, pos); p32(res, 64 * k + 8, d.length); pos += d.length; });
      return res.subarray(0, pos);
    });
  }
  return { load: load, openEboot: openEboot, ebootReplacement: ebootReplacement, programEdits: programEdits, eventFile: eventFile, cbcDec: cbcDec, cbcEnc: cbcEnc, u16: u16, u32: u32, p16: p16, p32: p32, Scripts: Scripts, oplen: oplen };
})();
if (typeof module !== 'undefined') module.exports = FF4W;

/* Smaller pots (2/3 size, no new colours). Which tiles are pots and which plain floor sits under each come from FF4_POTS
   (tile numbers only). The pot outline is worked out from your ISO (the inn pot over its floor, Baron town), then each pot is cut
   out, resized by picking 2 of every 3 pixels, and stood back on its floor at the same base line. */
var FF4POTS = (function () {
  'use strict';
  var POTS = typeof FF4_POTS !== 'undefined' ? FF4_POTS : {}, SCALE0 = 2 / 3, SCALE = SCALE0, MASKS = null, REFS = [['townroom_a_var.tm2', 229, 209], ['town_a_var.tm2', 25, 21]];
  function u16(b, o) { return b[o] | b[o + 1] << 8; }
  function u32(b, o) { return (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0; }
  /* an 8-bit TIM2 sheet: read/write palette numbers (PSP 16x8 swizzle) */
  function Sheet(d, o) {
    var hsz = u16(d, o + 28), it = d[o + 35]; this.ok = it === 5; this.w = u16(d, o + 36); this.h = u16(d, o + 38);
    this.px = o + 16 + hsz; this.pal = this.px + u32(d, o + 24); this.d = d; this.per = this.w / 16;
  }
  Sheet.prototype.at = function (x, y) { return this.px + ((y >> 3) * this.per + (x >> 4)) * 128 + (y & 7) * 16 + (x & 15); };
  Sheet.prototype.tile = function (t) {
    var tx = (t % (this.w / 32)) * 32, ty = Math.floor(t / (this.w / 32)) * 32, out = new Uint8Array(1024);
    for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) out[y * 32 + x] = this.d[this.at(tx + x, ty + y)];
    return out;
  };
  Sheet.prototype.put = function (t, v) {
    var tx = (t % (this.w / 32)) * 32, ty = Math.floor(t / (this.w / 32)) * 32;
    for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) this.d[this.at(tx + x, ty + y)] = v[y * 32 + x];
  };
  Sheet.prototype.rgb = function (i) { var p = this.pal + i * 4; return [this.d[p], this.d[p + 1], this.d[p + 2]]; };
  /* 32x32 binary morphology with the 4-neighbour cross, outside counted as empty (as scipy.ndimage) */
  function nb(m, i, f) { var x = i & 31, y = i >> 5; return f(x > 0 ? m[i - 1] : 0, x < 31 ? m[i + 1] : 0, y > 0 ? m[i - 32] : 0, y < 31 ? m[i + 32] : 0); }
  function dil(m) { var o = new Uint8Array(1024); for (var i = 0; i < 1024; i++) o[i] = m[i] || nb(m, i, function (a, b, c, d) { return a || b || c || d; }) ? 1 : 0; return o; }
  function ero(m) { var o = new Uint8Array(1024); for (var i = 0; i < 1024; i++) o[i] = m[i] && nb(m, i, function (a, b, c, d) { return a && b && c && d; }) ? 1 : 0; return o; }
  function flood(m, starts, val) { var seen = new Uint8Array(1024), st = starts.slice(), out = []; st.forEach(function (i) { seen[i] = 1; });
    while (st.length) { var i = st.pop(); out.push(i); var x = i & 31, y = i >> 5; [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(function (p) { if (p[0] < 0 || p[0] > 31 || p[1] < 0 || p[1] > 31) return; var j = p[1] * 32 + p[0]; if (!seen[j] && m[j] === val) { seen[j] = 1; st.push(j); } }); }
    return out; }
  /* the pot outlines, drawn from the player's own game: 0 = indoor clay pot, 1 = outdoor stone urn */
  function mask(d, ref) {
    var e = FF4.entries(d).filter(function (x) { return x.name.toLowerCase() === ref[0]; })[0], S = new Sheet(d, e.off);
    var a = S.tile(ref[1]), b = S.tile(ref[2]), m = new Uint8Array(1024), i;
    for (i = 0; i < 1024; i++) { var p = S.rgb(a[i]), q = S.rgb(b[i]); m[i] = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 45 ? 1 : 0; }
    m = ero(ero(dil(dil(m))));
    /* fill holes: background not reachable from the border becomes pot */
    var border = []; for (var k = 0; k < 32; k++) [k, 992 + k, k * 32, k * 32 + 31].forEach(function (j) { if (!m[j]) border.push(j); });
    var outside = new Uint8Array(1024); flood(m, border.filter(function (j, n, A) { return A.indexOf(j) === n; }), 0).forEach(function (j) { outside[j] = 1; });
    for (i = 0; i < 1024; i++) if (!outside[i]) m[i] = 1;
    /* biggest piece only */
    var lab = new Int32Array(1024), best = null;
    for (i = 0; i < 1024; i++) if (m[i] && !lab[i]) { var part = flood(m, [i], 1); part.forEach(function (j) { lab[j] = 1; }); if (!best || part.length > best.length) best = part; }
    var one = new Uint8Array(1024); (best || []).forEach(function (j) { one[j] = 1; });
    return dil(one);
  }
  /* the finished small indoor pot (the inn pot of Baron town, shrunk the same way), in colours: outdoor urns are swapped for it,
     so every pot in the game looks the same */
  var SMALL = null;
  function smallPot(d) {
    var e = FF4.entries(d).filter(function (x) { return x.name.toLowerCase() === REFS[0][0]; })[0], S = new Sheet(d, e.off), pot = S.tile(REFS[0][1]), M = MASKS[0];
    var y0 = 32, y1 = 0, x0 = 32, x1 = 0, x, y;
    for (y = 0; y < 32; y++) for (x = 0; x < 32; x++) if (M[y * 32 + x]) { if (y < y0) y0 = y; if (y + 1 > y1) y1 = y + 1; if (x < x0) x0 = x; if (x + 1 > x1) x1 = x + 1; }
    var H = Math.max(1, Math.round((y1 - y0) * SCALE)), W = Math.max(1, Math.round((x1 - x0) * SCALE)), px = [], m = [];
    for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) {
      var py = Math.min(y1 - 1, Math.floor(y0 + (r + .5) / SCALE)), qx = Math.min(x1 - 1, Math.floor(x0 + (c + .5) / SCALE)), k = py * 32 + qx;
      m.push(M[k]); px.push(S.rgb(pot[k]));
    }
    return { w: W, h: H, px: px, m: m };
  }
  function outline(g) {
    if (MASKS) return Promise.resolve(MASKS);
    return FF4.file(g, 'data/CN_baron_town.lzs').then(function (d) { MASKS = REFS.map(function (r) { return mask(d, r); }); SMALL = smallPot(d); return MASKS; });
  }
  function nearest(S, rgb, cache) {
    var key = rgb.join(','); if (cache[key] !== undefined) return cache[key];
    var best = 0, bd = 1e9;
    for (var j = 0; j < 256; j++) { if (!(S.d[S.pal + j * 4 + 3] > 0)) continue; var q = S.rgb(j), dd = Math.abs(rgb[0] - q[0]) + Math.abs(rgb[1] - q[1]) + Math.abs(rgb[2] - q[2]); if (dd < bd) { bd = dd; best = j; } }
    return cache[key] = best;
  }
  function opening(m) { return dil(ero(m)); }
  /* every colour of one sheet -> the nearest opaque colour of another (first on ties): no new colours */
  function palMap(A, B) {
    var out = new Uint8Array(256), ok = [];
    for (var j = 0; j < 256; j++) if (B.d[B.pal + j * 4 + 3] > 0) ok.push(j);
    for (var i = 0; i < 256; i++) {
      var p = A.rgb(i), best = -1, bd = 1e9;
      ok.forEach(function (j) { var q = B.rgb(j), dd = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); if (dd < bd) { bd = dd; best = j; } });
      out[i] = best;
    }
    return out;
  }
  function alpha(S, t) { var o = new Uint8Array(1024); for (var i = 0; i < 1024; i++) o[i] = S.d[S.pal + t[i] * 4 + 3] > 0 ? 1 : 0; return o; }
  /* Shrink one pot to 2/3, nearest pixel, standing on the same base line.
     ref 0 = indoor clay pot (all in one tile); ref 1 = outdoor stone urn, whose rim sits in the tile above:
     rim = { px, op, top } (that rim's pixels/opaque mask, already in this sheet's colours) so the whole urn shrinks as one.
     ground/gone: for an urn standing behind another one (its tile has the front urn's rim painted on its base). */
  function shrink(pot, floor, dy, dx, ref, rim, ground, gone, S, scale) {
    var SCALE = scale || SCALE0;
    var MASK = MASKS[ref || 0], m = new Uint8Array(1024), x, y, i;
    for (y = 0; y < 32; y++) for (x = 0; x < 32; x++) { var sy = y - dy, sx = x - dx; if (sy >= 0 && sy < 32 && sx >= 0 && sx < 32 && MASK[sy * 32 + sx]) m[y * 32 + x] = 1; }
    if (ref === 1) {
      var g = m; if (gone) { g = new Uint8Array(1024); for (i = 0; i < 1024; i++) g[i] = m[i] || gone[i] ? 1 : 0; }
      var keep = dil(g); for (i = 0; i < 1024; i++) keep[i] = keep[i] ? 0 : 1;
      if (ground) {
        var gd = gone ? dil(gone) : null, far = new Uint8Array(1024);
        for (i = 0; i < 1024; i++) { var p = S.rgb(ground[i]), q = S.rgb(pot[i]); far[i] = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 90 && m[i] && !(gd && gd[i]) ? 1 : 0; }
        far = opening(far); for (i = 0; i < 1024; i++) if (far[i]) keep[i] = 1;
      }
      floor = floor.slice(); for (i = 0; i < 1024; i++) if (keep[i]) floor[i] = (ground || pot)[i];
    }
    /* canvas: r rim rows on top of the 32 body rows */
    var r = rim ? 32 - rim.top : 0, CH = 32 + r, C = new Uint8Array(CH * 32), CM = new Uint8Array(CH * 32);
    for (i = 0; i < 1024; i++) { C[r * 32 + i] = pot[i]; CM[r * 32 + i] = m[i]; }
    for (i = 0; i < r * 32; i++) { C[i] = rim.px[rim.top * 32 + i]; CM[i] = rim.op[rim.top * 32 + i]; }
    var y0 = CH, y1 = 0, x0 = 32, x1 = 0;
    for (y = 0; y < CH; y++) for (x = 0; x < 32; x++) if (CM[y * 32 + x]) { if (y < y0) y0 = y; if (y + 1 > y1) y1 = y + 1; if (x < x0) x0 = x; if (x + 1 > x1) x1 = x + 1; }
    var H = Math.max(1, Math.round((y1 - y0) * SCALE)), W = Math.max(1, Math.round((x1 - x0) * SCALE)), out = floor.slice();
    var oy = y1 - r - H, ox = Math.max(0, Math.min(32 - W, ((x0 + x1) >> 1) - (W >> 1))), skip = oy < 0 ? -oy : 0;
    var newm = new Uint8Array(1024);
    if (ref === 1 && SMALL) {
      /* outdoor urn: the small indoor pot stands where the urn stood (same base line, same middle) */
      var cache = {}, sy0 = y1 - r - SMALL.h, sx0 = Math.max(0, Math.min(32 - SMALL.w, ((x0 + x1) >> 1) - (SMALL.w >> 1)));
      for (var q2 = 0; q2 < SMALL.h; q2++) for (var c2 = 0; c2 < SMALL.w; c2++) {
        var ty = sy0 + q2, tx = sx0 + c2, k2 = q2 * SMALL.w + c2; if (ty < 0 || ty > 31 || !SMALL.m[k2]) continue;
        out[ty * 32 + tx] = nearest(S, SMALL.px[k2], cache); newm[ty * 32 + tx] = 1;
      }
      H = 0;
    }
    for (var rr = skip; rr < H; rr++) for (var c = 0; c < W; c++) {
      var py = Math.min(y1 - 1, Math.floor(y0 + (rr + .5) / SCALE)), px = Math.min(x1 - 1, Math.floor(x0 + (c + .5) / SCALE));
      if (CM[py * 32 + px]) { out[(oy + rr) * 32 + ox + c] = C[py * 32 + px]; newm[(oy + rr) * 32 + ox + c] = 1; }
    }
    if (ref === 1) {
      var vis = dil(gone ? g : m); for (i = 0; i < 1024; i++) if (newm[i]) vis[i] = 0;
      out = despeck(out, vis, S, ground || pot);
    }
    return out;
  }
  /* Small light bits of the borrowed floor (a curb corner, a stone) left floating in the uncovered ground are filled with the
     nearest plain ground pixel. Kept: bits that carry on into the ground around them, or run off an edge where the old tile
     shows the same colour. */
  function despeck(out, vis, S, orig) {
    var i, k, rgb = [], org = [], vi = [];
    for (i = 0; i < 1024; i++) { rgb.push(S.rgb(out[i])); org.push(S.rgb(orig[i])); if (vis[i]) vi.push(i); }
    if (!vi.length) return out;
    var med = [0, 1, 2].map(function (ch) { var a = vi.map(function (j) { return rgb[j][ch]; }).sort(function (x, y) { return x - y; }), n = a.length;
      return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; });
    var ms = med[0] + med[1] + med[2], odd = new Uint8Array(1024), plain = new Uint8Array(1024);
    function dist(p, q) { return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); }
    vi.forEach(function (j) { var p = rgb[j], s = p[0] + p[1] + p[2];
      odd[j] = (s - ms > 50) || (p[2] - p[0] > -10 && s - ms > 15) ? 1 : 0; plain[j] = dist(p, med) <= 45 ? 1 : 0; });
    var good = vi.filter(function (j) { return plain[j]; }); if (!good.length) return out;
    var big = dil(dil(odd)), lab = new Int32Array(1024), n = 0;
    for (i = 0; i < 1024; i++) if (big[i] && !lab[i]) { n++; var st = [i]; lab[i] = n; while (st.length) { var q = st.pop(), y = q >> 5, x = q & 31;
      [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].forEach(function (a) { if (a[0] >= 0 && a[0] < 32 && a[1] >= 0 && a[1] < 32) { var j = a[0] * 32 + a[1]; if (big[j] && !lab[j]) { lab[j] = n; st.push(j); } } }); } }
    var fixed = [];
    for (k = 1; k <= n; k++) {
      var comp = new Uint8Array(1024), cnt = 0, cm = [0, 0, 0], list = [];
      for (i = 0; i < 1024; i++) if (lab[i] === k && odd[i]) { comp[i] = 1; cnt++; list.push(i); }
      if (!cnt || cnt > 20) continue;
      list.forEach(function (j) { cm[0] += rgb[j][0]; cm[1] += rgb[j][1]; cm[2] += rgb[j][2]; }); cm = [cm[0] / cnt, cm[1] / cnt, cm[2] / cnt];
      var ring = dil(comp), keep = false;
      for (i = 0; i < 1024 && !keep; i++) if (ring[i] && !vis[i] && dist(rgb[i], cm) <= 60) keep = true;
      if (keep) continue;
      for (var t = 0; t < list.length && !keep; t++) { var y2 = list[t] >> 5, x2 = list[t] & 31; if ((y2 === 0 || y2 === 31 || x2 === 0 || x2 === 31) && dist(org[list[t]], cm) <= 60) keep = true; }
      if (keep) continue;
      list.forEach(function (j) { var y3 = j >> 5, x3 = j & 31, best = -1, bd = 1e9;
        good.forEach(function (gq) { var dd = Math.abs((gq >> 5) - y3) + Math.abs((gq & 31) - x3); if (dd < bd) { bd = dd; best = gq; } });
        fixed.push([j, out[best]]); });
    }
    if (fixed.length) { out = out.slice(); fixed.forEach(function (f) { out[f[0]] = f[1]; }); }
    return out;
  }
  



  var BARRELS = {
    CN_baron_town: [{ sheet: 'town_a_var.tm2', body: 29, lid: ['town_a_var.tm2', 12], lidVal: 0x10c, floor: ['town_a_base.tm2', 48], maps: { 'town_baron_01.cn2': [[1, 597, 0], [1, 631, 0]] } }],
    CN_dragon_trial1: [{ sheet: 'town_a_var.tm2', body: 29, lid: ['town_a_var.tm2', 12], lidVal: 0x10c, floor: ['town_a_base.tm2', 48], maps: { 'town_dragonknights_trial_01.cn2': [[1, 597, 0], [1, 631, 0]] } }],
    CN_falcon: [{ sheet: 'ship_e_base.tm2', body: 0x44, lid: ['ship_e_var.tm2', 0x61], lidVal: 0x161, floor: ['ship_e_base.tm2', 15], maps: { 'ship_falcon_09.cn2': [[1, 2, 0], [1, 3, 0], [1, 15, 0], [1, 16, 0], [1, 20, 0], [1, 171, 0], [1, 172, 0], [1, 173, 0]] } },
      { sheet: 'ship_e_var.tm2', body: 0x62, lid: ['ship_e_var.tm2', 0x27], lidVal: 0x127, floor: ['ship_e_var.tm2', 0x4f], maps: { 'ship_falcon_09.cn2': [[1, 1, 0], [1, 14, 0]] } }] };
  /* the barrel's outline: where the body differs from the plain floor (closed, holes filled, biggest piece) */
  function barrelMask(S, body, floor) {
    var m = new Uint8Array(1024), i;
    for (i = 0; i < 1024; i++) { var p = S.rgb(body[i]), q = S.rgb(floor[i]); m[i] = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 45 ? 1 : 0; }
    m = ero(ero(dil(dil(m))));
    var border = []; for (var k = 0; k < 32; k++) [k, 992 + k, k * 32, k * 32 + 31].forEach(function (j) { if (!m[j]) border.push(j); });
    var outside = new Uint8Array(1024); flood(m, border.filter(function (j, n, A) { return A.indexOf(j) === n; }), 0).forEach(function (j) { outside[j] = 1; });
    for (i = 0; i < 1024; i++) if (!outside[i]) m[i] = 1;
    var best = null, lab = new Uint8Array(1024);
    for (i = 0; i < 1024; i++) if (m[i] && !lab[i]) { var part = flood(m, [i], 1); part.forEach(function (j) { lab[j] = 1; }); if (!best || part.length > best.length) best = part; }
    var one = new Uint8Array(1024); (best || []).forEach(function (j) { one[j] = 1; }); return one;
  }
  function barrels(cont, d, d0, ents) { return (BARRELS[cont] || []).reduce(function (n, B) { return n + barrel(B, d, d0, ents); }, 0); }
  function barrel(B, d, d0, ents) {
    function ent(name) { return ents.filter(function (x) { return x.name.toLowerCase() === name; })[0]; }
    var e = ent(B.sheet); if (!e) return 0;
    var S = new Sheet(d, e.off), S0 = new Sheet(d0, e.off); if (!S.ok) return 0;
    function inMine(nm, t) { var X = new Sheet(d0, ent(nm).off), tl = X.tile(t); if (nm === B.sheet) return tl; var mp = palMap(X, S0), o = new Uint8Array(1024); for (var i = 0; i < 1024; i++) o[i] = mp[tl[i]]; return o; }
    var body = S0.tile(B.body), floor = inMine(B.floor[0], B.floor[1]), LS = new Sheet(d0, ent(B.lid[0]).off), op = alpha(LS, LS.tile(B.lid[1])), top = 32;
    for (var i = 0; i < 1024; i++) if (op[i]) { top = i >> 5; break; }
    var rim = { px: inMine(B.lid[0], B.lid[1]), op: op, top: top }, keep = MASKS[2];
    MASKS[2] = barrelMask(S0, body, floor);
    S.put(B.body, shrink(body, floor, 0, 0, 2, rim, null, null, S0, 0.75));   /* a barrel is taller than a pot: 3/4 keeps it chunky and still fits */
    MASKS[2] = keep;
    Object.keys(B.maps).forEach(function (mn) {
      var me = ent(mn); if (!me) return; var w = u16(d, me.off), h = u16(d, me.off + 2);
      B.maps[mn].forEach(function (x) { var p = me.off + 4 + (x[0] * w * h + x[1]) * 2, cur = u16(d, p) & 0x3FF;
        if (cur === B.lidVal) { d[p] = 0; d[p + 1] = 0; } });   /* only while the lid is still there (the player may have painted over it) */
    });
    return 1;
  }
  




  var CUTK = new WeakMap(), FLAT = new WeakMap();
  function cutMask(b, f) { var K = CUTK.get(b); if (!K) CUTK.set(b, K = new WeakMap()); var m = K.get(f); if (!m) K.set(f, m = H.cut(dots(b), dots(f))); return m.slice(); }
  function dots(a) { var o = FLAT.get(a), i; if (!o) { o = new Uint8Array(3072); for (i = 0; i < 1024; i++) { o[i * 3] = a[i][0]; o[i * 3 + 1] = a[i][1]; o[i * 3 + 2] = a[i][2]; } FLAT.set(a, o); } return o; }
  function cutMask0(b, f) {
    var m = new Uint8Array(1024), i;
    


    var hist = {}, common = [];
    for (i = 0; i < 1024; i++) { var hk = f[i][0] + ',' + f[i][1] + ',' + f[i][2]; hist[hk] = (hist[hk] || 0) + 1; }
    Object.keys(hist).forEach(function (k) { if (hist[k] >= 6) common.push(k.split(',').map(Number)); });
    function bgColour(p) { for (var q = 0; q < common.length; q++) { var c = common[q]; if (Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) <= 0) return true; } return false; }
    /* when the floor is the very tile the piece was drawn on (300+ pixels the same), the same-spot test is exact and leaves keep
       their greens; the colour test is only for a floor that is merely similar */
    var same = 0; for (i = 0; i < 1024; i++) if (Math.abs(b[i][0] - f[i][0]) + Math.abs(b[i][1] - f[i][1]) + Math.abs(b[i][2] - f[i][2]) <= 6) same++;
    var exact = same >= 300;
    for (i = 0; i < 1024; i++) m[i] = Math.abs(b[i][0] - f[i][0]) + Math.abs(b[i][1] - f[i][1]) + Math.abs(b[i][2] - f[i][2]) > (exact ? 12 : 40) && (exact || !bgColour(b[i])) ? 1 : 0;
    m = ero(dil(m));
    var border = []; for (var k = 0; k < 32; k++) [k, 992 + k, k * 32, k * 32 + 31].forEach(function (j) { if (!m[j]) border.push(j); });
    var outside = new Uint8Array(1024); flood(m, border.filter(function (j, n, A) { return A.indexOf(j) === n; }), 0).forEach(function (j) { outside[j] = 1; });
    for (i = 0; i < 1024; i++) if (!outside[i]) m[i] = 1;
    var lab = new Uint8Array(1024), one = new Uint8Array(1024);
    for (i = 0; i < 1024; i++) if (m[i] && !lab[i]) { var part = flood(m, [i], 1); part.forEach(function (j) { lab[j] = 1; }); if (part.length >= 16) part.forEach(function (j) { one[j] = 1; }); }
    return one;
  }
  /* write cut-outs into a container's sheets: list of {bs, bt, fs, ft, ss, st} (sheet names + tile numbers: body, floor, slot) */
  




  /* v0.16.0: the game keeps pure green or pink behind the see-through pixels of a ground tile, and shows black there. A whole tile
     (solid) used to bring that green along: seen in PPSSPP where a counter hung over the black outside a room. Black ones stay black. */
  function keyed(c) { return !c[3] && c[1] === 255 - c[0] && c[2] === c[0] && (c[0] === 0 || c[0] === 255); }
  function compose(px, parts) {
    var out = []; for (var i = 0; i < 1024; i++) out.push([0, 0, 0, 0]);
    parts.forEach(function (p) {
       
      if (p.glow) { for (var gy = 0; gy < 32; gy++) for (var gx = 0; gx < 32; gx++) { var gk = gy * 32 + gx; if (!out[gk][3]) continue;
          var rx = (gx - 15.5) / 16, ry = (gy - 15.5) / 16, ga = p.glow * Math.pow(Math.max(0, 1 - Math.sqrt(rx * rx + ry * ry)), 1.6); if (ga <= 0) continue;
          out[gk] = [out[gk][0] + (255 - out[gk][0]) * ga, out[gk][1] + (255 - out[gk][1]) * ga * 0.95, out[gk][2] + (255 - out[gk][2]) * ga * 0.7, 255].map(Math.round); }
        return; }
      var src, m = null, mk = p.mk && typeof FF4PIECES !== 'undefined' ? FF4PIECES.unhex(p.mk) : null, grp = !!p.cs;
      if (grp) src = compose(px, p.cs);
      else if (p.bs) { src = px(p.bs, p.bt); var fl = px(p.fs, p.ft); if (!src || !fl) return; m = cutMask(src, fl); }
      else { src = px(p.ls, p.lt); if (!src) return; }
      var dx = p.dx || 0, dy = p.dy || 0;
      for (var y = 0; y < 32; y++) { var Y = y + dy; if (Y < 0 || Y > 31) continue;
        for (var x = 0; x < 32; x++) { var X = x + dx; if (X < 0 || X > 31) continue; var k = y * 32 + x;
          if (mk && !mk[k]) continue;
          if (m ? !m[k] : !((p.solid && !grp && !keyed(src[k])) || src[k][3] > 0)) continue; out[Y * 32 + X] = [src[k][0], src[k][1], src[k][2], 255]; } }
    });
    return out;
  }
  


  function flat(parts, out, MK, gdx, gdy) {
    out = out || []; gdx = gdx || 0; gdy = gdy || 0; var P = typeof FF4PIECES !== 'undefined' ? FF4PIECES : null;
    (parts || []).forEach(function (p) {
      var dx = p.dx || 0, dy = p.dy || 0, k, X, Y;
      if (p.cs) {
        var m = p.mk && P ? P.unhex(p.mk) : null, M2 = null;
        if (m || MK) { M2 = new Uint8Array(1024); for (k = 0; k < 1024; k++) { var ok = !m || m[k]; if (ok && MK) { X = (k & 31) + dx; Y = (k >> 5) + dy; ok = X >= 0 && X < 32 && Y >= 0 && Y < 32 && MK[Y * 32 + X]; } M2[k] = ok ? 1 : 0; } }
        flat(p.cs, out, M2, gdx + dx, gdy + dy); return; }
      var q = {}; Object.keys(p).forEach(function (kk) { q[kk] = p[kk]; });
      if (MK && P) { var lm = p.mk ? P.unhex(p.mk) : null, nm = new Uint8Array(1024), c = 0;
        for (k = 0; k < 1024; k++) { X = (k & 31) + dx; Y = (k >> 5) + dy; if ((!lm || lm[k]) && X >= 0 && X < 32 && Y >= 0 && Y < 32 && MK[Y * 32 + X]) { nm[k] = 1; c++; } }
        if (!c) return; q.mk = P.hex(nm); }
      else if (p.mk && !/[^0]/.test(p.mk)) return;
      q.dx = dx + gdx; q.dy = dy + gdy; if (!q.dx) delete q.dx; if (!q.dy) delete q.dy;
      if (Math.abs(q.dx || 0) >= 32 || Math.abs(q.dy || 0) >= 32) return;
      out.push(q); });
    return out;
  }
  /* ...and of flat parts, only the ones that still show: a part whose pixels all fall off the square, or all lie under later parts, goes */
  function prune(px, parts) {
    parts = flat(parts); var own = new Int16Array(1024), n = [], P = typeof FF4PIECES !== 'undefined' ? FF4PIECES : null; for (var z = 0; z < 1024; z++) own[z] = -1;
    parts.forEach(function (p, idx) { n.push(0); var src, m = null, mk = p.mk && P ? P.unhex(p.mk) : null;
      if (p.bs) { src = px(p.bs, p.bt); var fl = px(p.fs, p.ft); if (!src || !fl) return; m = cutMask(src, fl); } else { src = px(p.ls, p.lt); if (!src) return; }
      var dx = p.dx || 0, dy = p.dy || 0;
      for (var y = 0; y < 32; y++) { var Y = y + dy; if (Y < 0 || Y > 31) continue; for (var x = 0; x < 32; x++) { var X = x + dx; if (X < 0 || X > 31) continue; var k = y * 32 + x;
        if (mk && !mk[k]) continue; if (m ? !m[k] : !((p.solid && !keyed(src[k])) || src[k][3] > 0)) continue; own[Y * 32 + X] = idx; } } });
    for (z = 0; z < 1024; z++) if (own[z] >= 0) n[own[z]]++;
    return parts.filter(function (p, idx) { return n[idx] > 0; });
  }
  function cut(d, list) {
    var ents = FF4.entries(d), errs = [];
    function sh(name) { var e = ents.filter(function (x) { return x.name.toLowerCase() === name; })[0]; return e ? new Sheet(d, e.off) : null; }
    var orig = {};   /* pieces are read from the sheets as they were before any cut-out went in */
    function px(name, t) { var k = name + ':' + t; if (orig[k]) return orig[k]; var S2 = sh(name); if (!S2 || !S2.ok) return null; var tl = S2.tile(t), o = [];
      for (var i = 0; i < 1024; i++) { var c = S2.rgb(tl[i]); c.push(S2.d[S2.pal + tl[i] * 4 + 3] > 0 ? 255 : 0); o.push(c); } return (orig[k] = o); }
    function warm(p) { if (p.cs) p.cs.forEach(warm); else if (p.bs) { px(p.bs, p.bt); px(p.fs, p.ft); } else if (p.ls) px(p.ls, p.lt); }
    list.forEach(function (c) { (c.parts || [c]).forEach(warm); });
    list.forEach(function (c) {
      if (c.parts) {
        var T0 = sh(c.ss); if (!T0 || !T0.ok) { errs.push(c.ss); return; }
        var tr0 = -1; for (var j = 0; j < 256; j++) if (T0.d[T0.pal + j * 4 + 3] === 0) { tr0 = j; break; } if (tr0 < 0) { errs.push(c.ss); return; }
        var pic = compose(px, c.parts), cache0 = {}, o2 = new Uint8Array(1024);
        for (var q = 0; q < 1024; q++) o2[q] = pic[q][3] ? nearest(T0, pic[q].slice(0, 3), cache0) : tr0;
        T0.put(c.st, o2); return;
      }
      var B = sh(c.bs), F = sh(c.fs), T = sh(c.ss); if (!B || !F || !T || !T.ok) { errs.push(c.ss); return; }
      var bt = B.tile(c.bt), ft = F.tile(c.ft), brgb = [], frgb = [], i;
      for (i = 0; i < 1024; i++) { brgb.push(B.rgb(bt[i])); frgb.push(F.rgb(ft[i])); }
      var m = cutMask(brgb, frgb), tr = -1; for (i = 0; i < 256; i++) if (T.d[T.pal + i * 4 + 3] === 0) { tr = i; break; }
      if (tr < 0) { errs.push(c.ss); return; }
      var cache = {}, out = new Uint8Array(1024);
      for (i = 0; i < 1024; i++) out[i] = !m[i] ? tr : c.bs === c.ss ? bt[i] : nearest(T, brgb[i], cache);
      T.put(c.st, out);
    });
    return errs;
  }
  /* the pots and barrels of a place as single pieces: [{sheet, tile, fsheet, ftile, what}] */
  function pieces(c) {
    var out = [];
    (BARRELS[c] || []).forEach(function (B) { out.push({ sheet: B.sheet, tile: B.body, fsheet: B.floor[0], ftile: B.floor[1], what: 'Barrel' }); });
    Object.keys(POTS[c] || {}).forEach(function (sh) { if (sh[0] === '@') return; (POTS[c][sh] || []).forEach(function (p) { out.push({ sheet: sh, tile: p[0], fsheet: sh, ftile: p[1], what: 'Pot' }); }); });
    return out;
  }
  



  var EXTRA = {}, DEADT = typeof FF4_DEAD !== 'undefined' ? FF4_DEAD : (typeof require !== 'undefined' ? (function () { try { return require('./deadtiles.json'); } catch (e) { return {}; } })() : {});
  function potObjects(cont, d, ents, pieces) {
    var maps = ents.filter(function (e) { return /\.cn2$/i.test(e.name); }), used = {}, info = [], out = {};
    function ent(name) { return ents.filter(function (x) { return x.name.toLowerCase() === name; })[0]; }
    maps.forEach(function (e) {
      var f = FF4.sheetFor(ents, e.name); if (!f) return; var m; try { m = FF4.mapCells(d, e.off, e.size); } catch (x) { return; }
      info.push({ e: e, f: f, m: m });
      m.pl.forEach(function (pl) { pl.forEach(function (v) { var b = f.banks[(v & 0x3FF) >> 8]; if (b) (used[b] = used[b] || {})[v & 255] = 1; }); });
    });
    var shc = {};
    function sheetOf(name) { if (shc[name] !== undefined) return shc[name]; var e = ent(name); return (shc[name] = e ? new Sheet(d, e.off) : null); }
    function matchPx(bs, bt, fs, ft) {   /* pixels of square bt in sheet bs equal to those of ft in fs */
      var B = sheetOf(bs), F = sheetOf(fs); if (!B || !F || !B.ok || !F.ok) return -1; var b = B.tile(bt), f = F.tile(ft), n = 0;
      for (var q = 0; q < 1024; q++) { var p1 = B.rgb(b[q]), p2 = F.rgb(f[q]); if (Math.abs(p1[0] - p2[0]) + Math.abs(p1[1] - p2[1]) + Math.abs(p1[2] - p2[2]) <= 6) n++; }
      return n;
    }
    var slots = {};
    function slot(sheet) {
      var e = ent(sheet); if (!e) return -1; var S = new Sheet(d, e.off); if (!S.ok) return -1; var nT = Math.min(256, (S.w / 32) * (S.h / 32)), u = used[sheet] || {}, dm = DEADT[sheet];
      for (var pass = 0; pass < 2; pass++) for (var t = 1; t < nT; t++) {
        if (u[t] || (slots[sheet] || {})[t]) continue;
        if (pass === 0) { var tl = S.tile(t), one = true; for (var i = 1; i < 1024; i++) if (tl[i] !== tl[0]) { one = false; break; } if (!one) continue; }
        else if (!dm || !(parseInt(dm.substr((t >> 3) * 2, 2), 16) >> (t & 7) & 1)) continue;
        (slots[sheet] = slots[sheet] || {})[t] = 1; return t;
      }
      return -1;
    }
    pieces.forEach(function (pc) {
      var st = -1, isPot = {};
      pieces.forEach(function (q) { (isPot[q.sheet] = isPot[q.sheet] || {})[q.tile] = 1; });
      info.forEach(function (I) {
        var b = I.f.banks.indexOf(pc.sheet); if (b < 0) return; var v = b * 256 + pc.tile, W = I.m.w, H = I.m.h, L0 = I.m.pl[0], L1 = I.m.pl[1];
        for (var i = 0; i < W * H; i++) {
          if ((L0[i] & 0x3FF) !== v || (L1[i] & 0x3FF)) continue;
          

          var x = i % W, y = (i - x) / W, cand = {}, best = -1, bn = -1, fb = I.f.banks.indexOf(pc.fsheet);
          if (fb >= 0) cand[fb * 256 + pc.ftile] = 1;
          [[-1, 0], [1, 0], [0, 1], [0, -1]].forEach(function (dd) { var X = x + dd[0], Y = y + dd[1]; if (X < 0 || Y < 0 || X >= W || Y >= H) return; var n = Y * W + X, nv = L0[n] & 0x3FF, sn = I.f.banks[nv >> 8];
            if (!nv || (L1[n] & 0x3FF) || (sn && isPot[sn] && isPot[sn][nv & 255])) return; cand[nv] = 1; });
          Object.keys(cand).map(Number).forEach(function (cv) { var n2 = matchPx(pc.sheet, pc.tile, I.f.banks[cv >> 8], cv & 255); if (n2 > bn) { bn = n2; best = cv; } });
          if (best < 0 || bn < 150) continue;
          if (st < 0) { st = slot(pc.sheet); if (st < 0) return; cut(d, [{ bs: pc.sheet, bt: pc.tile, fs: pc.fsheet, ft: pc.ftile, ss: pc.sheet, st: st }]); }
          var mk = I.e.name; (out[mk] = out[mk] || []).push([0, i, best], [1, i, b * 256 + st]);
          var p0 = I.e.off + 4 + i * 2, p1 = I.e.off + 4 + (W * H + i) * 2, v0 = (u16(d, p0) & 0xFC00) | best, v1 = (u16(d, p1) & 0xFC00) | (b * 256 + st);
          d[p0] = v0 & 255; d[p0 + 1] = v0 >> 8; d[p1] = v1 & 255; d[p1 + 1] = v1 >> 8;
        }
      });
    });
    EXTRA[cont] = out;
  }
  /* change a container's bytes in place; returns how many pot tiles changed */
  function apply(cont, d) {
    var list = POTS[cont] || {}; if (!MASKS) return 0; var n = 0, d0 = d.slice(), ents = FF4.entries(d0);
    n += barrels(cont, d, d0, ents);
    function ent(name) { return ents.filter(function (x) { return x.name === name; })[0]; }
    var orig = {}; function sheet0(name) { var e = ent(name); return e ? (orig[name] = orig[name] || new Sheet(d0, e.off)) : null; }
    Object.keys(list).forEach(function (name) {
      if (name === '@maps') return;
      var e = ent(name); if (!e) return;
      var S = new Sheet(d, e.off), S0 = sheet0(name); if (!S.ok) return; var maps = {}, done = [];
      function inMine(nm, t) { var X = sheet0(nm), tl = X.tile(t); if (nm === name) return tl; var mp = maps[nm] || (maps[nm] = palMap(X, S0)), o = new Uint8Array(1024); for (var i = 0; i < 1024; i++) o[i] = mp[tl[i]]; return o; }
      list[name].forEach(function (p) {
        var pot = S0.tile(p[0]), rim = null, ground = null, gone = null;
        if (p[6]) { pot = inMine(p[6][0], p[6][1]); ground = S0.tile(p[0]); }
        if (p[7]) { var LS = sheet0(p[7][0]); gone = alpha(LS, LS.tile(p[7][1])); }
        if (p[5]) {
          var RS = sheet0(p[5][0]), rt = RS.tile(p[5][1]), op = alpha(RS, rt), top = 32;
          for (var i = 0; i < 1024; i++) if (op[i]) { top = i >> 5; break; }
          rim = { px: inMine(p[5][0], p[5][1]), op: op, top: top };
        }
        done.push([p[0], shrink(pot, S0.tile(p[1]), p[2], p[3], p[4], rim, ground, gone, S0)]); n++;
      });
      done.forEach(function (x) { S.put(x[0], x[1]); });
    });
    /* the old rims in the maps: clear the rim overlay above each urn, swap a ground tile that had a rim painted on it */
    var mp = list['@maps'] || {};
    Object.keys(mp).forEach(function (mn) {
      var e = ent(mn); if (!e) return; var w = u16(d, e.off), h = u16(d, e.off + 2);
      mp[mn].forEach(function (x) { var p = e.off + 4 + (x[0] * w * h + x[1]) * 2, v = x[2] ? (u16(d, p) & 0xFC00) | x[2] : 0; d[p] = v & 255; d[p + 1] = v >> 8; });
    });
    

    EXTRA[cont] = {};
    return n;
  }
  return { cutMask: cutMask, cutMaskJs: cutMask0, cut: cut, compose: compose, flat: flat, prune: prune, pieces: pieces,
    /* the pot and barrel tiles this place draws smaller: {sheet: {tile: 1}} (Decor leaves them out, they paint as single tiles) */
    shrunk: function (c) { var out = {}; Object.keys(POTS[c] || {}).forEach(function (sh) { if (sh[0] === '@') return; (POTS[c][sh] || []).forEach(function (e) { (out[sh] = out[sh] || {})[e[0]] = 1; }); });
      (BARRELS[c] || []).forEach(function (B) { (out[B.sheet] = out[B.sheet] || {})[B.body] = 1; }); return out; },
    places: function () { return Object.keys(POTS).concat(Object.keys(BARRELS).filter(function (c) { return !POTS[c]; })); }, has: function (c) { return !!POTS[c] || !!BARRELS[c]; }, outline: outline, apply: apply,
    /* the map cells the smaller pots change (old urn rims), for the preview: [[layer, cell, value or 0]] */
    mapEdits: function (c, m) { return (((POTS[c] || {})['@maps'] || {})[m] || []).concat([].concat.apply([], (BARRELS[c] || []).map(function (B) { return B.maps[m] || []; })), ((EXTRA[c] || {})[m] || [])); } };
})();
if (typeof module !== 'undefined') module.exports.FF4POTS = FF4POTS;
/* ---------- weapons, armor, items, spells and abilities (FF4 part of the program file) ----------
   Found Nov 6 2026 in the unlocked program (offsets are into the unlocked program file):
   EQ  0x27F1B4  equipment, 24 bytes each: +4 u16 attack/defense, +6 accuracy/evasion, +7 magic defense, +8 magic evasion,
                 +9..+13 signed stat bonuses (strength, agility, stamina, intellect, spirit), +20 u32 who can equip.
                 Rows 0-175 = items 0-175, rows 176-192 = items 252-268, rows 193-228 = items 278-313.
   IT  0x28145C  every item, 16 bytes: +0 u32 price, +4 type, +6 kind; the category (claws, rods, ...) is the u32 just before.
   New gear: the empty slots 70 and 96 get a full copy of an existing piece, then their own name and numbers.
   SP  0x282920  spells and attacks, 14 bytes: +0 MP, +1 power, +3 hit %, +6 element, +8/+9 status effects.
   Names and descriptions are lines of the English text: items 3483+id, spells 5063+id, abilities 6995+n (description 7062+n). */
var FF4ITEMS = (function () {
  var EQ = 0x27F1B4, IT = 0x28145C, XT = 0x2807A0, SP = 0x282920, ITEMNAME = 3483, SPELLNAME = 5063, ABNAME = 6995, ABDESC = 7062, NAB = 67;
  function eqRow(id) { if (id >= 0 && id < 176) return id; if (id >= 252 && id <= 268) return id - 76; if (id >= 278 && id <= 313) return id - 85; return -1; }
  function u8(e, o) { return e[o]; }
  function s8(e, o) { var v = e[o]; return v > 127 ? v - 256 : v; }
  function u16(e, o) { return e[o] | (e[o + 1] << 8); }
  function u32(e, o) { return (e[o] | (e[o + 1] << 8) | (e[o + 2] << 16) | (e[o + 3] << 24)) >>> 0; }
  /* category -> kind of thing, from the game's own grouping */
  var CAT = { 1: 'Claws', 2: 'Rod', 3: 'Staff', 4: 'Dark sword', 5: 'Sword', 6: 'Holy sword', 7: 'Spear', 8: 'Knife', 9: 'Katana', 10: 'Shuriken',
    11: 'Boomerang', 13: 'Axe', 14: 'Hammer', 15: 'Harp', 16: 'Bow', 17: 'Arrows', 18: 'Whip', 19: 'Shield', 20: 'Helmet', 21: 'Armor', 22: 'Gloves and rings' };
  /* the game's item icon sheet (menu_common itemicon.tm2): icons of 12 px, 14 px apart, 7 to a row. 25 = the bag (items) */
  var ICON = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, 11: 11, 13: 12, 14: 13, 15: 14, 16: 15, 17: 16, 18: 17, 19: 18, 20: 19, 21: 20, 22: 21 };
  /* who can equip: bits of +20, with the portrait (menu_common_4 face_4_NN.tm2) of each. Some characters have two or three bits that
     the game always sets together (grown-up Rydia 13+14, Yang 7+15+16): they are edited as one. */
  var WHO = [[[0], 0, 'Cecil (Dark Knight)'], [[12], 12, 'Cecil (Paladin)'], [[1], 1, 'Kain'], [[2], 2, 'Rosa'], [[3], 3, 'Rydia (young)'], [[13, 14], 13, 'Rydia (grown)'],
    [[5], 5, 'Tellah'], [[6], 6, 'Edward'], [[7, 15, 16], 7, 'Yang'], [[8], 8, 'Palom'], [[9], 9, 'Porom'], [[4], 4, 'Cid'], [[10], 10, 'Edge'], [[11], 11, 'FuSoYa']];
  var STATS = ['Strength', 'Agility', 'Stamina', 'Intellect', 'Spirit'];
  var ELEM = [[1, 'Fire'], [2, 'Ice'], [4, 'Lightning']];
  /* gear effects (found Nov 8 2026): the 10-byte entry XT + id*10 (VA 0x2806E0) for ids 0-324. +0 element (weapons: attack element,
     armor: resists it; 0x80 on armor = fully immune instead of half), +2 u16 status (weapons: causes on hit, armor: protects from),
     +6 race (weapons: extra damage against, armor: less damage from), +8 u16 flags (0x200 metal, 0x400 can be thrown, 0x800 full
     damage from the back row). Element/race meanings read from which gear has them (Wyvern Lance = dragon, Mage Masher = mage, ...). */
  var FXELEM = [[1, 'Fire'], [2, 'Ice'], [4, 'Lightning'], [8, 'Dark'], [16, 'Holy'], [32, 'Air'], [64, 'Drain']];
  var RACE = [[1, 'Dragons'], [2, 'Machines'], [4, 'Reptiles'], [8, 'Spirits'], [16, 'Giants'], [32, 'Slimes'], [64, 'Mages'], [128, 'Undead']];
  var FLAGS = [[0x800, 'Full damage from the back row', 1], [0x400, 'Can be thrown (Edge’s Throw)', 1], [0x200, 'Metal (the Dark Elf’s cave locks metal gear)', 0]];
  var ST1 = ['Poison', 'Blind', 'Silence', 'Pig', 'Mini', 'Toad', 'Stone', 'KO'], ST2 = [null, null, 'Berserk', 'Confuse', 'Sleep', 'Paralysis', 'Float', 'Curse'];

  /* what usable and key items do. GAMEHELP: items that have their own help line in the game (that line is shown, so renames show too);
     DESC: written for this tool from the game’s story and item data (Nov 8 2026). */
  var GAMEHELP = {206: 4741, 207: 4742, 208: 4743, 209: 4744, 210: 4745, 211: 4746, 212: 4747, 213: 4748, 214: 4749, 215: 4750, 216: 4751, 217: 4752, 218: 4753, 219: 4754, 220: 4755, 221: 4756, 223: 4757, 224: 4758, 225: 4759, 231: 4760, 232: 4761, 233: 4762, 234: 4763};
  var DESC = {"176": "Casts Fire.", "177": "Casts Fira.", "178": "Casts Blizzard.", "179": "Casts Blizzara.", "180": "Casts Thunder.", "181": "Casts Thundara.", "182": "Casts Comet.", "183": "Casts Osmose: drains MP from one enemy.", "184": "Casts Drain: drains HP from one enemy.", "185": "Inflicts Berserk on the target.", "186": "Casts Haste on the target.", "187": "Casts Stop on all enemies for a short time.", "188": "Casts Stop on all enemies for a moderate time.", "189": "Casts Stop on all enemies for a long time.", "190": "Inflicts Slow.", "191": "Casts Blink: the user dodges attacks.", "192": "Fire damage to all enemies (dragon tooth).", "193": "Ice damage to all enemies (dragon tooth).", "194": "Lightning damage to all enemies (dragon tooth).", "195": "Casts Reflect.", "196": "Damages an enemy by the user's HP, at the cost of the user's life.", "197": "Casts Reflect and Barrier: negates direct attacks and reflects magic.", "198": "Inflicts Silence.", "199": "Casts Quake.", "200": "Key item: given before the Zeromus fight. Using it reveals Zeromus's true form.", "201": "Casts Death on the target.", "202": "Summons a random Eidolon.", "203": "Same effect as Libra.", "204": "Wakes all allies from Sleep.", "205": "Removes Sleep, Paralyze, Confuse and Berserk from all allies.", "212": "Revives one KO'd ally.", "222": "Forces a battle with the rarest enemy group in the area.", "226": "Outdoors or at a save point: restores 1,000 HP and 100 MP to the party and removes bad status. Does not revive KO'd allies.", "227": "Outdoors or at a save point: fully restores the party's HP and MP and removes bad status. Does not revive KO'd allies.", "228": "A dwarven magazine. One of Cecil's favorites; using it does nothing.", "229": "Warps the party out of a dungeon.", "230": "Casts Sight: shows a bigger part of the world map.", "235": "Calls the Fat Chocobo where it smells of chocobo.", "236": "Lets you into the downstairs of the Troia pub.", "237": "Calls the Fat Chocobo anywhere from the item screen.", "238": "Key item: the ring the King of Baron gives Cecil to deliver to Mist.", "239": "Key item: opens the locked doors in the town of Baron.", "240": "Key item: cures Rosa's desert fever.", "241": "Key item: taken from the Dark Elf and traded to Golbez for Rosa.", "242": "Key item: drop it into the well in Agart to open the Underworld.", "243": "Key item: opens the Sealed Cave.", "244": "Key item: echoes Edward's harp and voice against the Dark Elf.", "245": "Key item: the 8th and last crystal, from the Sealed Cave.", "246": "Key item: trade it to the Tail Collector for Adamantite.", "247": "Key item: metal Kokkol uses to forge Excalibur.", "248": "Key item: Yang's wife gives it to wake Yang up.", "249": "Key item: trade it to the Tail Collector for Adamant Armor.", "250": "Key item: Lugae's key, opens the cannon room in the Tower of Babil.", "251": "Dropped or stolen from Zeromus. In the 3D version it calls an optional boss in New Game+.", "269": "Summons Lunar Odin (from the Lunar Ruins).", "270": "Summons Lunar Leviathan (from the Lunar Ruins).", "271": "Summons Lunar Asura (from the Lunar Ruins).", "272": "Summons Lunar Shiva (from the Lunar Ruins).", "273": "Summons Lunar Ifrit (from the Lunar Ruins).", "274": "Summons Lunar Ramuh (from the Lunar Ruins).", "275": "Summons Lunar Titan (from the Lunar Ruins).", "276": "Summons Lunar Bahamut (from the Lunar Ruins).", "277": "Summons Lunar Dragon (from the Lunar Ruins).", "314": "Lunar Ruins item: pure, clear water.", "315": "Black, muddy water. A dummied 'bad' version of Purified Water, not in the final game.", "316": "Lunar Ruins item: a bear's favorite food.", "317": "Lunar Ruins item: firewood.", "318": "Lunar Ruins item: a lit torch.", "319": "Lunar Ruins item: a cute doll.", "320": "Something an old man would have. A dummied 'bad' version of the Doll, not in the final game.", "321": "Not used in the Final Fantasy IV story, as far as is known.", "322": "Fully restores HP and MP of all allies.", "323": "Key item: part of Kain's trial in the Lunar Ruins. A spear smeared with blood."};
  /* The game keeps two empty gear slots (named "None", no type, nobody can use them): 70 among the weapons and 96 just before the
     shields. A new piece of gear is made by copying everything about an existing one into a slot (so it acts like that one: same
     swing, sound and special effects), then giving it its own name and numbers. */
  var FREE = [70, 96];
  












  var EXTRA = []; for (var xi = 325; xi <= 494; xi++) EXTRA.push(xi);
  var NOEXTRA = { 16: 1, 17: 1 };
  var FF4ONLY = [[0x1AE208,40754,0x3082FFFF],[0x1AE20C,42848,0x2C420145],[0x1AE210,42315,0x03E00008],[0x1AE214,4859,0x38420001],[0x1ADB40,4153,0x0C06B852],[0x1ADC34,4153,0x0C06B852],[0x1ADC94,4153,0x0C06B852],[0x1709C4,9609,0xA480EB0C],[0x1709C8,251,0x00502021],[0x1709CC,42848,0x9090EAA8],[0x1709D4,11999,0xA090EB09],[0x170B44,51997,0x00048602],[0x4BF10,28561,0x2A6401EF],[0x780F8,14705,0x2A4401EF],[0x7919C,14705,0x2A4401EF],[0x791B8,14705,0x2A4401EF],[0x1DD5F0,56273,0x2AA401EF],[0x1DD5FC,4593,0x2AC401EF],[0x1AEC60,7147,0x2AC60061],[0x1AEC64,24064,0x14C0000F],[0x1AEC68,59265,0x2AC600FC],[0x1AEC6C,12245,0x54C00019],[0x1AEC70,10062,0x9206005C],[0x1AEC74,5548,0x2AC60106],[0x1AEC78,9506,0x14C0000A],[0x1AEC7C,46681,0x2AC60120],[0x1AEC80,10062,0x54C00014],[0x1AEC84,62310,0x9206005C],[0x1AEC88,52823,0x2AC6012E],[0x1AEC8C,3596,0x14C00005],[0x1AEC90,46681,0x2AC60139],[0x1AEC94,24196,0x54C0000F],[0x1AEC98,46681,0x9206005C],[0x1AEC9C,1615,0x1000001A],[0x1AECA0,43029,0x2AC60145],[0x1AED00,43029,0x1000FFF4],[0x1AED04,54948,0x9206005C],[0x1AED08,11837,0x14C0FFE6],[0x1AED0C,15972,0x90870001],[0x1AED10,51555,0x24E7FFFF],[0x1AED14,17997,0x2CE70012],[0x1AED18,25693,0x14E0FFE2],[0x1AED1C,834,0x00000000],[0x1AED20,1168,0x1000FFEC],[0x1AED24,63678,0x9206005C],[0x1AED28,25323,0x00000000],[0x45C4,2497,0x34050004],[0x4604,17832,0x10810020],[0x460C,64245,0x10810032],[0x4614,45122,0x1081003E]];   /* place, a check number of what must be there, what goes there */
  function isExtra(id) { return id >= 325 && id <= 494; }
  function slots(ff4only) { return ff4only ? FREE.concat(EXTRA) : FREE.slice(); }
  function isSpare(id) { return FREE.indexOf(id) >= 0 || isExtra(id); }
  /* program bytes for the Final Fantasy IV only option; err if the program is not the original */
  /* title menu rows (record start = VA, file = VA + 0xC0), per language: interlude, after years, gallery, bgm change, install */
  var TITLE_ROWS = [[0x2B247C, 0x2B24B8, 0x2B24F4, 0x2B2530, 0x2B256C], [0x2B26D4, 0x2B2710, 0x2B274C, 0x2B2788, 0x2B27C4], [0x2B292C, 0x2B2968, 0x2B29A4, 0x2B29E0, 0x2B2A1C]];
  function titleRows(elf) {   /* new row order: gallery, bgm, install, interlude (off screen), after years (off screen) */
    var out = [], bad = 0;
    TITLE_ROWS.forEach(function (R) {
      var rec = R.map(function (va) { return elf.slice(va + 0xC0, va + 0xC0 + 60); });
      rec.forEach(function (r) { if (r[24] !== 1 || r[25] !== 0) bad++; });
      [2, 3, 4, 0, 1].forEach(function (from, k) { var b = rec[from].slice(); if (k >= 3) { b[0] = 0xF4; b[1] = 0x01; } out.push({ off: R[k] + 0xC0, bytes: b }); });   /* rows 4-5: x = 500, off the 480-wide screen */
    });
    return { edits: out, bad: bad };
  }
  function ff4OnlyEdits(elf) {
    var out = [], bad = 0;
    FF4ONLY.forEach(function (p) { var o = p[0], w = (elf[o] | (elf[o + 1] << 8) | (elf[o + 2] << 16) | (elf[o + 3] << 24)) >>> 0; if (Math.imul(w, 2654435761) >>> 16 !== p[1] && w !== p[2]) bad++;
      out.push({ off: o, bytes: new Uint8Array([p[2] & 255, (p[2] >>> 8) & 255, (p[2] >>> 16) & 255, p[2] >>> 24]) }); });
    var tr = titleRows(elf); bad += tr.bad; out = out.concat(tr.edits);
    return { edits: out, err: bad ? bad + ' of the ' + FF4ONLY.length + ' program spots for "Final Fantasy IV only" are not as expected (is this the USA game?)' : '' };
  }
  function Data(elf) { this.e = elf; this.make = {}; }
  Data.prototype.src = function (id) { var f = this.make[id]; return f ? +f : id; };
  Data.prototype.cat = function (id) { return u32(this.e, IT + this.src(id) * 16 - 4); };
  Data.prototype.item = function (id) { id = this.src(id); var o = IT + id * 16; return { price: u32(this.e, o), type: u16(this.e, o + 4), kind: u16(this.e, o + 6), cat: this.cat(id) }; };
  Data.prototype.equip = function (id) {
    if (this.make[id]) id = this.src(id);
    var r = eqRow(id); if (r < 0) return null; var o = EQ + r * 24, e = this.e, st = [];
    for (var k = 0; k < 5; k++) st.push(s8(e, o + 9 + k));
    return { power: u16(e, o + 4), acc: u8(e, o + 6), mdef: u8(e, o + 7), meva: u8(e, o + 8), stats: st, who: u32(e, o + 20) };
  };
  Data.prototype.fx = function (id) {
    id = this.src(id); if (id < 0 || id > 324) return null; var o = XT + id * 10, e = this.e;
    return { elem: e[o], st: u16(e, o + 2), race: e[o + 6], flags: u16(e, o + 8) };
  };
  Data.prototype.spell = function (s) { var o = SP + s * 14, e = this.e; return { mp: e[o], power: e[o + 1], hit: e[o + 3], elem: e[o + 6], st1: e[o + 8], st2: e[o + 9] }; };
  /* the bytes to write for a set of changes: { item: {id: {price, power, acc, mdef, meva, stats:[5], who}}, spell: {s: {mp, power, hit, elem, st1, st2}} } */
  function edits(ch) {
    var out = [];
    function put(off, bytes) { out.push({ off: off, bytes: new Uint8Array(bytes) }); }
    /* new gear first: copy the whole item entry and gear row of the one it starts from (from the game as it was) */
    Object.keys(ch.make || {}).forEach(function (k) {
      var id = +k, f = +ch.make[k]; if (FREE.indexOf(id) < 0 || eqRow(f) < 0) return;   /* ids 325+ live in item.dat (tadatChange) */
      out.push({ off: IT + id * 16 - 4, from: IT + f * 16 - 4, len: 16 });
      out.push({ off: EQ + eqRow(id) * 24, from: EQ + eqRow(f) * 24, len: 24 });
      out.push({ off: XT + id * 10, from: XT + f * 10, len: 10 });   /* element, status, race and flags come with the copy */
    });
    Object.keys(ch.item || {}).forEach(function (k) {
      var id = +k, c = ch.item[k], o;
      if (isExtra(id)) return;
      o = XT + id * 10;
      if (c.elem !== undefined) put(o, [c.elem & 255]);
      if (c.st !== undefined) put(o + 2, [c.st & 255, (c.st >> 8) & 255]);
      if (c.race !== undefined) put(o + 6, [c.race & 255]);
      if (c.flags !== undefined) put(o + 8, [c.flags & 255, (c.flags >> 8) & 255]);
      if (c.price !== undefined) { o = IT + id * 16; put(o, [c.price & 255, (c.price >> 8) & 255, (c.price >> 16) & 255, (c.price >>> 24) & 255]); }
      var r = eqRow(id); if (r < 0) return; o = EQ + r * 24;
      if (c.power !== undefined) put(o + 4, [c.power & 255, c.power >> 8]);
      if (c.acc !== undefined) put(o + 6, [c.acc]);
      if (c.mdef !== undefined) put(o + 7, [c.mdef]);
      if (c.meva !== undefined) put(o + 8, [c.meva]);
      if (c.stats) put(o + 9, c.stats.map(function (v) { return v & 255; }));
      if (c.who !== undefined) put(o + 20, [c.who & 255, (c.who >> 8) & 255, (c.who >> 16) & 255, (c.who >>> 24) & 255]);
    });
    Object.keys(ch.spell || {}).forEach(function (k) {
      var o = SP + +k * 14, c = ch.spell[k];
      if (c.mp !== undefined) put(o, [c.mp]);
      if (c.power !== undefined) put(o + 1, [c.power]);
      if (c.hit !== undefined) put(o + 3, [c.hit]);
      if (c.elem !== undefined) put(o + 6, [c.elem]);
      if (c.st1 !== undefined) put(o + 8, [c.st1]);
      if (c.st2 !== undefined) put(o + 9, [c.st2]);
    });
    return out;
  }
  /* The battle look of every item lives in a second table: item.dat inside data/tadat/tadat.lzs (found Nov 7 2026; read by the program
     at VA 0xAB19C into 72-byte records, used by the battle weapon drawing at VA 0x48144). 2-byte count, then 36 bytes per item id:
     +0 category, +15 attack/defense, +16 accuracy/evasion, +17 magic defense, +18 magic evasion, +19..+23 stat bonuses (same order as
     the gear row; the numbers are The After Years' balance, FF4 takes its numbers from the program), +27 weapon picture (low 4 bits
     = btl_weapon sheet - 1, high 4 = picture on it), +28..+35 swing, hit effect and sound (+30 = 0xFF: no weapon, bare hands).
     New gear gets the whole entry of the piece it starts from (so Moonblade swings Excalibur instead of punching), then the same
     numbers as its gear row. Returns a change for 'data/tadat/tadat.lzs' (a function of the unpacked file) or null. */
  var TADAT = 'data/tadat/tadat.lzs';
  function itemDat(d) {
    var n = u32(d, 0) & 0xffff;
    for (var k = 0; k < n; k++) {
      var e = 64 * k, nm = '';
      for (var j = e + 16; j < e + 64 && d[j]; j++) nm += String.fromCharCode(d[j]);
      if (nm === 'item.dat') return { off: u32(d, e + 4), size: u32(d, e + 8), count: u16(d, u32(d, e + 4)) };
    }
    return null;
  }
  /* tadatChange(ch, elf): elf = the unlocked program, needed for gear in slots 325+ (their FF4 numbers come from the piece they copy) */
  function tadatChange(ch, elf) {
    var mk = Object.keys(ch.make || {}).filter(function (k) { return (FREE.indexOf(+k) >= 0 || (isExtra(+k) && elf)) && eqRow(+ch.make[k]) >= 0; });
    if (!mk.length) return null;
    function r32(o) { return (elf[o] | (elf[o + 1] << 8) | (elf[o + 2] << 16) | (elf[o + 3] << 24)) >>> 0; }
    return function (od) {
      var d = od.slice(), t = itemDat(d); if (!t) throw new Error('item.dat not found in ' + TADAT);
      function rec(id) { return id < t.count ? t.off + 2 + 36 * id : -1; }
      mk.forEach(function (k) {
        var id = +k, f = +ch.make[k], a = rec(id), b = rec(f); if (a < 0 || b < 0) return;
        d.set(od.subarray(b, b + 36), a);   /* battle look, swing and sound come with the copy */
        if (isExtra(id)) {
          /* item.dat is the only data for ids 325+: write the FF4 numbers of the piece it copies, in the layout the game's
             conversion (VA 0x170674 / 0x170854 / 0x170968) turns back into FF4's gear row, item entry and element entry */
          var q = IT + f * 16, x = XT + f * 10, p = EQ + 4 + eqRow(f) * 24, fl = (elf[q + 4] | (elf[x + 8] | (elf[x + 9] << 8))) & 0xffff;
          d[a] = elf[q - 4];
          [0, 1, 2, 3].forEach(function (j) { d[a + 1 + j] = elf[q + j]; });
          d[a + 5] = fl & 255; d[a + 6] = fl >> 8; d[a + 7] = elf[q + 6];
          var sp = (elf[q + 8] | (elf[q + 9] << 8)) & 0x1ff; d[a + 8] = sp & 255; d[a + 9] = sp >> 8; d[a + 10] = elf[q + 10];
          d[a + 11] = elf[x]; d[a + 12] = elf[x + 2]; d[a + 13] = elf[x + 3]; d[a + 14] = elf[x + 6];
          d[a + 15] = elf[p]; d[a + 16] = elf[p + 2]; d[a + 17] = elf[p + 3]; d[a + 18] = elf[p + 4];
          for (var j = 0; j < 5; j++) d[a + 19 + j] = elf[p + 5 + j];
          d[a + 26] = 0;
          var w = r32(p + 16); d[a + 31] = w & 255; d[a + 32] = (w >>> 8) & 255; d[a + 33] = (w >>> 16) & 255; d[a + 34] = w >>> 24; d[a + 35] = 0;
        }
        var c = (ch.item || {})[k] || {};
        if (isExtra(id) && c.price !== undefined) { d[a + 1] = c.price & 255; d[a + 2] = (c.price >>> 8) & 255; d[a + 3] = (c.price >>> 16) & 255; d[a + 4] = c.price >>> 24; }
        if (c.power !== undefined) d[a + 15] = Math.min(255, c.power);
        if (c.acc !== undefined) d[a + 16] = c.acc;
        if (c.mdef !== undefined) d[a + 17] = c.mdef;
        if (c.meva !== undefined) d[a + 18] = c.meva;
        if (c.stats) c.stats.forEach(function (v, j) { d[a + 19 + j] = v & 255; });
        if (isExtra(id)) {   /* effects: item.dat +11 element, +12 status, +14 race; flags high byte at +6 (low byte is the item type) */
          if (c.elem !== undefined) d[a + 11] = c.elem & 255;
          if (c.st !== undefined) { d[a + 12] = c.st & 255; d[a + 13] = (c.st >> 8) & 255; }
          if (c.race !== undefined) d[a + 14] = c.race & 255;
          if (c.flags !== undefined) d[a + 6] = (c.flags >> 8) & 255;
        }
        if (isExtra(id) && c.who !== undefined) { d[a + 31] = c.who & 255; d[a + 32] = (c.who >>> 8) & 255; d[a + 33] = (c.who >>> 16) & 255; d[a + 34] = c.who >>> 24; }
      });
      return d;
    };
  }
  






  var FF2HEAL = { heal: 219, cut: [213, 214, 215, 216, 217, 218, 220], from: 221, price: 100, help: 4741 - 206, helps: [4741 - 206, 1781 - 213, 7438 - 213] };   /* three copies of the help text: item menu, battle, another menu */
  function ff2HealProg(elf) {
    var out = [], ef = IT + FF2HEAL.from * 16;
    [FF2HEAL.heal].concat(FF2HEAL.cut).forEach(function (id) {
      var o = IT + id * 16, b = new Uint8Array(16); b.set(elf.subarray(ef, ef + 16));
      b[0] = FF2HEAL.price & 255; b[1] = (FF2HEAL.price >> 8) & 255; b[2] = 0; b[3] = 0;
      out.push({ off: o, bytes: b });
    });
    return out;
  }
  /* d = unpacked message_en (a copy is returned) */
  function ff2HealText(d) {
    d = d.slice(); var n = u32(d, 0) / 4;
    function off(i) { return u32(d, 4 * i); }
    function setOff(i, v) { d[4 * i] = v & 255; d[4 * i + 1] = (v >> 8) & 255; d[4 * i + 2] = (v >> 16) & 255; d[4 * i + 3] = v >>> 24; }
    var nl = ITEMNAME + FF2HEAL.heal, at = off(nl), name = Array.from(FF4.textEncode('Heal').bytes); if (name[name.length - 1] !== 0) name.push(0);
    var len = 0; while (d[at + len]) len++;
    if (len + 1 < name.length || nl >= n) throw new Error('message file is not the original');
    d.set(name, at);
    FF2HEAL.cut.forEach(function (id) { setOff(ITEMNAME + id, at); });
    FF2HEAL.helps.forEach(function (base) {
      var hl = off(base + FF2HEAL.from);
      [FF2HEAL.heal].concat(FF2HEAL.cut).forEach(function (id) { setOff(base + id, hl); });
    });
    return d;
  }
  /* shop lists -> the same lists with the cut items as Heal (each shop sells Heal once, where its first cure item was) */
  function ff2HealShop(items) {
    var out = [], had = false;
    items.forEach(function (it) {
      var h = it === FF2HEAL.heal || FF2HEAL.cut.indexOf(it) >= 0;
      if (!h) out.push(it); else if (!had) { out.push(FF2HEAL.heal); had = true; }
    });
    return out;
  }
  function ff2HealItem(it) { return FF2HEAL.cut.indexOf(it) >= 0 ? FF2HEAL.heal : it; }
  /* which items are which (the FF4 ones: 1-259 plus the bonus gear 260-268 and 278-313) */
  function ids() { var a = []; for (var i = 1; i <= 313; i++) if (i <= 268 || i >= 278) a.push(i); return a.concat(EXTRA); }   /* 325+: only listed once made */
  return { Data: Data, FREE: FREE, EXTRA: EXTRA, NOEXTRA: NOEXTRA, isExtra: isExtra, isSpare: isSpare, slots: slots, ff4OnlyEdits: ff4OnlyEdits, FF2HEAL: FF2HEAL, ff2HealProg: ff2HealProg, ff2HealText: ff2HealText, ff2HealShop: ff2HealShop, ff2HealItem: ff2HealItem, eqRow: eqRow, edits: edits, TADAT: TADAT, itemDat: itemDat, tadatChange: tadatChange, ids: ids, CAT: CAT, ICON: ICON, WHO: WHO, STATS: STATS, ELEM: ELEM, FXELEM: FXELEM, RACE: RACE, FLAGS: FLAGS, ST1: ST1, ST2: ST2,
    GAMEHELP: GAMEHELP, DESC: DESC, ITEMNAME: ITEMNAME, SPELLNAME: SPELLNAME, ABNAME: ABNAME, ABDESC: ABDESC, NAB: NAB };
})();
if (typeof module !== 'undefined') module.exports = FF4ITEMS;
/* ---------- heroes: starting stats, battle commands, level-up growth, spells learned (FF4 part of the program file) ----------
   Found Nov 8 2026 in the unlocked program (offsets below are ELF file offsets = VA + 0xC0):
   START 0x27ED70  32 bytes per hero: +0 level, +1 (unknown), +2 u16 HP, +4 u16 MP, +6..+10 Str/Agi/Vit/Int/Spi, +12 u32 EXP,
                   +16 u16 right hand, +18 u16 how many, +20 u16 left hand, +22 u16 how many, +24 head, +26 body, +28 arms.
                   A new game copies entries 0-11 into the party records 0-11 and entry 14 (Golbez) into record 14 (VA 0x1AC574);
                   the Interlude / After Years branch starts at entry 15.
   CMD   0x254714  5 u16 per job (ability numbers, FFFF = none), jobs 0-18. Copied into each hero's record when the game starts.
   GROW  per job: pointer at VA 0x283A60 + job*4 and first level at VA 0x283AA8 + job (18 jobs, read by the level-up code at
                   VA 0x1B0CC4). Each table has one 16-byte row per level from the hero's first level to 99: +0/+1 HP gained
                   (lowest/highest), +2/+3 MP gained, +4 u32 EXP for the next level, +8..+12 Str/Agi/Vit/Int/Spi at that level.
                   Up to level 70 the stats are the real values; from 71 the game adds a random row's bytes as a small bonus.
                   Job 14 (Golbez) has no table: it points at Rydia's. GOLBEZ below builds him one (levels 50-99) at VA 0x2886E0, over the
                   tables of jobs 15-17 (Interlude copies, 0x2886E0-0x289400, no relocations inside), so it needs "Final Fantasy IV only".
                   (Nov 8 2026: VA 0x101CCC is NOT dead code: a pointer in the data segment (seg 1 +0x78) calls it at startup; TEST37 crashed.)
   LEARN 0x283FC0  pointer per job and spell set (16 bytes per job: White, Black, Summon, Ninjutsu) to lists of
                   (level, spell, spell, ..., 0) ending in FF. FF4 uses jobs 0-13 (14 on is The After Years' table). */
var FF4HEROES = (function () {
  var START = 0x27ED70, NSTART = 34, CMD = 0x254714, NJOB = 19, LEARN = 0x283FC0, NLEARNJOB = 14, F = 0xC0;
  var LABEL = ['Dark Knight Cecil', 'Kain', 'Rosa', 'Rydia (child)', 'Cid', 'Tellah', 'Edward', 'Yang', 'Palom', 'Porom', 'Edge', 'FuSoYa',
    'Paladin Cecil', 'Rydia (grown)', 'Golbez', 'Paladin Cecil', 'Kain', 'Rosa', 'Rydia (grown)', 'Cid', 'Tellah', 'Edward', 'Yang',
    'Palom', 'Porom', 'Edge', 'FuSoYa', 'Paladin Cecil', 'Rydia (child)', 'Golbez', 'Rydia (grown)', 'Yang', 'Yang', 'Unknown hero'];
  /* portrait (face_4_NN) for each start entry; -1 = none */
  var FACE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 12, 1, 2, 13, 4, 5, 6, 7, 8, 9, 10, 11, 12, 3, 14, 13, 7, 7, -1];
  var JOB = ['Dark Knight Cecil', 'Kain', 'Rosa', 'Rydia (child)', 'Cid', 'Tellah', 'Edward', 'Yang', 'Palom', 'Porom', 'Edge', 'FuSoYa',
    'Paladin Cecil', 'Rydia (grown)', 'Golbez', 'Rydia (copy)', 'Yang (later)', 'Yang (later, copy)', 'Unused job'];
  var JOBFACE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 13, 7, 7, -1];
  /* growth tables: [file offset, first level, who] (matched to the start table by level and stats) */
  var GPTR = 0x283A60, GSTART = 0x283AA8, NGJOB = 18, EQMASK = 0x280698;
  /* [file offset, first level, who] in the order the tables sit in the file (index = saved key); job → table in GJOB */
  var GROW = [[0x2841C0, 10, 'Dark Knight Cecil'], [0x284760, 10, 'Kain'], [0x284D00, 1, 'Rydia (child and grown)'], [0x285330, 20, 'Tellah'], [0x285830, 5, 'Edward'],
    [0x285E20, 10, 'Rosa'], [0x2863C0, 10, 'Yang'], [0x286960, 10, 'Palom'], [0x286F00, 10, 'Porom'], [0x2874A0, 1, 'Paladin Cecil'],
    [0x287AD0, 20, 'Cid'], [0x287FD0, 25, 'Edge'], [0x288480, 50, 'FuSoYa'], [0x2887A0, 30, 'Rydia (from level 30)'], [0x288C00, 30, 'Yang (from level 30)'],
    [0x289060, 30, 'Yang (from level 30, copy)'], [0x2887A0, 1, 'Golbez (new table)']];
  var GFACE = [0, 1, 13, 5, 6, 2, 7, 8, 9, 12, 4, 10, 11, 13, 7, 7, 14];
  /* which table each job uses in the original game (job 14 Golbez borrows Rydia's) */
  var GJOB = [0, 1, 5, 2, 10, 3, 4, 6, 7, 8, 11, 12, 9, 2, 2, 13, 14, 15];
  var GOLBEZ = { t: 16, job: 14, va: 0x2886E0, lv: 1, from: 9, rows: 99, mask: 0x1001, init: 0x2893E0, initSpells: [29], learnFrom: 0x283BC8, join: [0x72, 0, 14] };   /* join: script op 72 00 0E adds record 14 to the party */
  var SETS = ['White Magic', 'Black Magic', 'Summons', 'Ninjutsu'];
  var STATS = ['Strength', 'Agility', 'Stamina', 'Intellect', 'Spirit'];
  var MAXLV = 70;
  function u16(e, o) { return e[o] | (e[o + 1] << 8); }
  function u32(e, o) { return (e[o] | (e[o + 1] << 8) | (e[o + 2] << 16) | (e[o + 3] << 24)) >>> 0; }
  function start(e, k, gz, lv1) {
    if (lv1 && k <= 11) { var p1 = lv1Plan(e).start[k]; if (p1) { var s0 = start(e, k); s0.lv = 1; s0.hp = p1.hp; s0.mp = p1.mp; s0.st = p1.st.slice(); s0.exp = 0; return s0; } }
    var o = START + k * 32;
    if (gz && k === GOLBEZ.job) { e = golbezEntry(e); o = 0; }   /* "Golbez joins": his entry as the build writes it (level 1) */
    return { lv: e[o], hp: u16(e, o + 2), mp: u16(e, o + 4), st: [0, 1, 2, 3, 4].map(function (j) { return e[o + 6 + j]; }), exp: u32(e, o + 12),
      rh: u16(e, o + 16), rhq: u16(e, o + 18), lh: u16(e, o + 20), lhq: u16(e, o + 22), head: u16(e, o + 24), body: u16(e, o + 26), arms: u16(e, o + 28) };
  }
  function cmds(e, j) { var o = CMD + j * 10, a = []; for (var k = 0; k < 5; k++) a.push(u16(e, o + 2 * k)); return a; }
  function growth(e, t, lv1) {
    var g = GROW[t], rows = [], src = e, base = g[0], first = g[1];
    if (t === GOLBEZ.t) { src = golbezTable(e); base = (g[1] - 1) * 16; }
    else if (lv1 && lv1Plan(e).tabs[t]) { src = lv1Plan(e).tabs[t].bytes; base = 0; first = 1; }
    for (var lv = first; lv <= MAXLV; lv++) {
      var o = base + (lv - first) * 16;
      rows.push({ lv: lv, exp: u32(src, o + 4), st: [0, 1, 2, 3, 4].map(function (j) { return src[o + 8 + j]; }), hp: [src[o], src[o + 1]], mp: [src[o + 2], src[o + 3]] });
    }
    return rows;
  }
  /* job → [table pointer VA, first level] as the program has them */
  function jobTables(e) { var out = []; for (var j = 0; j < NGJOB; j++) out.push([u32(e, GPTR + F + 4 * j), e[GSTART + F + j]]); return out; }
  



  function golbezSwap(d) {
    var only = function (k) { for (var j = 0; j < 5; j++) if (j !== k && d[j]) return false; return d[k] !== 0; };
    if (only(3)) return [d[0], d[1], d[2], 0, d[3]];
    if (only(4)) return [d[0], d[1], d[2], d[4], 0];
    return d.slice();
  }
  function golbezTable(e) {
    var c = GROW[GOLBEZ.from], out = new Uint8Array(GOLBEZ.rows * 16), gs = { lv: GOLBEZ.lv, st: [0, 1, 2, 3, 4].map(function (j) { return e[GROW[GOLBEZ.from][0] + 8 + j]; }) }, top = Math.min(70, GOLBEZ.rows);
    var at = function (lv) { return c[0] + (lv - c[1]) * 16; };
    var cst = function (lv) { var o = at(lv); return [0, 1, 2, 3, 4].map(function (j) { return e[o + 8 + j]; }); };
    var delta = function (lv) { var x = cst(lv), y = cst(lv - 1); return golbezSwap(x.map(function (v, j) { return v - y[j]; })); };
    var G = {}; G[gs.lv] = gs.st.slice();
    for (var lv = gs.lv + 1; lv <= top; lv++) { var d = delta(lv); G[lv] = G[lv - 1].map(function (v, j) { return v + d[j]; }); }
    for (lv = gs.lv; lv > 1; lv--) { var d2 = delta(lv); G[lv - 1] = G[lv].map(function (v, j) { return v - d2[j]; }); }
    for (var r = 0; r < GOLBEZ.rows; r++) {
      lv = r + 1; var o = at(lv);
      out.set(e.subarray(o, o + 8), r * 16);
      var fu = GROW[12]; if (GOLBEZ.lv >= 50 && lv >= fu[1]) { var fo = fu[0] + (lv - fu[1]) * 16; out.set(e.subarray(fo + 4, fo + 8), r * 16 + 4); }
      var v5 = lv <= 70 ? G[lv].map(function (v) { return Math.max(1, Math.min(99, v)); })
        : golbezSwap([0, 1, 2, 3, 4].map(function (j) { return (e[o + 8 + j] << 24) >> 24; })).map(function (v) { return v & 255; });
      out.set(v5, r * 16 + 8);
    }
    return out;
  }
  /* the relocation entries that sit inside Golbez's table: their type byte becomes 0 (none) */
  function relocsIn(e, lo, hi) {
    var shoff = u32(e, 0x20), shn = e[0x30] | (e[0x31] << 8), out = [];
    for (var i = 0; i < shn; i++) {
      var sh = shoff + 40 * i; if (u32(e, sh + 4) !== 0x700000A0) continue;
      var o = u32(e, sh + 16), n = u32(e, sh + 20);
      for (var p = o; p < o + n; p += 8) { var off = u32(e, p), info = u32(e, p + 4); if (((info >> 8) & 255) === 0 && off >= lo && off < hi && (info & 255)) out.push(p + 4); }
    }
    return out;
  }
  /* file offset of the relocation entry (its offset field) that relocates the word at VA va, or -1 */
  function relocAt(e, va) {
    var shoff = u32(e, 0x20), shn = e[0x30] | (e[0x31] << 8);
    for (var i = 0; i < shn; i++) {
      var sh = shoff + 40 * i; if (u32(e, sh + 4) !== 0x700000A0) continue;
      var o = u32(e, sh + 16), n = u32(e, sh + 20);
      for (var p = o; p < o + n; p += 8) { var info = u32(e, p + 4); if (u32(e, p) === va && ((info >> 8) & 255) === 0 && (info & 255) === 2) return p; }
    }
    return -1;
  }
  var MAGICKIND = 0x26E407;

  /* ---- Golbez's name and class (from tools/newhero.js, tested in TEST44) ----
     Name: at new game the call that sets up record 14 (jal at VA 0x1AC600) goes to a small routine at VA 0x2892B0 (free with
     "FF4 only") that does that call, then copies message line 372 ("Golbez") into the record (+0x1C), the way the Zeromus scene does.
     It calls through addresses worked out from its own place (bal), so it needs no relocations.
     Class: the class list (message line 2689 + job) runs into the opening's dialogue after job 14, so an 18-line copy is written IN PLACE
     over unreachable After Years lines 9990-10007 (the file must not grow: 18 added lines crashed TEST41), job 14 = "Dark Lunarian",
     and both readers (VA 0x19D900 party list, VA 0x170C88 other menus) point at 9990. */
  var GZCODE = 0x2892B0, GZNAME = 372, CLASSAT = 9990, CLASSNAME = 'Dark Lunarian';
  var MR = { zero: 0, v0: 2, a0: 4, a1: 5, a2: 6, t0: 8, t1: 9, s0: 16, s1: 17, s2: 18, sp: 29, ra: 31 };
  function mI(op, rs, rt, imm) { return ((op << 26) | (rs << 21) | (rt << 16) | (imm & 0xFFFF)) >>> 0; }
  function mAddiu(rt, rs, i) { return mI(9, MR[rs], MR[rt], i); }
  function mOri(rt, rs, i) { return mI(13, MR[rs], MR[rt], i); }
  function mLui(rt, i) { return mI(15, 0, MR[rt], i); }
  function mSw(rt, o, b) { return mI(43, MR[b], MR[rt], o); }
  function mLw(rt, o, b) { return mI(35, MR[b], MR[rt], o); }
  function mAddu(rd, rs, rt) { return ((MR[rs] << 21) | (MR[rt] << 16) | (MR[rd] << 11) | 0x21) >>> 0; }
  function mJalr(rs) { return ((MR[rs] << 21) | (31 << 11) | 9) >>> 0; }
  function mJr(rs) { return ((MR[rs] << 21) | 8) >>> 0; }
  function le32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24]; }
  function golbezNameCode() {
    var d0 = (0x1AC460 - (GZCODE + 36)) >>> 0, d1 = (0xD770 - 0x1AC460) >>> 0, d2 = (0x1FBEA8 - 0x1AC460) >>> 0, dest = 14 * 0x170 + 0x1C;
    var w = [mAddiu('sp', 'sp', -32), mSw('ra', 16, 'sp'), mSw('s0', 20, 'sp'), mSw('s1', 24, 'sp'), mSw('s2', 28, 'sp'), mAddu('s0', 'a0', 'zero'), mAddu('s1', 'a2', 'zero'),
      mI(1, 0, 0x11, 1), 0, mLui('s2', d0 >>> 16), mOri('s2', 's2', d0 & 0xFFFF), mAddu('s2', 's2', 'ra'), mJalr('s2'), 0,
      mLui('t1', d1 >>> 16), mOri('t1', 't1', d1 & 0xFFFF), mAddu('t1', 't1', 's2'), mOri('a0', 'zero', GZNAME), mJalr('t1'), mAddiu('a1', 'zero', -1),
      mLui('t1', d2 >>> 16), mOri('t1', 't1', d2 & 0xFFFF), mAddu('t1', 't1', 's2'), mAddiu('a0', 's0', dest), mJalr('t1'), mAddu('a1', 'v0', 'zero'),
      mLw('ra', 16, 'sp'), mLw('s0', 20, 'sp'), mLw('s1', 24, 'sp'), mLw('s2', 28, 'sp'), mJr('ra'), mAddiu('sp', 'sp', 32)];
    var b = []; w.forEach(function (x) { b = b.concat(le32(x)); }); return new Uint8Array(b);
  }
  /* msg = decompressed message_en (changed in place and returned) */
  function golbezClassText(msg) { var n = {}; n[GOLBEZ.job] = CLASSNAME; return classText(msg, n); }
  function golbezEntry(e) {
    var pc = START + 12 * 32, dk = START, o14 = START + 14 * 32, ent = new Uint8Array(32);
    ent.set(e.subarray(o14, o14 + 32)); ent[0] = GOLBEZ.lv; ent.set(e.subarray(pc + 2, pc + 16), 2); ent.set(e.subarray(dk + 16, dk + 30), 16);
    return ent;
  }
  function golbezEdits(e, noName) {
    var lo = GOLBEZ.va, out = [{ off: lo + F, bytes: golbezTable(e).slice((GOLBEZ.lv - 1) * 16) }];   /* rows from his start level to 99 */
    out.push({ off: GPTR + F + 4 * GOLBEZ.job, bytes: new Uint8Array([lo & 255, (lo >> 8) & 255, (lo >> 16) & 255, lo >>> 24]) });
    out.push({ off: GSTART + F + GOLBEZ.job, bytes: new Uint8Array([GOLBEZ.lv]) });
    /* start entry 14: Paladin Cecil's level 1 (entry 12: HP, MP, stats, EXP 0) with Dark Knight Cecil's gear (entry 0) */
    out.push({ off: START + 14 * 32, bytes: golbezEntry(e) });
    /* Black Magic: starting spells (table VA 0x283D00 + group*16 + set*4, lists of spell ids ending FF, read at new game by VA 0x1B0F48)
       and spells learned (VA 0x283F00 + ..., read on level-up by VA 0x1B112C). Golbez's two Black Magic pointers have no relocation, so
       the relocations of job 15's and job 17's growth pointers (unused with "FF4 only") are moved onto them. He starts with Fire and learns
       Black Magic on Palom's list. */
    var rInit = relocAt(e, GPTR + 4 * 15), rLearn = relocAt(e, GPTR + 4 * 17);
    if (rInit < 0 || rLearn < 0) throw new Error('growth pointer relocations not found');
    var ia = 0x283D00 + 16 * GOLBEZ.job + 4, la = 0x283F00 + 16 * GOLBEZ.job + 4;
    out.push({ off: rInit, bytes: new Uint8Array([ia & 255, (ia >> 8) & 255, (ia >> 16) & 255, ia >>> 24]) });
    out.push({ off: rLearn, bytes: new Uint8Array([la & 255, (la >> 8) & 255, (la >> 16) & 255, la >>> 24]) });
    out.push({ off: GOLBEZ.init + F, bytes: new Uint8Array(GOLBEZ.initSpells.concat([0xFF])) });
    out.push({ off: ia + F, bytes: new Uint8Array([GOLBEZ.init & 255, (GOLBEZ.init >> 8) & 255, (GOLBEZ.init >> 16) & 255, GOLBEZ.init >>> 24]) });
    out.push({ off: la + F, bytes: new Uint8Array([GOLBEZ.learnFrom & 255, (GOLBEZ.learnFrom >> 8) & 255, (GOLBEZ.learnFrom >> 16) & 255, GOLBEZ.learnFrom >>> 24]) });
    /* equipment group 14 (record +0x46 of Golbez) -> who-can-equip mask (VA 0x280698 + group*4, was 0x4000): Dark Knight + Paladin Cecil */
    /* the equip menu and Optimize get the mask from a switch on the group (VA 0x15106C, jump table VA 0x26E018): group 14 returned 0
       (nothing). Point case 14 at case 15's code (unused with "FF4 only") and make that return Golbez's mask. */
    out.push({ off: 0x26E018 + F + 4 * 14, bytes: new Uint8Array([0x40, 0x11, 0x15, 0x00]) });
    out.push({ off: 0x151144 + F, bytes: new Uint8Array([GOLBEZ.mask & 255, (GOLBEZ.mask >> 8) & 255, 0x10, 0x34]) });   /* ori s0,zero,mask */
    /* new game gives starting spells only to records 0-11 in FF4 (VA 0x1AC6E4 ori s2,zero,12); let it run to 16 so Golbez (14) gets Fire */
    out.push({ off: 0x1AC6E4 + F, bytes: new Uint8Array([0x11, 0x00, 0x12, 0x34]) });
    /* which magic lists the field Magic menu shows: one byte per group at VA 0x26E407 (1 White, 2 Black, 4 Summon, 8 Ninjutsu; read at VA 0x160768).
       Group 14 was 3 (White + Black, like FuSoYa). Golbez is a "Dark Lunarian": Black only. */
    out.push({ off: MAGICKIND + F + GOLBEZ.job, bytes: new Uint8Array([2]) });
    if (!noName) {   /* with an After Years hero, that hero's routine copies Golbez's name too */
      out.push({ off: GZCODE + F, bytes: golbezNameCode() });
      out.push({ off: 0x1AC600 + F, bytes: new Uint8Array(le32(((3 << 26) | (GZCODE >>> 2)) >>> 0)) });   /* jal GZCODE (its R_MIPS_26 relocation stays) */
    }
    out.push({ off: EQMASK + F + 4 * GOLBEZ.job, bytes: new Uint8Array([GOLBEZ.mask & 255, (GOLBEZ.mask >> 8) & 255, (GOLBEZ.mask >> 16) & 255, GOLBEZ.mask >>> 24]) });
    return out;
  }

  /* ---- an After Years hero joins as FF4 job/record 16 (from tools/newhero.js; TEST44 with Ceodore passed) ----
     Room: VA 0x288D10-0x2893E0 (job 16/17 tables, free with "FF4 only"): the hero's level-up rows from the start level to 99, then the
     new-game routine, then the spell lists, packed one after another. White Magic pointers of group 16 already have relocations; one
     other set (Black, Summon or Ninjutsu) borrows the relocations of the equip-switch cases 15 and 17 (VA 0x26E018, unused with FF4 only).
     New game: jal at VA 0x1AC600 -> the routine: record 14 as before + Golbez's name, then record 16 from start entry 16
     (job bytes +0x46/+0x48/+0x4C = 16) + the hero's name. Pictures: bchara_4_16 and face_4_16 <- bchara_ta_NN / face_ta_NN. */
  var HJOB = 16, HLO = 0x288D10, HHI = 0x2893E0, TAYNAME = 8630, TAYJOB = 8672;
  /* whose gear each After Years hero can use (FF4 equipment group = job): Ceodore Paladin Cecil, ninjas Edge, Ursula Yang, ... */
  var TAYGEAR = { 12: 12, 1: 1, 13: 7, 14: 4, 15: 5, 16: 2, 18: 10, 19: 10, 20: 10, 21: 10, 22: 0, 23: 0, 24: 3, 25: 3, 27: 5, 28: 7, 29: 7, 32: 8, 33: 9 };
  /* battle commands FF4 has (TAY-only abilities such as Jive or Gil Toss are left out) */
  var FF4CMDS = [0, 1, 2, 3, 4, 5, 6, 9, 0xa, 0xc, 0xd, 0xe, 0xf, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x38, 0x39, 0x3a, 0x3b];
  /* spell id -> set (0 White, 1 Black, 2 Summon, 3 Ninjutsu), from the FF4 heroes' own lists */
  function spellSets(e) {
    var m = {};
    learn(e).forEach(function (L) { L.list.forEach(function (x) { x.sp.forEach(function (q) { if (m[q.id] === undefined) m[q.id] = L.set; }); }); });
    for (var j = 0; j < NLEARNJOB; j++) for (var t = 0; t < 4; t++) { var p = u32(e, 0x283D00 + F + j * 16 + t * 4); if (!p) continue; for (var o = p + F, g = 0; e[o] !== 0xFF && g < 64; o++, g++) if (m[e[o]] === undefined) m[e[o]] = t; }
    return m;
  }
  /* bytes the hero needs in the room for a start level */
  function heroSize(hero, lv) {
    var n = (100 - lv) * 16 + 52 * 4 + 1 + 2 * hero.sets.length + 2;
    hero.rows.forEach(function (x) { var k = x.learn.filter(Boolean).length; if (!k) return; n += x.lv <= lv ? k : k + 2 * hero.sets.length; });
    return n + (hero.initSpells || []).length;
  }
  /* packs = FF4TAY.Pack list (chapters); k = After Years hero number; lv = wanted start level (raised to what fits) */
  function tayHero(e, packs, k, lv, text) {
    var P = null, rec = null;
    packs.some(function (p) { var r = p.recs[k]; if (r && r.hp) { P = p; rec = r; return true; } return false; });
    if (!P) throw new Error('that hero is in no chapter’s party');
    var rows = P.rows(k), sets = rec.sets.filter(function (x) { return x < 4; });
    var cmds = [0]; rec.cmd.forEach(function (c) { if (c && c !== 0xFF && FF4CMDS.indexOf(c) >= 0 && cmds.indexOf(c) < 0) cmds.push(c); });
    if (cmds.indexOf(1) < 0) cmds.push(1); cmds = cmds.slice(0, 5); while (cmds.length < 5) cmds.push(0xFFFF);
    var hero = { k: k, nameLine: TAYNAME + k, className: text ? text(TAYJOB + rec.job) : '', rows: rows, sets: sets, cmds: cmds, mask: 1 << (TAYGEAR[k] !== undefined ? TAYGEAR[k] : 12),
      lv0: rec.lv };
    /* gear: the After Years pieces FF4 also has (numbers below 325); The After Years' own pieces are swapped for what the FF4 hero
       whose gear they use starts with */
    var tp = START + (TAYGEAR[k] !== undefined ? TAYGEAR[k] : 12) * 32, tg = [u16(e, tp + 16), u16(e, tp + 20), u16(e, tp + 24), u16(e, tp + 26), u16(e, tp + 28)];
    hero.gear = rec.eq.map(function (v, j) { return v > 0 && v < 325 ? v : tg[j]; });
    var minLv = Math.max(1, rec.lv); while (minLv < 99 && heroSize(hero, minLv) > HHI - HLO) minLv++;
    hero.minLv = minLv; hero.lv = Math.min(99, Math.max(minLv, lv || 0));
    var hp = rec.hp, mp = rec.mp; for (var L = rec.lv + 1; L <= hero.lv; L++) { var r = rows[L - 1]; hp += Math.round((r.hp[0] + r.hp[1]) / 2); mp += Math.round((r.mp[0] + r.mp[1]) / 2); }
    hero.startHp = Math.min(9999, hp); hero.startMp = Math.min(999, mp);
    return hero;
  }
  function heroEdits(e, hero) {
    var out = [], put = function (va, bytes) { out.push({ off: va + F, bytes: new Uint8Array(bytes) }); };
    function h16(v) { return [v & 255, (v >> 8) & 255]; }
    var rows = hero.rows, lv = hero.lv, r = rows[lv - 1], at = HLO;
    if (heroSize(hero, lv) > HHI - HLO) throw new Error('the hero does not fit at level ' + lv + ' (lowest: ' + hero.minLv + ')');
    if (hero.sets.filter(function (x) { return x; }).length > 1) throw new Error('only White Magic plus one other magic list can be given');
    /* start entry 16 */
    var g = hero.gear;
    out.push({ off: START + HJOB * 32, bytes: new Uint8Array([lv, 1].concat(h16(hero.startHp), h16(hero.startMp), r.st, [0], le32(r.exp),
      h16(g[0]), h16(g[0] ? 1 : 0), h16(g[1]), h16(g[1] ? 1 : 0), h16(g[2]), h16(g[3]), h16(g[4]), [0, 0])) });
    /* level-up rows lv..99 (from 71 the game wants the bonus, so the gains) */
    var gr = [];
    rows.forEach(function (x, i) { if (x.lv < lv) return; var s5 = x.lv <= 70 ? x.st : x.st.map(function (v, j) { return Math.max(0, v - rows[i - 1].st[j]); }); gr = gr.concat(x.hp, x.mp, le32(x.exp), s5, [0, 0, 0]); });
    put(at, gr); var table = at; at += gr.length;
    put(GPTR + 4 * HJOB, le32(table)); put(GSTART + HJOB, [lv]);
    /* new-game routine */
    var code = at, d0 = (0x1AC460 - (code + 36)) >>> 0, d1 = (0xD770 - 0x1AC460) >>> 0, d2 = (0x1FBEA8 - 0x1AC460) >>> 0, base = HJOB * 0x170;
    function nameCopy(line, dest) {
      return [mLui('t1', d1 >>> 16), mOri('t1', 't1', d1 & 0xFFFF), mAddu('t1', 't1', 's2'), mOri('a0', 'zero', line), mJalr('t1'), mAddiu('a1', 'zero', -1),
        mLui('t1', d2 >>> 16), mOri('t1', 't1', d2 & 0xFFFF), mAddu('t1', 't1', 's2'), mAddiu('a0', 's0', dest), mJalr('t1'), mAddu('a1', 'v0', 'zero')];
    }
    var w = [mAddiu('sp', 'sp', -32), mSw('ra', 16, 'sp'), mSw('s0', 20, 'sp'), mSw('s1', 24, 'sp'), mSw('s2', 28, 'sp'), mAddu('s0', 'a0', 'zero'), mAddu('s1', 'a2', 'zero'),
      mI(1, 0, 0x11, 1), 0, mLui('s2', d0 >>> 16), mOri('s2', 's2', d0 & 0xFFFF), mAddu('s2', 's2', 'ra'), mJalr('s2'), 0].concat(nameCopy(GZNAME, 14 * 0x170 + 0x1C), [
      mOri('t0', 'zero', HJOB), mI(40, MR.s0, MR.t0, base + 0x46), mI(40, MR.s0, MR.t0, base + 0x48), mI(40, MR.s0, MR.t0, base + 0x4C),
      mAddu('a0', 's0', 'zero'), mOri('a1', 'zero', HJOB), mJalr('s2'), mAddiu('a2', 's1', (HJOB - 14) * 32)], nameCopy(hero.nameLine, base + 0x1C), [
      mLw('ra', 16, 'sp'), mLw('s0', 20, 'sp'), mLw('s1', 24, 'sp'), mLw('s2', 28, 'sp'), mJr('ra'), mAddiu('sp', 'sp', 32)]);
    var cb = []; w.forEach(function (x) { cb = cb.concat(le32(x)); }); put(code, cb); at += cb.length;
    put(0x1AC600, le32(((3 << 26) | (code >>> 2)) >>> 0));   /* jal routine (its R_MIPS_26 relocation stays) */
    /* spells: starting lists (spells up to the start level) and learned lists, one per magic set */
    var sm = spellSets(e), sets = hero.sets.length ? hero.sets : [], init = {}, by = {};
    sets.forEach(function (t) { init[t] = []; by[t] = {}; });
    function setOf(q) { return sets.indexOf(sm[q]) >= 0 ? sm[q] : sets[0]; }
    if (sets.length) {
      (hero.initSpells || []).forEach(function (q) { var t = setOf(q); if (init[t].indexOf(q) < 0) init[t].push(q); });
      rows.forEach(function (x) { x.learn.forEach(function (q) { if (!q) return; var t = setOf(q); if (x.lv <= lv) { if (init[t].indexOf(q) < 0) init[t].push(q); } else (by[t][x.lv] = by[t][x.lv] || []).push(q); }); });
    }
    var empty = at; put(at, [0xFF]); at += 1;
    var spare = [relocAt(e, 0x26E018 + 4 * 15), relocAt(e, 0x26E018 + 4 * 17)];
    function ptr(va, target, set) {
      put(va, le32(target));
      if (set) { var rr = spare.shift(); if (rr === undefined || rr < 0) throw new Error('no relocation left for the magic list'); out.push({ off: rr, bytes: new Uint8Array(le32(va)) }); }
    }
    if (sets.indexOf(0) < 0) { ptr(0x283D00 + HJOB * 16, empty, 0); ptr(0x283F00 + HJOB * 16, empty, 0); }
    sets.forEach(function (t) {
      var il = init[t].concat([0xFF]); put(at, il); ptr(0x283D00 + HJOB * 16 + t * 4, at, t); at += il.length;
      var ll = []; Object.keys(by[t]).map(Number).sort(function (a, b) { return a - b; }).forEach(function (L) { ll = ll.concat([L], by[t][L], [0]); }); ll.push(0xFF);
      put(at, ll); ptr(0x283F00 + HJOB * 16 + t * 4, at, t); at += ll.length;
    });
    if (at > HHI) throw new Error('the hero does not fit');
    var kinds = 0; sets.forEach(function (t) { kinds |= 1 << t; }); put(MAGICKIND + HJOB, [kinds]);
    put(0x1AC6E4, [0x11, 0x00, 0x12, 0x34]);   /* starting spells for records 0-16 */
    out.push({ off: CMD + HJOB * 10, bytes: new Uint8Array([].concat.apply([], hero.cmds.map(h16))) });
    put(EQMASK + HJOB * 4, le32(hero.mask)); put(0x15114C, le32(mOri('s0', 'zero', hero.mask & 0xFFFF)));
    return out;
  }
  /* class copy with new names: names = {job: 'Class'} (14 "Dark Lunarian" when Golbez joins, 16 the hero's class) */
  function classText(msg, names) {
    var t = FF4.textLoad(msg);
    for (var j = 0; j < 18; j++) {
      var b = names[j] ? FF4.textEncode(names[j]).bytes : (j < 15 ? t.raw[2689 + j] : FF4.textEncode('None').bytes);
      var by = Array.from(b); if (by[by.length - 1] !== 0) by.push(0);
      if (by.length > t.raw[CLASSAT + j].length) throw new Error('class line ' + (CLASSAT + j) + ' too short');
      msg.set(by, t.offs[CLASSAT + j]);
    }
    return msg;
  }
  function classProg() { return [{ off: 0x19D900 + F, bytes: new Uint8Array(le32(mAddiu('s0', 's0', CLASSAT))) }, { off: 0x170C88 + F, bytes: new Uint8Array(le32(mOri('a1', 'zero', CLASSAT))) }]; }
  /* container entry swap (64-byte entry records: flags, offset, size, ...; data 32-byte aligned). alias: that entry gives up its data
     and points at `to`, so the container does not grow */
  function swapEntry(c, name, bytes, alias, to) {
    var ents = FF4.entries(c), off0 = ents[0].off, hit = 0, ai = -1, ti = -1;
    ents.forEach(function (x, k) { if (x.name === alias) ai = k; if (x.name === to) ti = k; });
    var datas = ents.map(function (x, k) { if (k === ai) return null; if (x.name === name) { hit++; return bytes; } return c.subarray(x.off, x.off + x.size); });
    if (!hit) throw new Error(name + ' not found');
    var size = off0; datas.forEach(function (d) { if (d) size = ((size + 31) & ~31) + d.length; });
    var res = new Uint8Array((size + 31) & ~31); res.set(c.subarray(0, off0)); var pos = off0, at = [];
    function w32(q, v) { res[q] = v & 255; res[q + 1] = (v >> 8) & 255; res[q + 2] = (v >> 16) & 255; res[q + 3] = v >>> 24; }
    datas.forEach(function (d, k) { if (!d) return; pos = (pos + 31) & ~31; res.set(d, pos); at[k] = [pos, d.length]; w32(64 * k + 4, pos); w32(64 * k + 8, d.length); pos += d.length; });
    if (ai >= 0 && ti >= 0) { w32(64 * ai + 4, at[ti][0]); w32(64 * ai + 8, at[ti][1]); }
    return res;
  }
  function entryBytes(c, name) { var x = FF4.entries(c).filter(function (y) { return y.name === name; })[0]; if (!x) throw new Error(name + ' not found'); return c.slice(x.off, x.off + x.size); }
  /* picture changes for the hero: { path: fn(decompressed) } ; taChar = DebugTAChar.lzs, taMenu = menu_common_ta.lzs (decompressed) */
  function heroPics(k, taChar, taMenu) {
    var nn = ('0' + k).slice(-2), spr = entryBytes(taChar, 'bchara_ta_' + nn + '.tm2'), face = entryBytes(taMenu, 'face_ta_' + nn + '.tm2');
    return {
      'data/battle/BattleFF4Char.lzs': function (od) { return swapEntry(od, 'bchara_4_16.tm2', spr, 'bchara_4_15.tm2', 'bchara_4_12.tm2'); },
      'data/menu/menu_btlchr_4.lzs': function (od) { return swapEntry(od, 'bchara_4_16.tm2', spr, 'bchara_4_15.tm2', 'bchara_4_12.tm2'); },
      'data/menu/menu_common_4.lzs': function (od) { return swapEntry(od, 'face_4_16.tm2', face); }
    };
  }
  /* spells learned: for each job and set, the list as it sits in the file, with the file offset of every byte (edited in place) */
  function learn(e) {
    var out = [];
    for (var j = 0; j < NLEARNJOB; j++) for (var s = 0; s < 4; s++) {
      var p = u32(e, LEARN + j * 16 + s * 4); if (!p) continue;
      var o = p + F, list = [], guard = 0;
      while (e[o] !== 0xFF && guard++ < 64) {
        var ent = { lvOff: o, lv: e[o], sp: [] }; o++;
        while (e[o] !== 0 && guard++ < 400) { ent.sp.push({ off: o, id: e[o] }); o++; }
        o++; list.push(ent);
      }
      out.push({ job: j, set: s, list: list });
    }
    return out;
  }
  /* ---------- "Everyone starts at level 1" (v0.9.50, Nov 11 2026) ----------
     A hero's table has rows only from the level they join at, and the level-up code (VA 0x1B0CC4, rows read through 0x1B0C1C) does
     nothing below that level. So each of the 11 heroes who join above level 1 gets a whole new 99-row table (first level 1):
     rows above the join level are the game's own; rows 1 to the join level are made here:
       EXP    Rydia's own level 1+ curve, scaled so the join level costs what the hero's table says it costs
       HP/MP  Rydia's own HP / MP curve, scaled to end at the hero's join HP / MP (MP stays fixed for heroes whose MP never grows:
              Tellah, FuSoYa; 0 stays 0)
       stats  a straight line from a level 1 value to the join value; the level 1 value steps back at the hero's own rate of the
              next 10 levels, never under 30% of the join value; a stat that does not grow stays as it is
     Room: 9 tables go over the map-name strings that only map numbers 628-1215 (Interlude / The After Years) use
     (VA 0x260C2C-0x26482B, 15,359 bytes, no relocations inside, no other pointer into it), so this needs "Final Fantasy IV only".
     The last 2 (Edge, FuSoYa) go where Tellah's to Porom's old tables were (VA 0x285270 on), which are moved by then. */
  var LV1 = { names: 0x260C2C, namesEnd: 0x26482B, old: 0x285270, oldEnd: 0x2873E0, size: 99 * 16 };
  function lv1Plan(e) {
    if (e._lv1) return e._lv1;
    var R = GROW[2], rx = function (lv) { return u32(e, R[0] + (lv - 1) * 16 + 4); };
    var rhp = [0, u16(e, START + 3 * 32 + 2)], rmp = [0, u16(e, START + 3 * 32 + 4)], lv;
    for (lv = 2; lv <= 99; lv++) { var ro = R[0] + (lv - 1) * 16; rhp[lv] = rhp[lv - 1] + (e[ro] + e[ro + 1]) / 2; rmp[lv] = rmp[lv - 1] + (e[ro + 2] + e[ro + 3]) / 2; }
    var plan = { tabs: {}, start: {}, list: [] }, n = 0;
    var gain = function (target, have) { var d = Math.max(0, target - have), lo = Math.round(d / 1.0625), hi = lo + Math.round(lo / 8); return [Math.min(255, lo), Math.min(255, hi)]; };
    for (var k = 0; k <= 11; k++) (function (k) {
      var t = GJOB[k], g = GROW[t], f = g[1]; if (f <= 1 || plan.tabs[t]) return;
      var s = start(e, k), out = new Uint8Array(LV1.size), fx = u32(e, g[0] + 4), grows = false;
      out.set(e.subarray(g[0], g[0] + (100 - f) * 16), (f - 1) * 16);
      for (var q = 1; q <= 10; q++) if (e[g[0] + q * 16 + 2] || e[g[0] + q * 16 + 3]) grows = true;
      var hp = function (l) { return s.hp * rhp[l] / rhp[f]; }, mp = function (l) { return !s.mp ? 0 : grows ? s.mp * rmp[l] / rmp[f] : s.mp; };
      var span = Math.min(10, 70 - f), sf = [0, 1, 2, 3, 4].map(function (j) { return e[g[0] + 8 + j]; });
      var st1 = sf.map(function (v, j) { var gr = (e[g[0] + span * 16 + 8 + j] - v) / span; return gr <= 0 ? v : Math.max(1, Math.ceil(v * 0.3), v - Math.round(gr * (f - 1))); });
      var H = Math.max(1, Math.round(hp(1))), M = Math.round(mp(1)), ah = H, am = M;
      for (var l = 1; l <= f; l++) {
        var r = (l - 1) * 16;
        if (l > 1) { var a = gain(hp(l), ah), b = gain(mp(l), am); out[r] = a[0]; out[r + 1] = a[1]; out[r + 2] = b[0]; out[r + 3] = b[1]; ah += (a[0] + a[1]) / 2; am += (b[0] + b[1]) / 2; }
        if (l < f) {
          var x = l === 1 ? 0 : Math.max(l - 1, Math.round(rx(l) * fx / rx(f)));
          out[r + 4] = x & 255; out[r + 5] = (x >> 8) & 255; out[r + 6] = (x >> 16) & 255; out[r + 7] = x >>> 24;
          for (var j = 0; j < 5; j++) out[r + 8 + j] = Math.round(st1[j] + (sf[j] - st1[j]) * (l - 1) / (f - 1));
        }
      }
      var va = n < 9 ? LV1.names + n * LV1.size : LV1.old + (n - 9) * LV1.size; n++;
      plan.tabs[t] = { t: t, va: va, f: f, bytes: out };
      plan.start[k] = { hp: H, mp: M, st: st1 };
      plan.list.push(t);
    })(k);
    e._lv1 = plan; return plan;
  }
  function lv1Edits(e) {
    var plan = lv1Plan(e), out = [], le = function (v) { return new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]); };
    plan.list.forEach(function (t) {
      var p = plan.tabs[t]; out.push({ off: p.va + F, bytes: p.bytes });
      for (var j = 0; j <= 12; j++) if (GJOB[j] === t) { out.push({ off: GPTR + F + 4 * j, bytes: le(p.va) }); out.push({ off: GSTART + F + j, bytes: new Uint8Array([1]) }); }
    });
    Object.keys(plan.start).forEach(function (k) {
      var s = plan.start[k], o = START + +k * 32;
      out.push({ off: o, bytes: new Uint8Array([1]) });
      out.push({ off: o + 2, bytes: new Uint8Array([s.hp & 255, s.hp >> 8, s.mp & 255, s.mp >> 8].concat(s.st)) });
      out.push({ off: o + 12, bytes: new Uint8Array(4) });
    });
    return out;
  }
  /* changes: { lv1: true, start: {k: {lv,hp,mp,st,exp,rh,rhq,lh,lhq,head,body,arms}}, cmd: {j: [5]}, grow: {t: {lv: {exp,st,hp,mp}}}, learn: {fileOffset: byte} } */
  function edits(ch, e) {
    var out = [];
    function put(off, bytes) { out.push({ off: off, bytes: new Uint8Array(bytes) }); }
    function h16(v) { return [v & 255, (v >> 8) & 255]; }
    function h32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24]; }
    ch = ch || {};
    var l1 = ch.lv1 && e ? lv1Plan(e) : null;
    if (l1) out = out.concat(lv1Edits(e));
    if (ch.golbez && e) out = out.concat(golbezEdits(e, !!ch.tayHero));
    if (ch.tayHero && e) out = out.concat(heroEdits(e, ch.tayHero));
    if ((ch.golbez || ch.tayHero) && e) out = out.concat(classProg());
    /* playable Golbez: Attack, Black Magic, Items (his job had only Attack and Items; he has no Darkness animation) unless set by hand */
    if (ch.golbez && !(ch.cmd || {})[GOLBEZ.job]) put(CMD + GOLBEZ.job * 10, [0, 0, 3, 0, 1, 0, 255, 255, 255, 255]);
    Object.keys(ch.start || {}).forEach(function (k) {
      var c = ch.start[k], o = START + +k * 32;
      if (c.lv !== undefined) put(o, [c.lv]);
      if (c.hp !== undefined) put(o + 2, h16(c.hp));
      if (c.mp !== undefined) put(o + 4, h16(c.mp));
      if (c.st) put(o + 6, c.st);
      if (c.exp !== undefined) put(o + 12, h32(c.exp));
      [['rh', 16], ['rhq', 18], ['lh', 20], ['lhq', 22], ['head', 24], ['body', 26], ['arms', 28]].forEach(function (f) { if (c[f[0]] !== undefined) put(o + f[1], h16(c[f[0]])); });
    });
    Object.keys(ch.cmd || {}).forEach(function (j) { var a = ch.cmd[j], b = []; a.forEach(function (v) { b = b.concat(h16(v)); }); put(CMD + +j * 10, b); });
    Object.keys(ch.grow || {}).forEach(function (t) {
      var g = GROW[+t]; if (!g || (+t === GOLBEZ.t && !ch.golbez)) return;
      Object.keys(ch.grow[t]).forEach(function (lv) {
        var moved = l1 && l1.tabs[+t];
        lv = +lv; if (lv < (moved ? 1 : g[1]) || lv > MAXLV) return;
        var c = ch.grow[t][lv], o = moved ? moved.va + F + (lv - 1) * 16 : g[0] + (lv - g[1]) * 16;
        if (c.hp) put(o, c.hp);
        if (c.mp) put(o + 2, c.mp);
        if (c.exp !== undefined) put(o + 4, h32(c.exp));
        if (c.st) put(o + 8, c.st);
      });
    });
    Object.keys(ch.learn || {}).forEach(function (off) { put(+off, [ch.learn[off] & 255]); });
    return out;
  }
  function count(ch) { ch = ch || {}; var n = (ch.golbez ? 1 : 0) + (ch.lv1 ? 1 : 0); ['start', 'cmd', 'learn'].forEach(function (k) { n += Object.keys(ch[k] || {}).length; }); Object.keys(ch.grow || {}).forEach(function (t) { n += Object.keys(ch.grow[t]).length; }); return n; }
  return { LABEL: LABEL, FACE: FACE, JOB: JOB, JOBFACE: JOBFACE, GROW: GROW, GFACE: GFACE, GJOB: GJOB, GOLBEZ: GOLBEZ, jobTables: jobTables, golbezTable: golbezTable, golbezEdits: golbezEdits, golbezClassText: golbezClassText, tayHero: tayHero, heroEdits: heroEdits, heroPics: heroPics, classText: classText, CLASSNAME: CLASSNAME, TAYGEAR: TAYGEAR, golbezSwap: golbezSwap, SETS: SETS, STATS: STATS, NSTART: NSTART, NJOB: NJOB, MAXLV: MAXLV,
    start: start, lv1Plan: lv1Plan, LV1: LV1, cmds: cmds, growth: growth, learn: learn, edits: edits, count: count };
})();
if (typeof module !== 'undefined') module.exports = FF4HEROES;
/* ---------- The After Years heroes (found Nov 8 2026) ----------
   Each chapter has its own pack data/tadat/sp/tadat_NN_xxx.lzs holding level.dat, start.dat and maginit.dat.
   level.dat: u16 1, u16 40 (heroes), 41 u32 offsets (the last = end of file); each hero is 99 rows of 17 bytes, levels 1-99:
              +0/+1 HP gained (lowest/highest), +2/+3 MP gained, +4 u32 total EXP for that level, +8..+12 Str/Agi/Vit/Int/Spi
              at that level (real values all the way to 99), +13 u16 and +15 u16 spells learned at that level (0 = none).
              Ten chapters share one level.dat; Yang's, Porom's and Edward's Tales each have their own tuning.
   start.dat: u8 chapter number, u8 length + chapter name (Shift-JIS), then 40 records: u8 length + name (Shift-JIS) and 33 bytes:
              +0 u16 job (class name = message line 8672 + job), +2..+5 battle commands besides Attack (ability numbers, FF = none),
              +6/+7 magic sets (0 White, 1 Black, 2 Summon, 3 Ninjutsu, FF = none), +8 (?), +9 level, +10 (?), +11 u16 HP, +13 u16 MP,
              +15 five u16 gear (right hand, left hand, head, body, arms), +25 (?), +27.. (?). Portrait face_ta_NN and battle sprite bchara_ta_NN use NN = hero number k.
              A record with HP 0 is a hero who is not in that chapter's starting party.
   Hero k's English name is message line 8630 + k. */
var FF4TAY = (function () {
  var CH = [['00_pro', 'Ceodore’s Tale'], ['01_ryd', 'Rydia’s Tale'], ['02_yan', 'Yang’s Tale'], ['03_pal', 'Palom’s Tale'], ['04_edg', 'Edge’s Tale'],
    ['05_pol', 'Porom’s Tale'], ['06_gil', 'Edward’s Tale'], ['07_cai', 'Kain’s Tale'], ['08_gol', 'The Lunarians’ Tale'], ['09_enda', 'The Crystals, part 1'],
    ['10_endb', 'The Crystals, part 2'], ['11_endc', 'The Crystals, part 3'], ['12_endd', 'The Crystals, part 4']];
  var PATHS = CH.map(function (c) { return 'data/tadat/sp/tadat_' + c[0] + '.lzs'; });
  var NAMELINE = 8630, JOBLINE = 8672, ROW = 17, NROW = 99, NHERO = 40;
   
  var NEW = [12, 1, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 30];
  var GUEST = [27, 28, 29, 32, 33];
  var SETS = ['White Magic', 'Black Magic', 'Summons', 'Ninjutsu'];
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function entry(c, name) { return FF4.entries(c).filter(function (x) { return x.name === name; })[0]; }
  /* one chapter pack (decompressed): where level.dat and start.dat sit */
  function Pack(c) {
    this.c = c; var lv = entry(c, 'level.dat'), st = entry(c, 'start.dat');
    this.lv = lv ? lv.off : -1; this.st = st ? st.off : -1; this.stSize = st ? st.size : 0;
    this.ok = lv && st && u16(c, this.lv + 2) === NHERO;
    this.recs = this.ok ? startRecs(c, this.st, this.stSize) : [];
  }
  Pack.prototype.rowOff = function (k, lv) { return this.lv + u32(this.c, this.lv + 4 + 4 * k) + (lv - 1) * ROW; };
  Pack.prototype.row = function (k, lv) {
    var c = this.c, o = this.rowOff(k, lv);
    return { lv: lv, hp: [c[o], c[o + 1]], mp: [c[o + 2], c[o + 3]], exp: u32(c, o + 4), st: [0, 1, 2, 3, 4].map(function (j) { return c[o + 8 + j]; }), learn: [u16(c, o + 13), u16(c, o + 15)] };
  };
  Pack.prototype.rows = function (k) { var out = []; for (var lv = 1; lv <= NROW; lv++) out.push(this.row(k, lv)); return out; };
  function startRecs(c, o, size) {
    var p = o + 1, end = o + size, out = []; p += 1 + c[p];   /* chapter number, chapter name */
    for (var k = 0; k < NHERO && p < end; k++) {
      var r = p + 1 + c[p], x = { k: k, off: r };
      x.job = u16(c, r); x.cmd = [c[r + 2], c[r + 3], c[r + 4], c[r + 5]]; x.sets = [c[r + 6], c[r + 7]];
      x.lv = c[r + 9]; x.hp = u16(c, r + 11); x.mp = u16(c, r + 13);
      x.eq = [0, 1, 2, 3, 4].map(function (j) { return u16(c, r + 15 + 2 * j); }); x.face = k;
      out.push(x); p = r + 33;
    }
    return out;
  }
  /* changes: { grow: {k: {lv: {hp,mp,exp,st,learn}}}, start: {chapter: {k: {lv,hp,mp,eq,cmd}}} } → { path: fn(decompressed pack) } */
  function changes(ch) {
    ch = ch || {}; var out = {};
    var grow = ch.grow || {}, start = ch.start || {}, anyGrow = Object.keys(grow).some(function (k) { return Object.keys(grow[k]).length; });
    PATHS.forEach(function (path, ci) {
      var st = start[ci] || {};
      if (!anyGrow && !Object.keys(st).length) return;
      out[path] = function (od) {
        var d = od.slice(), P = new Pack(d); if (!P.ok) throw new Error('The After Years data not found in ' + path);
        function put(o, bytes) { d.set(bytes, o); }
        function h16(v) { return [v & 255, (v >> 8) & 255]; }
        Object.keys(grow).forEach(function (k) {
          Object.keys(grow[k]).forEach(function (lv) {
            var c = grow[k][lv], o = P.rowOff(+k, +lv);
            if (c.hp) put(o, c.hp);
            if (c.mp) put(o + 2, c.mp);
            if (c.exp !== undefined) put(o + 4, [c.exp & 255, (c.exp >>> 8) & 255, (c.exp >>> 16) & 255, c.exp >>> 24]);
            if (c.st) put(o + 8, c.st);
            if (c.learn) put(o + 13, h16(c.learn[0]).concat(h16(c.learn[1])));
          });
        });
        Object.keys(st).forEach(function (k) {
          var c = st[k], r = P.recs[+k]; if (!r) return; var o = r.off;
          if (c.lv !== undefined) put(o + 9, [c.lv]);
          if (c.hp !== undefined) put(o + 11, h16(c.hp));
          if (c.mp !== undefined) put(o + 13, h16(c.mp));
          if (c.eq) c.eq.forEach(function (v, j) { put(o + 15 + 2 * j, h16(v)); });
          if (c.cmd) put(o + 2, c.cmd);
        });
        return d;
      };
    });
    return out;
  }
  function count(ch) {
    ch = ch || {}; var n = 0;
    Object.keys(ch.grow || {}).forEach(function (k) { n += Object.keys(ch.grow[k]).length; });
    Object.keys(ch.start || {}).forEach(function (c) { n += Object.keys(ch.start[c]).length; });
    return n;
  }
  return { CH: CH, PATHS: PATHS, NAMELINE: NAMELINE, JOBLINE: JOBLINE, NEW: NEW, GUEST: GUEST, SETS: SETS, NROW: NROW, Pack: Pack, startRecs: startRecs, changes: changes, count: count };
})();
if (typeof module !== 'undefined') module.exports = FF4TAY;
/* Monsters (Nov 9 2026). Read from the player's own copy:
   - data/tadat/tadat.lzs > monster.dat: u16 count (640), then per monster: u8 name length, Japanese name, 45 bytes:
     +0 level, +1 HP u32, +5 EXP u32, +9 gil u32, +13 hits, +14 attack, +15 hit %, +16 defense, +17 magic defense, +18/+19 speed,
     +20 magic power, +22 race bits, +23 resist (elements + 0x40 absorb / 0x80 immune), +24 weak, +27/+28 status immunity,
     +29 drop chance, +30 four u16 drop items (common, uncommon, rare, very rare). English names = text 4013 + id.
   - FF4's fights and its Bestiary do NOT use those numbers (found Dec 24 2026, proven in PPSSPP): they read the program's own table,
     file 0x2AB668, 28 bytes per monster 0-282: +0 level, +4 u32 HP, +8 u16 EXP, +10 u16 gil, +12 hits, +13 attack, +14 hit %,
     +16 defense, +19 magic defense, +25 magic. fight() puts them over the monster.dat ones (attack differs for nearly all, HP for 15).
   - Program VA 0x2A9D54: u32 per monster = battle script + 1 (script.bin, the event engine runs it, opcodes from the program's
     own length table at VA 0x28D578). In a script: B1 00 0008 target = where the "when hit" (counter) part starts, AD = a table of
     up to 32 jump targets picked by the turn number (AE = next turn number, C6 = end of this turn's case, A6 = end, back to turn 1),
     C0 / C1 = Attack, C2 / D0 u16 = magic.dat ability (name = text 5063 + id), BE = pick target.
   - FF4's own battles: VA 0x2B3A38 = pointer per battle to 8-byte entries (u16, u16 monster, s16 x, s16 y), count = s8 at VA 0x239968. */
var FF4MON = (function () {
  var ELEM = ['Fire', 'Ice', 'Lightning', 'Dark', 'Holy', 'Air'];
  var RACE = ['Dragon', 'Machine', 'Reptile', 'Spirit', 'Giant', 'Slime', 'Mage', 'Undead'];
  var ST1 = ['Poison', 'Blind', 'Silence', 'Pig', 'Mini', 'Toad', 'Stone', 'KO'], ST2 = ['Gradual Stone', '', 'Berserk', 'Confuse', 'Sleep', 'Paralyze', 'Float', 'Curse'];
  var AITAB = 0x2A9D54, FORM = 0x2B3A38, FORMN = 0x239968, NFORM = 751, BONUS = 512, OPLEN = 0x28D578, FIGHT = 0x2AB668, NFIGHT = 283;
  function bits(v, names) { var o = []; for (var i = 0; i < names.length; i++) if ((v >> i) & 1 && names[i]) o.push(names[i]); return o; }
  function u16(d, o) { return d[o] | (d[o + 1] << 8); }
  function u32(d, o) { return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0; }
  function parse(dat) {
    var n = u16(dat, 0), p = 2, out = [];
    for (var i = 0; i < n && p < dat.length; i++) {
      var L = dat[p], q = p + 1 + L, r = dat.subarray(q, q + 45);
      out.push({ id: i, lv: r[0], hp: u32(r, 1), exp: u32(r, 5), gil: u32(r, 9), hits: r[13], atk: r[14], hit: r[15], def: r[16], mdef: r[17],
        spd: r[19] > r[18] ? [r[18], r[19]] : [r[18]], mag: r[20], race: bits(r[22], RACE),
        absorb: r[23] & 0x40 ? bits(r[23], ELEM) : [], immune: r[23] & 0x80 && !(r[23] & 0x40) ? bits(r[23], ELEM) : [], resist: r[23] & 0xC0 ? [] : bits(r[23], ELEM),
        weak: bits(r[24], ELEM), noStatus: bits(r[27], ST1).concat(bits(r[28], ST2)),
        drop: r[29], drops: [u16(r, 30), u16(r, 32), u16(r, 34), u16(r, 36)] });
      p = q + 45;
    }
    return out;
  }
  /* the numbers FF4 really fights with, over the monster.dat ones (elf = the unlocked program) */
  function fight(e, list) {
    return list.map(function (m) { var o = FIGHT + 28 * m.id; if (m.id >= NFIGHT) return m;
      return Object.assign({}, m, { lv: e[o], hp: u32(e, o + 4), exp: u16(e, o + 8), gil: u16(e, o + 10), hits: e[o + 12], atk: e[o + 13], hit: e[o + 14], def: e[o + 16], mdef: e[o + 19], mag: e[o + 25] }); });
  }
  /* program bytes for new numbers: { id: { hp, exp, gil, atk } } */
  function fightEdits(ch) {
    var out = []; function put(off, v, n) { var b = new Uint8Array(n); for (var i = 0; i < n; i++) b[i] = (v >>> (8 * i)) & 255; out.push({ off: off, bytes: b }); }
    Object.keys(ch || {}).forEach(function (id) { var c = ch[id], o = FIGHT + 28 * +id; if (+id >= NFIGHT) return;
      if (c.hp !== undefined) put(o + 4, c.hp, 4); if (c.exp !== undefined) put(o + 8, c.exp, 2); if (c.gil !== undefined) put(o + 10, c.gil, 2); if (c.atk !== undefined) put(o + 13, c.atk, 1); });
    return out;
  }
  /* the monsters FF4's own battles use (the rest of monster.dat belongs to The After Years / Interlude) */
  function used(w) {
    var e = w.elf, seen = {}, where = {};
    for (var i = 0; i < NFORM; i++) {
      var p = u32(e, w.v(FORM + 4 * i)), c = (e[w.v(FORMN + i)] << 24) >> 24;
      if (!p || c <= 0 || c > 9) continue;
      for (var k = 0; k < c; k++) { var m = u16(e, w.v(p) + 8 * k + 2); seen[m] = (seen[m] || 0) + 1; (where[m] = where[m] || []).push(i); }
    }
    /* battles 512+ are FF4's bonus dungeons (Lunar Ruins, Cave of Trials, added in the GBA/PSP versions); a monster met only there is bonus */
    var bonus = {}; Object.keys(where).forEach(function (m) { bonus[m] = where[m].every(function (i) { return i >= BONUS; }); });
    return { count: seen, battles: where, bonus: bonus };
  }
  function ops(w, si) {
    var d = w.scr.get(si), e = w.elf, p = 0, out = [];
    while (d && p + 1 < d.length) {
      var o = u16(d, p);
      if (o === 0xffff) { out.push([p, o, null]); p += 2; continue; }
      if (o >= 0x11c) break;
      var ln = e[w.v(OPLEN + o)] + 1; out.push([p, o, d.subarray(p + 2, p + ln)]); p += ln;
    }
    return out;
  }
  /* what the monster does: { turns: [[ability, …] per turn of its rotation] or null, every: [abilities] , counter: [abilities], cond } */
  function ai(w, mid, abil) {
    var si = u32(w.elf, w.v(AITAB + 4 * mid)) - 1; if (si < 0) return null;
    var O = ops(w, si), at = {}, T = -1;
    O.forEach(function (x, k) { at[x[0]] = k; if (T < 0 && x[1] === 0xb1 && x[2][0] === 0 && u16(x[2], 1) === 0x800) T = u16(x[2], 3); });
    function act(x) {
      if (x[1] === 0xc0 || x[1] === 0xc1) return 'Attack';
      if (x[1] === 0xc2 || x[1] === 0xd0) { var n = abil(u16(x[2], 0)); return n && n.indexOf('{') < 0 ? n : null; }
      return null;
    }
    var CONDS = { 0xb6: 1, 0xc8: 1, 0xb0: 1, 0xb2: 1, 0xb3: 1, 0xb4: 1, 0xb5: 1, 0xbc: 1, 0xbd: 1, 0xcf: 1, 0xd1: 1, 0xc7: 1, 0xb8: 1, 0xb9: 1, 0xaa: 1 };
    function sect(S) {
      var cond = S.some(function (x) { return CONDS[x[1]]; }), ad = S.filter(function (x) { return x[1] === 0xad; })[0];
      if (ad) {
        var E = []; for (var i = 0; i < 32; i++) E.push(u16(ad[2], 2 * i));
        while (E.length && !E[E.length - 1]) E.pop();
        var turns = E.map(function (t) {
          var k = at[t], seq = [];
          while (k !== undefined && k < O.length && O[k][1] !== 0xc6 && O[k][1] !== 0xa6 && O[k][1] !== 0xffff) { var a = act(O[k]); if (a) seq.push(a); k++; }
          return seq;
        });
        return { turns: turns, cond: cond };
      }
      var seen = {}, list = []; S.forEach(function (x) { var a = act(x); if (a && !seen[a]) { seen[a] = 1; list.push(a); } });
      return { every: list, cond: cond };
    }
    var normal = O.filter(function (x) { return T < 0 || x[0] < T; }), counter = T < 0 ? [] : O.filter(function (x) { return x[0] >= T; });
    var r = sect(normal), c = counter.length ? sect(counter) : null;
    r.counter = c ? (c.every || [].concat.apply([], c.turns || [])).filter(function (a, i, l) { return l.indexOf(a) === i; }) : [];
    r.script = si;
    return r;
  }
  /* share of turns per ability in a rotation: [[name, percent]] */
  function shares(turns) {
    var n = turns.length, c = {}, order = [], other = 0;
    turns.forEach(function (t) { if (!t.length) other++; t.forEach(function (a, i) { if (t.indexOf(a) !== i) return; if (!c[a]) { c[a] = 0; order.push(a); } c[a]++; }); });
    var out = order.map(function (a) { return [a, Math.round(100 * c[a] / n)]; });
    if (other) out.push(['Something else (a special move or waiting)', Math.round(100 * other / n)]);
    return out;
  }
  return { parse: parse, fight: fight, fightEdits: fightEdits, used: used, ai: ai, shares: shares, ELEM: ELEM, RACE: RACE };
})();
if (typeof module !== 'undefined') module.exports = FF4MON;









var FF4AUTO = (function () {
  var WORLDS = {
    earth: { mats: 'gfdmsl', names: ['Grass', 'Forest', 'Desert', 'Mountains', 'Sea', 'Lake'],
      


      extra: [{ name: 'Light grass', as: 'f', kind: 0 }],
      kind: { 0: 'g', 1: 'f', 2: 'd', 3: 'g', 4: 'm', 5: 'g', 6: 'g', 7: 'm', 8: 'l', 10: 's', 11: 'f', 12: 's' },
      allow: { 0: 'gf', 1: 'fg', 2: 'dg', 3: 'gls', 4: 'mgd', 5: 'g', 6: 'g', 7: 'mgd', 8: 'lg', 10: 's', 11: 'fgl', 12: 'sg' } },
    under: { mats: 'gmrvk', names: ['Ground', 'Mountains', 'Rocky ground', 'Lava', 'Dark rock'],
      kind: { 0: 'g', 5: 'g', 6: 'g', 7: 'm', 11: 'r', 12: 'v', 14: 'k' },
      allow: { 0: 'g', 5: 'g', 6: 'g', 7: 'mg', 11: 'rg', 12: 'vg', 14: 'kg' } },
    luna: { mats: 'gmcxb', names: ['Ground', 'Mountains', 'Craters', 'Cliffs', 'Blue rock'],
      kind: { 0: 'g', 6: 'g', 15: 'g', 7: 'm', 11: 'c', 12: 'x', 14: 'b' },
      allow: { 0: 'g', 6: 'g', 15: 'g', 7: 'mg', 11: 'cg', 12: 'xg', 14: 'bg' } } };
  function worldOf(name) { var m = /^wm_(earth|under|luna)/i.exec(name || ''); return m ? m[1].toLowerCase() : null; }
  /* o = { world, banks (3 TIM2 sheets), flags (768 bytes), maps: [layer-0 arrays of values], w, h } */
  function learn(o) {
    var W = WORLDS[o.world]; if (!W) return null;
    var NM = W.mats.length, CELL = 32, P = 7, fl = o.flags, freq = {};
    o.maps.forEach(function (pl) { for (var i = 0; i < pl.length; i++) { var v = pl[i] & 0x3FF; freq[v] = (freq[v] || 0) + 1; } });
    var used = Object.keys(freq).map(Number).filter(function (v) { return v && o.banks[v >> 8]; });
    /* tiles with see-through holes (pieces meant for another layer) are never picked */
    used = used.filter(function (v) { var sh = o.banks[v >> 8], per = sh.w / CELL, t = v & 255, n = 0; for (var y = 0; y < CELL; y += 2) for (var x = 0; x < CELL; x += 2) if (sh.rgba[((Math.floor(t / per) * CELL + y) * sh.w + (t % per) * CELL + x) * 4 + 3] < 128) n++; return n < 8; });
    function px(v, x, y) { var sh = o.banks[v >> 8], per = sh.w / CELL, t = v & 255, s = ((Math.floor(t / per) * CELL + y) * sh.w + (t % per) * CELL + x) * 4; return [sh.rgba[s], sh.rgba[s + 1], sh.rgba[s + 2]]; }
    function matOfKind(k) { var c = W.kind[k]; return c === undefined ? 0 : W.mats.indexOf(c); }
    function allowed(v) { var a = W.allow[fl[v]]; return (a || W.mats[0]).split('').map(function (c) { return W.mats.indexOf(c); }); }
    /* reference pixels: the most used tile of each material, plus (mountains) its next three */
    var RP = [];
    for (var m = 0; m < NM; m++) {
      var mine = used.filter(function (v) { return matOfKind(fl[v]) === m && allowed(v).length >= 1; }).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, W.mats[m] === 'm' ? 4 : 1), a = [];
      mine.forEach(function (v) { for (var y = 0; y < CELL; y += 2) for (var x = 0; x < CELL; x += 2) a.push(px(v, x, y)); });
      RP.push(a);
    }
    var cache = {};
    function pcls(p, cand) {
      var key = p[0] + ',' + p[1] + ',' + p[2] + '|' + cand.join(''); if (cache[key] !== undefined) return cache[key];
      var best = cand[0], bd = 1e9;
      cand.forEach(function (mm) { var R = RP[mm], dd = R.length ? H.closest(p[0], p[1], p[2], R.dots = R.dots || Uint8Array.from([].concat.apply([], R))) : 1e9; if (dd < bd) { bd = dd; best = mm; } });
      return (cache[key] = best);
    }
    /* special pieces are never picked: towns, castles, caves, stairs, and tiles where 40% or more of the pixels look like a material
       they can't have (a waterfall is lake water on a sea tile) */
    var SPECIAL = { 5: 1, 6: 1, 15: 1 }, ALL = W.mats.split('').map(function (c, mm) { return mm; }).filter(function (mm) { return RP[mm].length; });
    used = used.filter(function (v) {
      if (SPECIAL[fl[v]]) return false;
      var ok = allowed(v), bad = 0;
      for (var y = 0; y < CELL; y += 2) for (var x = 0; x < CELL; x += 2) if (ok.indexOf(pcls(px(v, x, y), ALL)) < 0) bad++;
      return bad < 0.4 * 256;
    });
    var C = {};
    used.forEach(function (v) {
      var cand = allowed(v).filter(function (mm) { return mm >= 0 && RP[mm].length; }); if (!cand.length) cand = [0];
      C[v] = [0, 1, 2, 3].map(function (k) {
        if (cand.length === 1) return cand[0];
        var cx = k % 2, cy = k >> 1, c = new Array(NM).fill(0);
        for (var y = 0; y < P; y++) for (var x = 0; x < P; x++) c[pcls(px(v, cx ? CELL - 1 - x : x, cy ? CELL - 1 - y : y), cand)]++;
        var b = cand[0]; cand.forEach(function (mm) { if (c[mm] > c[b]) b = mm; }); return b;
      });
    });
    /* neighbour votes from the game's own maps */
    for (var it = 0; it < 8; it++) {
      var V = {}; used.forEach(function (v) { V[v] = [0, 1, 2, 3].map(function () { return new Array(NM).fill(0); }); });
      var CT = new Int8Array(4096).fill(-1); Object.keys(C).forEach(function (v) { for (var k = 0; k < 4; k++) CT[v * 4 + k] = C[v][k]; });
      var VT = new Int32Array(4096 * NM); o.maps.forEach(function (pl) { H.votes(NM, o.w, o.h, Uint16Array.from(pl), CT, VT); });
      used.forEach(function (v) { for (var k = 0; k < 4; k++) for (var mm = 0; mm < NM; mm++) V[v][k][mm] = VT[(v * 4 + k) * NM + mm]; });
      var N = {};
      used.forEach(function (v) { var cand = allowed(v).filter(function (mm) { return mm >= 0; }); N[v] = V[v].map(function (a) { var b = cand[0]; cand.forEach(function (mm) { if (a[mm] > a[b]) b = mm; }); return b; }); });
      C = N;
    }
    var K = {};
    used.forEach(function (v) { var k = C[v].join(''); (K[k] = K[k] || []).push(v); });
    /* keep the common tiles for each combination: rare ones are special pieces (waterfalls, landmarks) */
    Object.keys(K).forEach(function (k) { K[k].sort(function (a, b) { return freq[b] - freq[a]; }); var top = freq[K[k][0]]; K[k] = K[k].filter(function (v) { return freq[v] * 6 >= top; }); });
    /* the plain tile of each material (all four corners the same, used most) */
    var pure = W.mats.split('').map(function (c, mm) { var L = K[[mm, mm, mm, mm].join('')]; return L ? L[0] : null; });
    /* which tile the game puts beside which (left-right, top-bottom), for fill() */
    var AH = {}, AV = {};
    o.maps.forEach(function (pl) { for (var y = 0; y < o.h; y++) for (var x = 0; x < o.w; x++) { var v = pl[y * o.w + x] & 0x3FF;
      if (x + 1 < o.w) { var r = v * 1024 + (pl[y * o.w + x + 1] & 0x3FF); AH[r] = (AH[r] || 0) + 1; }
      if (y + 1 < o.h) { var d = v * 1024 + (pl[(y + 1) * o.w + x] & 0x3FF); AV[d] = (AV[d] || 0) + 1; } } });
    var WATER = W.mats.split('').map(function (c, mm) { return 'slv'.indexOf(c) >= 0 ? mm : -1; });   /* never fill with water or lava */
    var plain = used.filter(function (v) { return !SPECIAL[fl[v]] && freq[v] >= 8 && C[v] && !C[v].some(function (c) { return WATER.indexOf(c) >= 0; }); });
    /* every tile of each combination, rare ones too: a tile that already fits is never swapped for a commoner one */
    var KA = {}; used.forEach(function (v) { var k = C[v].join(''); (KA[k] = KA[k] || []).push(v); });
    var names = W.names.slice(), alias = {}, plist = {};
    (W.extra || []).forEach(function (e) { var am = W.mats.indexOf(e.as), key = [am, am, am, am].join(''), all = (KA[key] || []).slice().sort(function (a, b) { return freq[b] - freq[a]; });
      var mine = all.filter(function (v) { return fl[v] === e.kind; }), rest = all.filter(function (v) { return fl[v] !== e.kind; }); if (!mine.length) return;
      var top = freq[mine[0]]; mine = mine.filter(function (v) { return freq[v] * 6 >= top; });
      var m2 = names.length; names.push(e.name); pure.push(mine[0]); alias[m2] = am; plist[m2] = mine; if (!plist[am]) plist[am] = (K[key] || []).filter(function (v) { return fl[v] !== e.kind; }); });
    return { world: o.world, names: names, mats: W.mats, C: C, K: K, KA: KA, alias: alias, plist: plist, freq: freq, pure: pure, AH: AH, AV: AV, plain: plain };
  }
  function learnJs(o) {
    var W = WORLDS[o.world]; if (!W) return null;
    var NM = W.mats.length, CELL = 32, P = 7, fl = o.flags, freq = {};
    o.maps.forEach(function (pl) { for (var i = 0; i < pl.length; i++) { var v = pl[i] & 0x3FF; freq[v] = (freq[v] || 0) + 1; } });
    var used = Object.keys(freq).map(Number).filter(function (v) { return v && o.banks[v >> 8]; });
    /* tiles with see-through holes (pieces meant for another layer) are never picked */
    used = used.filter(function (v) { var sh = o.banks[v >> 8], per = sh.w / CELL, t = v & 255, n = 0; for (var y = 0; y < CELL; y += 2) for (var x = 0; x < CELL; x += 2) if (sh.rgba[((Math.floor(t / per) * CELL + y) * sh.w + (t % per) * CELL + x) * 4 + 3] < 128) n++; return n < 8; });
    function px(v, x, y) { var sh = o.banks[v >> 8], per = sh.w / CELL, t = v & 255, s = ((Math.floor(t / per) * CELL + y) * sh.w + (t % per) * CELL + x) * 4; return [sh.rgba[s], sh.rgba[s + 1], sh.rgba[s + 2]]; }
    function matOfKind(k) { var c = W.kind[k]; return c === undefined ? 0 : W.mats.indexOf(c); }
    function allowed(v) { var a = W.allow[fl[v]]; return (a || W.mats[0]).split('').map(function (c) { return W.mats.indexOf(c); }); }
    /* reference pixels: the most used tile of each material, plus (mountains) its next three */
    var RP = [];
    for (var m = 0; m < NM; m++) {
      var mine = used.filter(function (v) { return matOfKind(fl[v]) === m && allowed(v).length >= 1; }).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, W.mats[m] === 'm' ? 4 : 1), a = [];
      mine.forEach(function (v) { for (var y = 0; y < CELL; y += 2) for (var x = 0; x < CELL; x += 2) a.push(px(v, x, y)); });
      RP.push(a);
    }
    var cache = {};
    function pcls(p, cand) {
      var key = p[0] + ',' + p[1] + ',' + p[2] + '|' + cand.join(''); if (cache[key] !== undefined) return cache[key];
      var best = cand[0], bd = 1e9;
      cand.forEach(function (mm) { var R = RP[mm]; for (var j = 0; j < R.length; j++) { var q = R[j], dd = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]); if (dd < bd) { bd = dd; best = mm; } } });
      return (cache[key] = best);
    }
    /* special pieces are never picked: towns, castles, caves, stairs, and tiles where 40% or more of the pixels look like a material
       they can't have (a waterfall is lake water on a sea tile) */
    var SPECIAL = { 5: 1, 6: 1, 15: 1 }, ALL = W.mats.split('').map(function (c, mm) { return mm; }).filter(function (mm) { return RP[mm].length; });
    used = used.filter(function (v) {
      if (SPECIAL[fl[v]]) return false;
      var ok = allowed(v), bad = 0;
      for (var y = 0; y < CELL; y += 2) for (var x = 0; x < CELL; x += 2) if (ok.indexOf(pcls(px(v, x, y), ALL)) < 0) bad++;
      return bad < 0.4 * 256;
    });
    var C = {};
    used.forEach(function (v) {
      var cand = allowed(v).filter(function (mm) { return mm >= 0 && RP[mm].length; }); if (!cand.length) cand = [0];
      C[v] = [0, 1, 2, 3].map(function (k) {
        if (cand.length === 1) return cand[0];
        var cx = k % 2, cy = k >> 1, c = new Array(NM).fill(0);
        for (var y = 0; y < P; y++) for (var x = 0; x < P; x++) c[pcls(px(v, cx ? CELL - 1 - x : x, cy ? CELL - 1 - y : y), cand)]++;
        var b = cand[0]; cand.forEach(function (mm) { if (c[mm] > c[b]) b = mm; }); return b;
      });
    });
    /* neighbour votes from the game's own maps */
    for (var it = 0; it < 8; it++) {
      var V = {}; used.forEach(function (v) { V[v] = [0, 1, 2, 3].map(function () { return new Array(NM).fill(0); }); });
      o.maps.forEach(function (pl) {
        for (var y = 0; y < o.h; y++) for (var x = 0; x < o.w; x++) {
          var v = pl[y * o.w + x] & 0x3FF; if (!C[v]) continue;
          for (var k = 0; k < 4; k++) {
            var dx = k % 2 ? 1 : -1, dy = k >> 1 ? 1 : -1;
            [[dx, 0, k ^ 1], [0, dy, k ^ 2], [dx, dy, k ^ 3]].forEach(function (q) { var X = x + q[0], Y = y + q[1]; if (X < 0 || Y < 0 || X >= o.w || Y >= o.h) return; var w2 = pl[Y * o.w + X] & 0x3FF; if (C[w2]) V[v][k][C[w2][q[2]]]++; });
            V[v][k][C[v][k]] += 2;
          }
        }
      });
      var N = {};
      used.forEach(function (v) { var cand = allowed(v).filter(function (mm) { return mm >= 0; }); N[v] = V[v].map(function (a) { var b = cand[0]; cand.forEach(function (mm) { if (a[mm] > a[b]) b = mm; }); return b; }); });
      C = N;
    }
    var K = {};
    used.forEach(function (v) { var k = C[v].join(''); (K[k] = K[k] || []).push(v); });
    /* keep the common tiles for each combination: rare ones are special pieces (waterfalls, landmarks) */
    Object.keys(K).forEach(function (k) { K[k].sort(function (a, b) { return freq[b] - freq[a]; }); var top = freq[K[k][0]]; K[k] = K[k].filter(function (v) { return freq[v] * 6 >= top; }); });
    /* the plain tile of each material (all four corners the same, used most) */
    var pure = W.mats.split('').map(function (c, mm) { var L = K[[mm, mm, mm, mm].join('')]; return L ? L[0] : null; });
    /* which tile the game puts beside which (left-right, top-bottom), for fill() */
    var AH = {}, AV = {};
    o.maps.forEach(function (pl) { for (var y = 0; y < o.h; y++) for (var x = 0; x < o.w; x++) { var v = pl[y * o.w + x] & 0x3FF;
      if (x + 1 < o.w) { var r = v * 1024 + (pl[y * o.w + x + 1] & 0x3FF); AH[r] = (AH[r] || 0) + 1; }
      if (y + 1 < o.h) { var d = v * 1024 + (pl[(y + 1) * o.w + x] & 0x3FF); AV[d] = (AV[d] || 0) + 1; } } });
    var WATER = W.mats.split('').map(function (c, mm) { return 'slv'.indexOf(c) >= 0 ? mm : -1; });   /* never fill with water or lava */
    var plain = used.filter(function (v) { return !SPECIAL[fl[v]] && freq[v] >= 8 && C[v] && !C[v].some(function (c) { return WATER.indexOf(c) >= 0; }); });
    /* every tile of each combination, rare ones too: a tile that already fits is never swapped for a commoner one */
    var KA = {}; used.forEach(function (v) { var k = C[v].join(''); (KA[k] = KA[k] || []).push(v); });
    var names = W.names.slice(), alias = {}, plist = {};
    (W.extra || []).forEach(function (e) { var am = W.mats.indexOf(e.as), key = [am, am, am, am].join(''), all = (KA[key] || []).slice().sort(function (a, b) { return freq[b] - freq[a]; });
      var mine = all.filter(function (v) { return fl[v] === e.kind; }), rest = all.filter(function (v) { return fl[v] !== e.kind; }); if (!mine.length) return;
      var top = freq[mine[0]]; mine = mine.filter(function (v) { return freq[v] * 6 >= top; });
      var m2 = names.length; names.push(e.name); pure.push(mine[0]); alias[m2] = am; plist[m2] = mine; if (!plist[am]) plist[am] = (K[key] || []).filter(function (v) { return fl[v] !== e.kind; }); });
    return { world: o.world, names: names, mats: W.mats, C: C, K: K, KA: KA, alias: alias, plist: plist, freq: freq, pure: pure, AH: AH, AV: AV, plain: plain };
  }
  /* agreement of touching corners on a map (for checking) */
  function agreement(M, pl, w, h) {
    var ok = 0, bad = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var a = M.C[pl[y * w + x] & 0x3FF]; if (!a) continue;
      if (x + 1 < w) { var r = M.C[pl[y * w + x + 1] & 0x3FF]; if (r) { if (a[1] === r[0]) ok++; else bad++; if (a[3] === r[2]) ok++; else bad++; } }
      if (y + 1 < h) { var d = M.C[pl[(y + 1) * w + x] & 0x3FF]; if (d) { if (a[2] === d[0]) ok++; else bad++; if (a[3] === d[1]) ok++; else bad++; } }
    }
    return ok / Math.max(1, ok + bad);
  }
  function hash(x, y) { var n = (x * 374761393 + y * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function pickTile(M, key, x, y, cur) {
    var L = M.K[key]; if (!L) return null;
    if (L.indexOf(cur) >= 0 || (M.KA && M.KA[key] && M.KA[key].indexOf(cur) >= 0)) return cur;
    var tot = 0; L.forEach(function (v) { tot += M.freq[v]; }); var r = hash(x, y) * tot;
    for (var i = 0; i < L.length; i++) { r -= M.freq[L[i]]; if (r < 0) return L[i]; }
    return L[0];
  }
  /* paint material mat (index) on squares idx (list) of the picture grid pics (values & 0x3FF, length w*h).
     returns { index: new picture } for every square that changes */
  function paint(M, pics, w, h, idx, mat) {
    var matP = mat, inIdx = null; if (mat >= 0 && M.alias && M.alias[mat] !== undefined) mat = M.alias[mat];   /* a material painted with another one's corners (light grass) */
    if (matP >= 0 && M.plist && M.plist[matP]) { inIdx = {}; idx.forEach(function (i) { inIdx[i] = 1; }); }
    var VW = w + 1, VL = {}, lock = {}, touched = {};
    function corner(i, k) { var c = M.C[pics[i]]; return c ? c[k] : -1; }
    function vlabel(vx, vy) {   /* a map corner: the most common label of the squares that meet there */
      var key = vy * VW + vx; if (VL[key] !== undefined) return VL[key];
      var cnt = {}, best = -1, bn = 0;
      [[vx - 1, vy - 1, 3], [vx, vy - 1, 2], [vx - 1, vy, 1], [vx, vy, 0]].forEach(function (q) { if (q[0] < 0 || q[1] < 0 || q[0] >= w || q[1] >= h) return; var c = corner(q[1] * w + q[0], q[2]); if (c < 0) return; cnt[c] = (cnt[c] || 0) + 1; if (cnt[c] > bn) { bn = cnt[c]; best = c; } });
      return (VL[key] = best);
    }
    function setV(vx, vy, m) { VL[vy * VW + vx] = m; [[vx - 1, vy - 1], [vx, vy - 1], [vx - 1, vy], [vx, vy]].forEach(function (q) { if (q[0] >= 0 && q[1] >= 0 && q[0] < w && q[1] < h) touched[q[1] * w + q[0]] = 1; }); }
    function keyOf(i) { var x = i % w, y = Math.floor(i / w); return [vlabel(x, y), vlabel(x + 1, y), vlabel(x, y + 1), vlabel(x + 1, y + 1)]; }
    /* mat < 0 = heal: no new material, the squares in idx just get the tile their corners (the most common label of the squares meeting
       there) call for, so a moved block's edges join the land around it */
    if (mat >= 0) idx.forEach(function (i) { var x = i % w, y = Math.floor(i / w); [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].forEach(function (q) { setV(q[0], q[1], mat); lock[q[1] * VW + q[0]] = 1; }); });
    else idx.forEach(function (i) { touched[i] = 1; });
    /* fix squares whose corner combination the game doesn't have: move unlocked corners to the nearest combination that exists */
    /* corners may only move near the painted squares (3 squares around them), so a stroke never ripples across the map */
    var bx0 = w, by0 = h, bx1 = 0, by1 = 0; idx.forEach(function (i) { var x = i % w, y = Math.floor(i / w); if (x < bx0) bx0 = x; if (y < by0) by0 = y; if (x > bx1) bx1 = x; if (y > by1) by1 = y; });
    var R = 2; function near(vx, vy) { return vx >= bx0 - R && vx <= bx1 + 1 + R && vy >= by0 - R && vy <= by1 + 1 + R; }
    var keys = Object.keys(M.K).map(function (k) { return k.split('').map(Number); }), queue = Object.keys(touched).map(Number), guard = 0, moved = {};
    while (queue.length && guard++ < 20000) {
      var i = queue.shift(), k = keyOf(i); if (k.indexOf(-1) >= 0) continue;
      if (M.K[k.join('')]) continue;
      var x = i % w, y = Math.floor(i / w), vs = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], best = null, bc = 99, bf = -1;
      keys.forEach(function (c) {
        var cost = 0;
        for (var j = 0; j < 4; j++) if (c[j] !== k[j]) { var vk = vs[j][1] * VW + vs[j][0];
          if (c[j] !== mat && c[j] !== 0 && k.indexOf(c[j]) < 0) { cost = 99; break; }   /* a moved corner never brings in a terrain that is not already on this square (no ponds in a forest); plain ground may appear, as a shore does */ if (lock[vk] || (moved[vk] || 0) > 2 || !near(vs[j][0], vs[j][1])) { cost = 99; break; } cost += c[j] === mat ? 1.6 : 1; }   /* a moved corner prefers not to spread the painted material */
        var f = 0; (M.K[c.join('')] || []).forEach(function (v) { f += M.freq[v]; });
        if (cost < bc || (cost === bc && f > bf)) { bc = cost; best = c; bf = f; }
      });
      if (!best || bc >= 99) continue;
      for (var j = 0; j < 4; j++) if (best[j] !== k[j]) {
        var vx = vs[j][0], vy = vs[j][1], vk2 = vy * VW + vx; moved[vk2] = (moved[vk2] || 0) + 1; setV(vx, vy, best[j]);
        [[vx - 1, vy - 1], [vx, vy - 1], [vx - 1, vy], [vx, vy]].forEach(function (q) { if (q[0] >= 0 && q[1] >= 0 && q[0] < w && q[1] < h) queue.push(q[1] * w + q[0]); });
      }
    }
    var out = {};
    Object.keys(touched).map(Number).forEach(function (i) {
      var k = keyOf(i); if (k.indexOf(-1) >= 0) return;
      var t = pickTile(M, k.join(''), i % w, Math.floor(i / w), pics[i]);
      /* a painted square that is all one material takes that material's own plain tiles: trees for forest, bright grass for light grass */
      if (inIdx && inIdx[i] && k.every(function (c) { return c === mat; })) { var PL = M.plist[matP];
        if (PL.indexOf(pics[i]) < 0) { var tot = 0; PL.forEach(function (v) { tot += M.freq[v]; }); var r = hash(i % w, Math.floor(i / w)) * tot; t = PL[0]; for (var pz = 0; pz < PL.length; pz++) { r -= M.freq[PL[pz]]; if (r < 0) { t = PL[pz]; break; } } } else t = pics[i]; }
      if (t === null) {   /* still no exact tile: the closest one (fewest corners off, never off on a painted corner) */
        var best = null, bc = 99, x = i % w, y = Math.floor(i / w), vs = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
        keys.forEach(function (c) { var cost = 0; for (var j = 0; j < 4; j++) if (c[j] !== k[j]) cost += lock[vs[j][1] * VW + vs[j][0]] ? 10 : 1; if (cost < bc) { bc = cost; best = c; } });
        t = best && bc < 10 ? pickTile(M, best.join(''), x, y, pics[i]) : (k.every(function (c) { return c === mat; }) ? M.pure[mat] : null);
      }
      if (t !== null && t !== pics[i]) { out[i] = t; }
    });
    Object.keys(out).forEach(function (i) { pics[i] = out[i]; });
    return out;
  }
  


  function fill(M, pics, w, h, idx) {
    var todo = {}, out = {}; idx.forEach(function (i) { todo[i] = 1; });
    var D = [[-1, 0, 'AH', 1], [1, 0, 'AH', 0], [0, -1, 'AV', 1], [0, 1, 'AV', 0]];   /* neighbour offset, table, neighbour comes first */
    function score(i, v) {
      var x = i % w, y = Math.floor(i / w), s = 0, n = 0;
      D.forEach(function (d) { var X = x + d[0], Y = y + d[1]; if (X < 0 || Y < 0 || X >= w || Y >= h) return; var q = Y * w + X; if (todo[q]) return;
        var u = pics[q], c = M[d[2]][d[3] ? u * 1024 + v : v * 1024 + u] || 0; n++; s += c ? Math.log(1 + c) : -6;
        /* the corners that touch must agree; beside a town or castle square they must be grass */
        var cv = M.C[v], cu = M.C[u], F = d[0] < 0 ? [[0, 1], [2, 3]] : d[0] > 0 ? [[1, 0], [3, 2]] : d[1] < 0 ? [[0, 2], [1, 3]] : [[2, 0], [3, 1]];
        if (cv) F.forEach(function (f) { var want = cu ? cu[f[1]] : 0; s += cv[f[0]] === want ? 1.5 : -3; }); });
      return [s, n];
    }
    var guard = 0;
    while (Object.keys(todo).length && guard++ < 5000) {
      var bi = -1, bv = null, bs = -1e9, bn = -1;
      Object.keys(todo).map(Number).forEach(function (i) {
        var x = i % w, y = Math.floor(i / w), cand = {};
        D.forEach(function (d) { var X = x + d[0], Y = y + d[1]; if (X < 0 || Y < 0 || X >= w || Y >= h) return; var q = Y * w + X; if (todo[q]) return; var u = pics[q], T = M[d[2]];
          M.plain.forEach(function (v) { if (T[d[3] ? u * 1024 + v : v * 1024 + u]) cand[v] = 1; }); });
        var L = Object.keys(cand).map(Number); if (!L.length) L = M.plain;
        L.forEach(function (v) { var r = score(i, v); if (r[1] > bn || (r[1] === bn && r[0] > bs)) { bn = r[1]; bs = r[0]; bi = i; bv = v; } });
      });
      if (bi < 0) break;
      pics[bi] = bv; out[bi] = bv; delete todo[bi];
    }
    return out;
  }
  return { learnJs: learnJs, WORLDS: WORLDS, worldOf: worldOf, learn: learn, paint: paint, fill: fill, agreement: agreement };
})();
if (typeof module !== 'undefined') module.exports = FF4AUTO;








var FF4OBJ = (function () {
  



  function find(maps, opt) {
    opt = opt || {};
    var seen = {}, decor = [], build = [], fcnt = {}, walk = {}, gnd = {}, l1cnt = {}, dtile = {};
    maps.forEach(function (m) { for (var i = 0; i < m.w * m.h; i++) { var v = m.pl[0][i] & 0x3FF; fcnt[v] = (fcnt[v] || 0) + 1; var v1 = m.pl[1][i] & 0x3FF; if (v1) l1cnt[v1] = (l1cnt[v1] || 0) + 1; if (m.hit && !(m.hit[i] & 1)) walk[v] = (walk[v] || 0) + 1; if (m.hit && (m.hit[i] & 0xC0) === 0x40) dtile[v] = 1; } });
    Object.keys(fcnt).forEach(function (v) { if ((walk[v] || 0) > fcnt[v] * 0.6) gnd[v] = 1; });
    maps.forEach(function (m) {
      var W = m.w, H = m.h, N = W * H, L0 = m.pl[0], L1 = m.pl[1], cnt = {}, i, HT = m.hit;
      for (i = 0; i < N; i++) { var v = L0[i] & 0x3FF; cnt[v] = (cnt[v] || 0) + 1; }
      var common = {}; Object.keys(cnt).forEach(function (v) { if (cnt[v] >= Math.max(6, N * 0.03)) common[v] = 1; });
      function rare(i) { var v = L0[i] & 0x3FF; return v && !common[v]; }
      function door(i) { return HT ? (HT[i] & 0xC0) === 0x40 : false; }
      function blocked(i) { return HT ? (HT[i] & 1) === 1 : true; }
      function solid(i) { return rare(i) && (blocked(i) || door(i)); }
      function top(i) { return (L1[i] & 0x3FF) !== 0; }
      function xy(c) { var cx = c % W; return [cx, (c - cx) / W]; }
      function comp(start, ok, mark) {
        var q = [start], out = []; mark[start] = 1;
        while (q.length) { var c = q.pop(); out.push(c); var cx = c % W, cy = (c - cx) / W;
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = cx + d[0], ny = cy + d[1], n = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || mark[n] || !ok(n)) return; mark[n] = 1; q.push(n); }); }
        return out;
      }
      function box(g) { var x0 = W, y0 = H, x1 = -1, y1 = -1; g.forEach(function (c) { var p = xy(c); if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }); return { x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
      function holes(g) {
        var inG = {}, B = box(g); g.forEach(function (c) { inG[c] = 1; });
        var out = {}, q = [], x, y, c;
        for (y = B.y0; y <= B.y1; y++) for (x = B.x0; x <= B.x1; x++) { c = y * W + x; if (!inG[c] && (x === B.x0 || x === B.x1 || y === B.y0 || y === B.y1)) { out[c] = 1; q.push(c); } }
        while (q.length) { var c2 = q.pop(), p = xy(c2);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = p[0] + d[0], ny = p[1] + d[1], n = ny * W + nx; if (nx < B.x0 || ny < B.y0 || nx > B.x1 || ny > B.y1 || inG[n] || out[n]) return; out[n] = 1; q.push(n); }); }
        var hl = []; for (y = B.y0; y <= B.y1; y++) for (x = B.x0; x <= B.x1; x++) { c = y * W + x; if (!inG[c] && !out[c]) hl.push(c); }
        return hl;
      }
      /* the floor a body square was drawn on: the ground tile next to it (left, right, below, two away), else this map's most common ground */
      var mfl = null, mfn = 0; Object.keys(cnt).forEach(function (v) { if (gnd[v] && cnt[v] > mfn) { mfn = cnt[v]; mfl = +v; } });
      

      function floorAt(c, skip) { var p = xy(c), tries = [[-1, 0], [1, 0], [-2, 0], [2, 0], [0, 1], [0, -1], [0, 2]], out = [];
        for (var t = 0; t < tries.length; t++) { var nx = p[0] + tries[t][0], ny = p[1] + tries[t][1], n = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || skip[n]) continue; var v = L0[n] & 0x3FF; if (v && common[v] && !(L1[n] & 0x3FF) && out.indexOf(v) < 0) out.push(v); }   /* only plain tiles used all over the map (floor, wall), never another piece of decor */
        if (mfl !== null && out.indexOf(mfl) < 0) out.push(mfl);
        return out.length ? out : null; }
      function make(cellsL0, cellsL1, kind) {
        var all = cellsL0.concat(cellsL1); if (!all.length) return null;
        var B = box(all), w = B.w, h = B.h, p0 = new Array(w * h).fill(null), p1 = new Array(w * h).fill(null), in0 = {}, in1 = {};
        cellsL0.forEach(function (c) { in0[c] = 1; }); cellsL1.forEach(function (c) { in1[c] = 1; });
        var fl = new Array(w * h).fill(null), hv = new Array(w * h).fill(0);
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var c = (B.y0 + y) * W + B.x0 + x; if (in0[c]) { p0[y * w + x] = L0[c] & 0x3FF; fl[y * w + x] = floorAt(c, in0); } if (in1[c]) p1[y * w + x] = L1[c] & 0x3FF;
          if ((in0[c] || in1[c]) && blocked(c) && !door(c)) hv[y * w + x] = 1; }    
        return { w: w, h: h, pl: [p0, p1], fl: fl, hit: hv, n: all.length, from: m.name, at: [B.x0, B.y0], kind: kind };
      }
      function add(o, list) { if (!o) return null; var k = o.kind + o.w + 'x' + o.h + ':' + JSON.stringify(o.kind === 'decor' ? o.pl[1] : o.pl);   /* decor: same top picture = same thing (a tree on a different patch of grass) */ if (seen[k]) { seen[k].uses++; return seen[k]; } o.uses = 1; seen[k] = o; list.push(o); return o; }

      /* homes. "Ground" = a tile people mostly walk on in this place. Everything else is building; small pockets of ground closed in by
         building (the middle of a roof) count as building too. A home is the biggest full rectangle of building squares that has one of
         its doors on the bottom row (or one up): roof, walls, windows and door, and nothing around it. */
      var inB = new Uint8Array(N), homes = [];
      var bldA = new Uint8Array(N);
      for (i = 0; i < N; i++) bldA[i] = (L0[i] & 0x3FF) && !gnd[L0[i] & 0x3FF] ? 1 : 0;
      function homesFrom(bld) {

        var mg = new Uint8Array(N);
        for (i = 0; i < N; i++) if (!bld[i] && !mg[i]) { var pk = comp(i, function (n) { return !bld[n]; }, mg);
          if (pk.length <= 16 && !pk.some(function (c) { var p = xy(c); return p[0] === 0 || p[1] === 0 || p[0] === W - 1 || p[1] === H - 1 || door(c); })) pk.forEach(function (c) { bld[c] = 1; }); }
        for (i = 0; i < N; i++) if (door(i) && bld[i] && rare(i)) {
          var p = xy(i), best = null, x0r, x1r, y0r, y1r;
          function full(x0, y0, x1, y1) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) if (!bld[y * W + x]) return false; return true; }
          function ring(x0, y0, x1, y1) { var n = 0, gd = 0, x, y;
            function at(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return; n++; if (!bld[y * W + x]) gd++; }
            for (x = x0; x <= x1; x++) { at(x, y0 - 1); at(x, y1 + 1); } for (y = y0; y <= y1; y++) { at(x0 - 1, y); at(x1 + 1, y); }
            return n ? gd / n : 0; }
          for (y1r = p[1]; y1r <= Math.min(H - 1, p[1] + 1); y1r++)
            for (y0r = Math.max(0, y1r - 9); y0r <= y1r - 2; y0r++)
              for (x0r = Math.max(0, p[0] - 8); x0r <= p[0]; x0r++)
                for (x1r = p[0]; x1r < Math.min(W, x0r + 10); x1r++) {
                  if (x1r - x0r < 2) continue;
                  if (!full(x0r, y0r, x1r, y1r)) { if (x1r > p[0]) break; else continue; }
                  var f = ring(x0r, y0r, x1r, y1r), area = (x1r - x0r + 1) * (y1r - y0r + 1);
                  if (f < 0.55) continue;
                  var sc = area * f * f; if (!best || sc > best.s) best = { s: sc, f: f, x0: x0r, y0: y0r, x1: x1r, y1: y1r };
                }
          if (!best) continue;
          /* a town wall running down beside the house is one tile over and over: trim it off */
          function same(x) { var v0 = L0[best.y0 * W + x], n = 0; for (var y = best.y0; y <= best.y1; y++) if (L0[y * W + x] === v0) n++; return n >= (best.y1 - best.y0 + 1) - 1; }
          while (best.x1 - best.x0 >= 3 && best.x0 !== p[0] && same(best.x0)) best.x0++;
          while (best.x1 - best.x0 >= 3 && best.x1 !== p[0] && same(best.x1)) best.x1--;
          var g = []; for (var y3 = best.y0; y3 <= best.y1; y3++) for (var x3 = best.x0; x3 <= best.x1; x3++) g.push(y3 * W + x3);
          if (g.some(function (c) { return inB[c]; })) continue;
            g.forEach(function (c) { inB[c] = 1; });
          var hm = make(g, g.filter(top), 'home'); hm.pl[1] = hm.pl[1].map(function (v) { return v === null ? 0 : v; });   /* a home clears whatever sat on top of the squares it covers */
          var ho = add(hm, build); if (ho) homes.push([ho, g]);
              }
      }
      if (!/room/.test(opt.fam || '')) { homesFrom(bldA); }   /* indoor rooms have no homes */

      /* decor: one picture each. A top-layer piece is split into the separate pictures drawn on it (two barrel lids side by side are two
         barrels); each picture takes the solid ground squares right below it in the same column (a barrel's body, a tree's trunk). */
      var A = opt.alpha, used = new Uint8Array(N), mk1 = new Uint8Array(N);
      for (i = 0; i < N; i++) if (!mk1[i] && top(i)) {
        var t = comp(i, top, mk1), TB = box(t);
        if (TB.w > 4 || TB.h > 5) continue;                             /* hedges and long roof edges are not decor */
        var blobs = [t];
        if (A) {                                                        /* split by drawn pixels (8-way touching) */
          var PW = TB.w * 32, PH = TB.h * 32, px = new Uint8Array(PW * PH), lab = new Int32Array(PW * PH), inT = {};
          t.forEach(function (c) { inT[c] = 1; var p = xy(c), a = A(L1[c] & 0x3FF); if (!a) return; for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) if (a[y * 32 + x]) px[((p[1] - TB.y0) * 32 + y) * PW + (p[0] - TB.x0) * 32 + x] = 1; });
          var nl = 0, sizes = [0], cellsOf = [null];
          for (var s = 0; s < PW * PH; s++) if (px[s] && !lab[s]) { nl++; var st = [s], cs = {}, sz = 0; lab[s] = nl;
            while (st.length) { var u = st.pop(), ux = u % PW, uy = (u - ux) / PW; sz++; cs[(TB.y0 + (uy >> 5)) * W + TB.x0 + (ux >> 5)] = (cs[(TB.y0 + (uy >> 5)) * W + TB.x0 + (ux >> 5)] || 0) + 1;
              for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var vx = ux + dx, vy = uy + dy; if (vx < 0 || vy < 0 || vx >= PW || vy >= PH) continue; var vv = vy * PW + vx; if (px[vv] && !lab[vv]) { lab[vv] = nl; st.push(vv); } } }
            sizes.push(sz); cellsOf.push(cs); }
          blobs = [];
          for (var b2 = 1; b2 <= nl; b2++) { if (sizes[b2] < 24) continue;
            var cl = Object.keys(cellsOf[b2]).filter(function (c) { return cellsOf[b2][c] >= 6; }).map(Number); if (!cl.length) continue;
            var BX = box(cl); if (BX.w > 2 || BX.h > 2) continue;                             /* bridges, wall runs */
            if (sizes[b2] > cl.length * 1024 * 0.86) continue;                                /* solid squares: wall tops, ledges, not a thing on its own */
            cl.px = sizes[b2]; blobs.push(cl); }
        }
        blobs.forEach(function (bl) {
          var BB = box(bl), body = [];
          for (var x = BB.x0; x <= BB.x1; x++) {                        /* solid ground right below, up to 2 squares, not part of a home */
            var low = -1; bl.forEach(function (c) { var p = xy(c); if (p[0] === x && p[1] > low) low = p[1]; }); if (low < 0) continue;
            for (var y = low + 1; y <= low + 2 && y < H; y++) { var c = y * W + x; if (!solid(c) || door(c) || inB[c] || (top(c) && y > low + 1)) break; body.push(c); }
          }
          if (A && bl.px < 300 && !body.length) return;
          if (!body.length && bl.every(function (c) { return l1cnt[L1[c] & 0x3FF] > 3; })) return;   /* a piece used at every door or wall (arches, ledges): part of the building, not decor */               /* a crumb on its own (grass tuft, stray rim): tree tips and pot rims keep their body */
          if (bl.concat(body).some(function (c) { return door(c) || (c + W < N && door(c + W) && !body.length); })) return;   /* door frames and arches */
          if (body.length && body.filter(function (c) { return fcnt[L0[c] & 0x3FF] > 12; }).length * 2 > body.length) return;   /* stands on wall pieces */
          var o2 = make(body, bl, 'decor'); if (!o2 || o2.w > 3 || o2.h > 4) return;
          bl.concat(body).forEach(function (c) { used[c] = 1; });
          add(o2, decor);
        });
      }
      


      var mkF = new Uint8Array(N), okF = function (n) { return !used[n] && !inB[n] && !door(n) && solid(n); };
      for (i = 0; i < N; i++) if (!mkF[i] && okF(i)) {
        var g = comp(i, okF, mkF), GB = box(g);
        if (GB.w > 4 || GB.h > 4 || g.length > 12) continue;
        if (g.some(function (c) { return dtile[L0[c] & 0x3FF]; })) continue;                        /* doorways */
        if (g.filter(function (c) { return fcnt[L0[c] & 0x3FF] > 12; }).length * 2 > g.length) continue;   /* wall and step pieces repeat all over; furniture doesn't */
        var inG = {}; g.forEach(function (c) { inG[c] = 1; });
        var ring = 0, floor = 0;
        g.forEach(function (c) { var p = xy(c); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = p[0] + d[0], ny = p[1] + d[1], n = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H) { ring++; return; } if (inG[n]) return; ring++; if (gnd[L0[n] & 0x3FF] && !blocked(n)) floor++; }); });
        if (!ring || floor < ring * 0.5) continue;                      /* against walls on most sides: part of the room, not furniture */
        var tops = []; for (var yy = GB.y0 - 1; yy <= GB.y1; yy++) for (var xx = GB.x0; xx <= GB.x1; xx++) { var cc = yy * W + xx; if (yy >= 0 && top(cc) && !used[cc] && (yy >= GB.y0 || inG[cc + W])) tops.push(cc); }
        var o3 = make(g, tops, 'decor'); if (!o3) continue;
        g.concat(tops).forEach(function (c) { used[c] = 1; });
        add(o3, decor);
      }
    });
    function order(a, b) { return (b.kind === 'sign') - (a.kind === 'sign') || b.uses - a.uses || b.n - a.n; }
    return { decor: decor.sort(order), build: build.sort(order) };
  }
  /* make an object wider/taller by repeating its middle columns/rows (the corners and edges stay): a house grows with its own wall and roof pieces */
  function resize(o, w, h) {
    w = Math.max(1, w); h = Math.max(1, h);
    /* the plainest middle columns/rows get repeated: the fewest pieces that show up only once along their line (a door, a sign, a
       dome) and nothing on the top layer, so growing a house never doubles its door or its sign */
    function score(n, size, along, isCol) {
      var s = 0;
      for (var k = 0; k < along; k++) {
        var v = isCol ? o.pl[0][k * o.w + n] : o.pl[0][n * o.w + k], v1 = isCol ? o.pl[1][k * o.w + n] : o.pl[1][n * o.w + k], dup = 0;
        if (v1) s += 2;
        if (v === null || v === undefined) continue;
        for (var j = 0; j < size; j++) if (j !== n && (isCol ? o.pl[0][k * o.w + j] : o.pl[0][j * o.w + k]) === v) dup++;
        if (!dup) s++;
      }
      return s;
    }
    function mids(size, along, isCol) { var best = 1e9, out = []; for (var n = 1; n < size - 1; n++) { var s = score(n, size, along, isCol); if (s < best) { best = s; out = [n]; } else if (s === best) out.push(n); } return out.length ? out : [Math.min(1, size - 1)]; }
    var mc = mids(o.w, o.h, true), mr = mids(o.h, o.w, false);
    function src(n, size, want, mid) {   /* which source column/row feeds output n */
      if (size <= 2 || want === size) return Math.min(n, size - 1);
      if (want < size) { if (n === want - 1) return size - 1; return Math.min(n, size - 2); }
      var extra = want - size, first = mid[0];   /* keep the original in order, put the extra copies right after the first plain line */
      var before = first + 1; if (n < before) return n;
      if (n < before + extra) return mid[(n - before) % mid.length];
      return n - extra;
    }
    var out = { w: w, h: h, pl: [new Array(w * h), new Array(w * h)], from: o.from, src: o.src || o };
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var sx = src(x, o.w, w, mc), sy = src(y, o.h, h, mr);
      /* an added row takes the plain piece in place of one-off ones (the bottom of a dome on the roof), edges stay */
      if (h > o.h && y > mr[0] && y <= mr[0] + (h - o.h) && sx > 0 && sx < o.w - 1 && mc.indexOf(sx) < 0) sx = mc[0];
      for (var L = 0; L < 2; L++) out.pl[L][y * w + x] = o.pl[L][sy * o.w + sx];
    }
    return out;
  }
  return { find: find, resize: resize };
})();
if (typeof module !== 'undefined') module.exports = FF4OBJ;













var FF4PIECES = (function () {
  function hex(m) { var s = ''; for (var i = 0; i < 128; i++) { var b = 0; for (var k = 0; k < 8; k++) if (m[i * 8 + k]) b |= 1 << k; s += (b < 16 ? '0' : '') + b.toString(16); } return s; }
  function unhex(s) { var m = new Uint8Array(1024); for (var i = 0; i < 128; i++) { var b = parseInt(s.substr(i * 2, 2), 16); for (var k = 0; k < 8; k++) if (b >> k & 1) m[i * 8 + k] = 1; } return m; }
  function dif(a, i, b, j) { return Math.abs(a[i] - b[j]) + Math.abs(a[i + 1] - b[j + 1]) + Math.abs(a[i + 2] - b[j + 2]); }
  /* drop specks under `min` pixels, fill pinholes under `hole` pixels */
  function clean(m, min, hole) {
    var seen = new Uint8Array(1024), st = [], i, pass;
    for (pass = 0; pass < 2; pass++) {
      var want = pass === 0 ? 1 : 0, lim = pass === 0 ? min : hole; seen.fill(0);
      for (i = 0; i < 1024; i++) { if (seen[i] || m[i] !== want) continue; var part = [i], edge = false; seen[i] = 1; st.length = 0; st.push(i);
        while (st.length) { var c = st.pop(), x = c & 31, y = c >> 5; if (x === 0 || x === 31 || y === 0 || y === 31) edge = true;
          var nb = [x > 0 ? c - 1 : -1, x < 31 ? c + 1 : -1, y > 0 ? c - 32 : -1, y < 31 ? c + 32 : -1];
          for (var k = 0; k < 4; k++) { var q = nb[k]; if (q >= 0 && !seen[q] && m[q] === want) { seen[q] = 1; part.push(q); st.push(q); } } }
        if (part.length < lim && (pass === 0 || !edge)) for (var p = 0; p < part.length; p++) m[part[p]] = want ? 0 : 1; }
    }
    return m;
  }
  function scan(R) {
    var W = R.w, H = R.h, N = W * H, L0 = R.L0, L1 = R.L1, PW = W * 32, PH = H * 32, n, i;
    var cnt = {}, selfAdj = {}; for (n = 0; n < N; n++) { var v = L0[n]; cnt[v] = (cnt[v] || 0) + 1; if ((n % W && L0[n - 1] === v) || (n >= W && L0[n - W] === v)) selfAdj[v] = 1; }
    /* how much a tile is used: in the whole place when the caller knows (R.freq), else in this room. open[v]: people walk on it somewhere */
    /* squares people can get to: open squares joined to a doorway (or, with no doorway, the biggest open patch). A wall square is often not
       marked blocked, it is just out of reach; a clock or torch on it is still a thing, a rug's edge on the floor is not. */
    var reach = new Uint8Array(N), seeds = [], rs = [];
    for (n = 0; n < N; n++) if (R.door(n)) seeds.push(n);
    function floodOpen(from, mark) { var c = 0; rs.length = 0; from.forEach(function (q) { if (!mark[q]) { mark[q] = 1; rs.push(q); } });
      while (rs.length) { var u = rs.pop(), ux = u % W; c++; [ux > 0 ? u - 1 : -1, ux < W - 1 ? u + 1 : -1, u - W, u + W].forEach(function (q) { if (q >= 0 && q < N && !mark[q] && !R.blocked(q)) { mark[q] = 1; rs.push(q); } }); } return c; }
    if (seeds.length) floodOpen(seeds, reach);
    else { var best2 = 0, tmp = new Uint8Array(N); for (n = 0; n < N; n++) { if (tmp[n] || R.blocked(n)) continue; var one = new Uint8Array(N), c2 = floodOpen([n], one); for (i = 0; i < N; i++) if (one[i]) tmp[i] = 1; if (c2 > best2) { best2 = c2; reach = one; } } }
    var freq = R.freq || cnt, open = {}; if (R.open) open = R.open; else for (n = 0; n < N; n++) if (!R.blocked(n) && !L1[n]) open[L0[n]] = 1;
    var order = Object.keys(freq).map(Number).filter(function (v) { return v && R.px(v); }).sort(function (a, b) { return freq[b] - freq[a]; });
    var P = order.slice(0, 96), thr = Math.max(6, N * 0.03), INFO = {}, PAL = {};
    function pal(B) { if (PAL[B]) return PAL[B]; var b = R.px(B), o = {}; for (var p = 0; p < 4096; p += 4) o[b[p] << 16 | b[p + 1] << 8 | b[p + 2]] = 1; return (PAL[B] = o); }
    var COM = {};   /* the colours a tile is made of (6+ pixels each) */
    function com(B) { if (COM[B]) return COM[B]; var b = R.px(B), h = {}, set = {}, list = []; for (var p = 0; p < 4096; p += 4) { var k = b[p] << 16 | b[p + 1] << 8 | b[p + 2]; h[k] = (h[k] || 0) + 1; }
      Object.keys(h).forEach(function (k) { if (h[k] >= 6) { set[k] = 1; list.push([k >> 16 & 255, k >> 8 & 255, k & 255]); } }); return (COM[B] = { set: set, list: list }); }
    function info(T, depth) {
      depth = depth || 0; if (INFO[T]) return INFO[T]; var a = R.px(T); if (!T || !a) return (INFO[T] = { k: 'plain' });
      var best = -1, bs = 0;
      for (var q = 0; q < P.length; q++) { var B = P[q]; if (B === T || !((open[B] && !open[T]) || (!open[T] || open[B]) && (freq[B] || 0) > (freq[T] || 0))) continue; var b = R.px(B), s = 0; for (var p = 0; p < 4096; p += 4) if (dif(a, p, b, p) <= 6) s++; if (s > bs) { bs = s; best = B; } }
      if (best >= 0 && bs >= 120 && 1024 - bs >= 20) {
        /* the tile it matches is itself all thing (an empty shelf under the bottles): then this whole square is the thing */
        if (!open[best] && (freq[best] || 0) < 60) return (INFO[T] = { k: 'rare' });
        var bb = R.px(best), m = new Uint8Array(1024), exact = true, CM = com(best), la = new Float32Array(1024), lb = new Float32Array(1024);
        for (var p3 = 0; p3 < 1024; p3++) { la[p3] = a[p3 * 4] * 0.3 + a[p3 * 4 + 1] * 0.59 + a[p3 * 4 + 2] * 0.11; lb[p3] = bb[p3 * 4] * 0.3 + bb[p3 * 4 + 1] * 0.59 + bb[p3 * 4 + 2] * 0.11; }
        for (var p2 = 0; p2 < 1024; p2++) { var o = p2 * 4, d = dif(a, o, bb, o); if (d <= 12) continue;
          if (exact) {   /* a shadow (the floor, only darker) is not part of the thing */
            var r0 = a[o] / Math.max(1, bb[o]), r1 = a[o + 1] / Math.max(1, bb[o + 1]), r2 = a[o + 2] / Math.max(1, bb[o + 2]), lo = Math.min(r0, r1, r2), hi = Math.max(r0, r1, r2);
            if (hi <= 0.97 && lo >= 0.5 && hi - lo <= 0.06) { m[p2] = 2; continue; }   /* soft: a shadow (the floor, only darker) */
            /* soft too: the same surface in other light (a wall lit by a torch, a floor in deep shade): its pattern still follows the plain tile's */
            var px0 = p2 & 31, py0 = p2 >> 5, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, nw = 0;
            for (var wy = Math.max(0, py0 - 2); wy <= Math.min(31, py0 + 2); wy++) for (var wx = Math.max(0, px0 - 2); wx <= Math.min(31, px0 + 2); wx++) { var w2 = wy * 32 + wx, va = la[w2], vb = lb[w2]; sa += va; sb += vb; saa += va * va; sbb += vb * vb; sab += va * vb; nw++; }
            var vA = saa / nw - (sa / nw) * (sa / nw), vB = sbb / nw - (sb / nw) * (sb / nw), cv = sab / nw - (sa / nw) * (sb / nw);
            if (vB >= 9 && vA >= 2 && cv / Math.sqrt(vA * vB) >= 0.8 && vA / vB >= 0.15 && vA / vB <= 6 && hi - lo <= 0.5) { m[p2] = 2; continue; } }
          else {   /* the plain tile's own colours, or one of them only darker, are floor */
            if (CM.set[a[o] << 16 | a[o + 1] << 8 | a[o + 2]]) continue;
            var sh = false; for (var ci = 0; ci < CM.list.length && !sh; ci++) { var cc = CM.list[ci], q0 = a[o] / Math.max(1, cc[0]), q1 = a[o + 1] / Math.max(1, cc[1]), q2 = a[o + 2] / Math.max(1, cc[2]), l2 = Math.min(q0, q1, q2), h2 = Math.max(q0, q1, q2);
              if (h2 <= 0.97 && l2 >= 0.6 && h2 - l2 <= 0.04) sh = true; }
            if (sh) continue; }
          m[p2] = 1; }
        /* soft pixels only count where they hang on a hard part of the thing (its dark edge, its shadow); tidy the two together */
        var soft = new Uint8Array(1024), any = new Uint8Array(1024); for (p2 = 0; p2 < 1024; p2++) { if (m[p2] === 2) { soft[p2] = 1; m[p2] = 0; } }
        clean(m, 12, 0); for (p2 = 0; p2 < 1024; p2++) any[p2] = m[p2] || soft[p2] ? 1 : 0; clean(any, 12, 1025);
        for (p2 = 0; p2 < 1024; p2++) { if (!any[p2]) { m[p2] = 0; soft[p2] = 0; } else if (!m[p2] && !soft[p2]) m[p2] = 1; }   /* a filled hole is the thing */
        /* the plain tile may itself be a thing on something plainer (bottles on a shelf, the shelf on the wall): the whole stack is the thing */
        var IB = depth < 3 ? info(best, depth + 1) : null, bgT = best;
        if (IB && IB.k === 'part') { for (p2 = 0; p2 < 1024; p2++) { if (IB.m[p2]) { m[p2] = 1; soft[p2] = 0; } else if (IB.s[p2] && !m[p2]) soft[p2] = 1; } bgT = IB.bg; }
        var c = 0; for (p2 = 0; p2 < 1024; p2++) c += m[p2];
        if (!open[bgT] && c > 870) c = 0;   /* a whole wall square drawn differently (lit by a torch) is the wall */
        /* the same wall or floor drawn a little differently is not a thing: its odd pixels are the plain tile's own colours, scattered about */
        var own = 0, inner = 0; for (p2 = 0; p2 < 1024; p2++) if (m[p2]) { if (CM.set[a[p2 * 4] << 16 | a[p2 * 4 + 1] << 8 | a[p2 * 4 + 2]]) own++;
          var px2 = p2 & 31, py2 = p2 >> 5; if (px2 > 0 && px2 < 31 && py2 > 0 && py2 < 31 && m[p2 - 1] && m[p2 + 1] && m[p2 - 32] && m[p2 + 32]) inner++; }
        if (R.dbg) R.dbg(T, best, bs, c, exact ? 1 : 0, own, inner);
        if (c >= 12 && (own > c * 0.9 || inner < c * 0.4)) c = 0;
        if (c >= 12) {
          var eL = 0, eR = 0, eT = 0, eB = 0; for (var k = 0; k < 32; k++) { eL += m[k * 32]; eR += m[k * 32 + 31]; eT += m[k]; eB += m[992 + k]; }
          var spans = (eL >= 24 && eR >= 24) || (eT >= 24 && eB >= 24);
          if (!(spans && cnt[T] >= thr)) return (INFO[T] = { k: 'part', bg: bgT, m: m, s: soft, c: c, e: eL + eR + eT + eB });   /* a strip the room is full of (a skirting board) is the room, not a thing */
        }
        return (INFO[T] = { k: 'plain' });
      }
      return (INFO[T] = { k: (cnt[T] >= thr && selfAdj[T]) || (freq[T] || 0) >= 50 ? 'plain' : cnt[T] >= thr ? 'maybe' : 'rare' });   /* used all over the place = the building itself */
    }
    var F = new Uint8Array(PW * PH), kind = new Array(N).fill(''), bg = new Int32Array(N).fill(-1);
    function put(n, m, bit) { var X = (n % W) * 32, Y = Math.floor(n / W) * 32; for (var y = 0; y < 32; y++) { var row = (Y + y) * PW + X; for (var x = 0; x < 32; x++) if (!m || m[y * 32 + x]) F[row + x] |= bit; } }
    var full = [], walk = [], wfull = [];
    for (n = 0; n < N; n++) {
      if (R.door(n)) continue;
      var v1 = L1[n]; if (v1) { var a1 = R.px(v1); if (a1) { var m1 = new Uint8Array(1024); for (i = 0; i < 1024; i++) m1[i] = a1[i * 4 + 3] >= 128 ? 1 : 0; put(n, m1, 2); } }
      var I = info(L0[n]);
      if (!R.blocked(n) && reach[n]) {   /* a square people walk over: a stool is a thing (drawn inside its square), the edge of a rug is not (runs off the square) */
        if (I.k === 'part') { if (I.e <= 16) { put(n, I.m, 1); put(n, I.s, 8); kind[n] = 'part'; bg[n] = I.bg; } else walk.push(n); }
        else if ((I.k === 'rare' || I.k === 'maybe') && !open[L0[n]]) wfull.push(n);
        continue; }
      if (I.k === 'part') { put(n, I.m, 1); put(n, I.s, 8); kind[n] = 'part'; bg[n] = I.bg; }
      else if ((I.k === 'rare' || I.k === 'maybe') && R.blocked(n) && !open[L0[n]]) full.push(n);   /* a wall square is out of reach but not blocked: never a whole-square piece */
    }
    /* colour of the pixel as drawn */
    function col(pi) { var X = pi % PW, Y = (pi - X) / PW, n2 = (Y >> 5) * W + (X >> 5), o = ((Y & 31) * 32 + (X & 31)) * 4, t1 = L1[n2] ? R.px(L1[n2]) : null;
      if (t1 && t1[o + 3] >= 128) return [t1[o], t1[o + 1], t1[o + 2]]; var t0 = R.px(L0[n2]); return t0 ? [t0[o], t0[o + 1], t0[o + 2]] : [0, 0, 0]; }
    function SIM(c1, c2) { return 24 + 0.12 * (c1[0] + c1[1] + c1[2] + c2[0] + c2[1] + c2[2]); }   /* dark pixels must be closer to count as the same */
    /* the shared edge of squares a and b (b = a + 1 or a + W): how many pixel pairs are drawn on a's side, and how many carry the colour on */
    function edge(a, b, mode, strict) { var horiz = b === a + 1, ax = (a % W) * 32, ay = Math.floor(a / W) * 32, t = 0, sim = 0;   /* mode 0: drawn on both sides; 1: on a's side; 2: on b's side */
      for (var k = 0; k < 32; k++) { var pa = horiz ? (ay + k) * PW + ax + 31 : (ay + 31) * PW + ax + k, pb = horiz ? pa + 1 : pa + PW;
        if (mode === 1 ? !(F[pa] & 7) : mode === 2 ? !(F[pb] & 7) : !((F[pa] & 7) && (F[pb] & 7))) continue;   /* mode 3 = 0, with a trial square's pixels (bit 4) counted */
        t++; var c1 = col(pa), c2 = col(pb); if (Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) + Math.abs(c1[2] - c2[2]) <= (strict ? SIM(c1, c2) : 120)) sim++; }
      return [t, sim]; }
    /* whole one-off squares join a thing that runs into them */
    var grew = true, isFull = {};
    while (grew) { grew = false;
      for (i = 0; i < full.length; i++) { n = full[i]; if (isFull[n]) continue; var X0 = n % W, Y0 = Math.floor(n / W), ok = false;
        var nbs = [[X0 > 0 ? n - 1 : -1, n - 1, n], [X0 < W - 1 ? n + 1 : -1, n, n + 1], [Y0 > 0 ? n - W : -1, n - W, n], [Y0 < H - 1 ? n + W : -1, n, n + W]];
        for (var k2 = 0; k2 < 4 && !ok; k2++) { if (nbs[k2][0] < 0) continue; var e = edge(nbs[k2][1], nbs[k2][2], nbs[k2][0] === nbs[k2][1] ? 1 : 2); if (e[0] >= 8 && e[1] >= e[0] * 0.5) ok = true; }
        if (ok) { isFull[n] = 1; put(n, null, 1); kind[n] = 'full'; grew = true; } }
      /* ...and a square that is a thing on a thing (a blanket fold on a bed) when the thing runs into it from two sides */
      for (n = 0; n < N; n++) { if (kind[n] !== 'part' || isFull[n] || info(L0[n]).c >= 300) continue; var X6 = n % W, Y6 = Math.floor(n / W), sides = 0;
        var nb6 = [[X6 > 0 ? n - 1 : -1, n - 1, n], [X6 < W - 1 ? n + 1 : -1, n, n + 1], [Y6 > 0 ? n - W : -1, n - W, n], [Y6 < H - 1 ? n + W : -1, n, n + W]];
        for (var k6 = 0; k6 < 4; k6++) { if (nb6[k6][0] < 0) continue; var e6 = edge(nb6[k6][1], nb6[k6][2], nb6[k6][0] === nb6[k6][1] ? 1 : 2); if (e6[0] >= 16 && e6[1] >= e6[0] * 0.6) sides++; }
        if (sides >= 2) { isFull[n] = 1; put(n, null, 1); kind[n] = 'full'; bg[n] = -1; grew = true; } }
      /* ...a walked-over one-off square too, when a thing clearly carries on into it (the middle of an inn bed) */
      for (i = 0; i < wfull.length; i++) { n = wfull[i]; if (isFull[n]) continue; var X5 = n % W, Y5 = Math.floor(n / W), ok5 = false;
        var nb5 = [[X5 > 0 ? n - 1 : -1, n - 1, n], [X5 < W - 1 ? n + 1 : -1, n, n + 1], [Y5 > 0 ? n - W : -1, n - W, n], [Y5 < H - 1 ? n + W : -1, n, n + W]];
        for (var k5 = 0; k5 < 4 && !ok5; k5++) { if (nb5[k5][0] < 0) continue; var e5 = edge(nb5[k5][1], nb5[k5][2], nb5[k5][0] === nb5[k5][1] ? 1 : 2); if (e5[0] >= 16 && e5[1] >= e5[0] * 0.6) ok5 = true; }
        if (ok5) { isFull[n] = 1; put(n, null, 1); kind[n] = 'full'; grew = true; } }
      /* ...and so do walked-over squares that carry a thing on (the legs under a table top) */
      for (i = 0; i < walk.length; i++) { n = walk[i]; if (kind[n]) continue; var IW = info(L0[n]), XW = n % W, YW = Math.floor(n / W), okW = false;
        var nbW = [[XW > 0 ? n - 1 : -1, n - 1, n], [XW < W - 1 ? n + 1 : -1, n, n + 1], [YW > 0 ? n - W : -1, n - W, n], [YW < H - 1 ? n + W : -1, n, n + W]];
        put(n, IW.m, 4);
        for (var k3 = 0; k3 < 4 && !okW; k3++) { if (nbW[k3][0] < 0 || !kind[nbW[k3][0]]) continue; var e3 = edge(nbW[k3][1], nbW[k3][2], 3); if (e3[0] >= 6 && e3[1] >= e3[0] * 0.5) okW = true; }
        var XP = XW * 32, YP = YW * 32; for (var yy = 0; yy < 32; yy++) for (var xx = 0; xx < 32; xx++) { var pp = (YP + yy) * PW + XP + xx; if (F[pp] & 4) F[pp] = (F[pp] & 3) | (okW ? 1 : 0); }
        if (okW) { put(n, IW.s, 8); kind[n] = 'part'; bg[n] = IW.bg; grew = true; } }
    }
    /* which edges between squares let pixels join */
    var openH = new Uint8Array(N), openV = new Uint8Array(N);
    for (n = 0; n < N; n++) {
      if (n % W < W - 1) { var eh = edge(n, n + 1, 0, !(kind[n] === 'full' && kind[n + 1] === 'full')); if (eh[0] >= 1 && eh[1] >= eh[0] * 0.5) openH[n] = 1; }
      if (n + W < N) { var ev = edge(n, n + W, 0, !(kind[n] === 'full' && kind[n + W] === 'full')); if (R.edbg) R.edbg(n, ev, edge(n, n + W, 0, false)); if (ev[0] >= 1 && ev[1] >= ev[0] * 0.5) openV[n] = 1; }
    }
    var lab = new Int32Array(PW * PH), comps = [null], st = new Int32Array(PW * PH), sp;
    for (i = 0; i < PW * PH; i++) {
      if (!(F[i] & 3) || lab[i]) continue; var id = comps.length, c = { id: id, n: 0, x0: PW, y0: PH, x1: 0, y1: 0 }; comps.push(c); sp = 0; st[sp++] = i; lab[i] = id;
      while (sp) { var p = st[--sp], x = p % PW, y = (p - x) / PW, sq = (y >> 5) * W + (x >> 5); c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
        if (x > 0 && (F[p - 1] & 3) && !lab[p - 1] && ((x & 31) !== 0 || openH[sq - 1])) { lab[p - 1] = id; st[sp++] = p - 1; }
        if (x < PW - 1 && (F[p + 1] & 3) && !lab[p + 1] && ((x & 31) !== 31 || openH[sq])) { lab[p + 1] = id; st[sp++] = p + 1; }
        if (y > 0 && (F[p - PW] & 3) && !lab[p - PW] && ((y & 31) !== 0 || openV[sq - W])) { lab[p - PW] = id; st[sp++] = p - PW; }
        if (y < PH - 1 && (F[p + PW] & 3) && !lab[p + PW] && ((y & 31) !== 31 || openV[sq])) { lab[p + PW] = id; st[sp++] = p + PW; } }
    }
    /* soft pixels go to the thing they hang on (within 10 pixels); the rest is just shade on the floor or light on the wall */
    var q1 = [], q2, dist; for (i = 0; i < PW * PH; i++) if (lab[i]) { var xq = i % PW; if ((xq > 0 && (F[i - 1] & 8) && !lab[i - 1]) || (xq < PW - 1 && (F[i + 1] & 8) && !lab[i + 1]) || (i >= PW && (F[i - PW] & 8) && !lab[i - PW]) || (i + PW < PW * PH && (F[i + PW] & 8) && !lab[i + PW])) q1.push(i); }
    for (dist = 0; dist < 10 && q1.length; dist++) { q2 = [];
      for (var qi = 0; qi < q1.length; qi++) { var pq = q1[qi], xx2 = pq % PW, idq = lab[pq], cq = comps[idq], nbq = [xx2 > 0 ? pq - 1 : -1, xx2 < PW - 1 ? pq + 1 : -1, pq - PW, pq + PW];
        for (var kq = 0; kq < 4; kq++) { var t = nbq[kq]; if (t < 0 || t >= PW * PH || lab[t] || !(F[t] & 8)) continue; lab[t] = idq; F[t] |= 1; q2.push(t); cq.n++;
          var tx = t % PW, ty = (t - tx) / PW; if (tx < cq.x0) cq.x0 = tx; if (tx > cq.x1) cq.x1 = tx; if (ty < cq.y0) cq.y0 = ty; if (ty > cq.y1) cq.y1 = ty; } }
      q1 = q2; }
    for (i = 0; i < PW * PH; i++) { if (F[i] & 8) F[i] &= 3; if (!lab[i]) F[i] = 0; }
    return { w: W, h: H, F: F, lab: lab, comps: comps, kind: kind, bg: bg, reach: reach };
  }
  /* the squares of a selection of pixels: sel(pixelIndex) -> true/false, looked at inside the pixel box x0..x1, y0..y1.
     returns { x0, y0, w, h (squares), sq: { n: { m0, m1 (Uint8Array(1024) or null), c0, c1 (pixels taken), t0, t1 (pixels drawn in the square) } } } */
  function take(Sc, sel, x0, y0, x1, y1) {
    var PW = Sc.w * 32, sq = {}, sx0 = Sc.w, sy0 = Sc.h, sx1 = -1, sy1 = -1;
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var p = y * PW + x, f = Sc.F[p]; if (!f || !sel(p)) continue;
      var X = x >> 5, Y = y >> 5, n = Y * Sc.w + X, s = sq[n] || (sq[n] = { m0: null, m1: null, c0: 0, c1: 0, t0: 0, t1: 0 }), k = (y & 31) * 32 + (x & 31);
      if (f & 1) { (s.m0 = s.m0 || new Uint8Array(1024))[k] = 1; s.c0++; } if (f & 2) { (s.m1 = s.m1 || new Uint8Array(1024))[k] = 1; s.c1++; }
      if (X < sx0) sx0 = X; if (X > sx1) sx1 = X; if (Y < sy0) sy0 = Y; if (Y > sy1) sy1 = Y; }
    Object.keys(sq).forEach(function (n) { n = +n; var s = sq[n], X = (n % Sc.w) * 32, Y = Math.floor(n / Sc.w) * 32;
      for (var yy = 0; yy < 32; yy++) for (var xx = 0; xx < 32; xx++) { var f = Sc.F[(Y + yy) * PW + X + xx]; if (f & 1) s.t0++; if (f & 2) s.t1++; } });
    return sx1 < 0 ? null : { x0: sx0, y0: sy0, w: sx1 - sx0 + 1, h: sy1 - sy0 + 1, sq: sq };
  }
  /* ---------- the same finder done by the PC program itself (src/pieces.cpp); tests/pieces.js checks that every value is the same ---------- */
  function scanFast(R) {
    var i, N = R.w * R.h, at = new Int32Array(1024).fill(-1), fr = new Int32Array(1024), op = new Uint8Array(1024), pics = [], bl = new Uint8Array(N), dr = new Uint8Array(N), KIND = ['', 'part', 'full'];
    if (!R.freq || !R.open || R.dbg || R.edbg) return scan(R);
    function want(v) { if (v && at[v] < 0) { var p = R.px(v); if (p) { at[v] = pics.length; pics.push(p); } } }
    Object.keys(R.freq).forEach(function (v) { fr[v] = R.freq[v]; want(+v); }); Object.keys(R.open).forEach(function (v) { op[v] = R.open[v] ? 1 : 0; });
    for (i = 0; i < N; i++) { want(R.L0[i]); want(R.L1[i]); bl[i] = R.blocked(i) ? 1 : 0; dr[i] = R.door(i) ? 1 : 0; }
    var all = new Uint8Array(pics.length * 4096 + 1); pics.forEach(function (p, k) { all.set(p, k * 4096); });
    var o = H.scan(R.w, R.h, Uint16Array.from(R.L0), Uint16Array.from(R.L1), at, fr, all, op, bl, dr); if (!o) return scan(R);
    var w4 = function (b) { return new Int32Array(b.buffer, b.byteOffset, b.length >> 2); }, c5 = w4(o[5]), comps = [null];
    for (i = 1; i * 5 < c5.length; i++) comps.push({ id: i, n: c5[i * 5], x0: c5[i * 5 + 1], y0: c5[i * 5 + 2], x1: c5[i * 5 + 3], y1: c5[i * 5 + 4] });
    return { w: R.w, h: R.h, F: o[0], lab: w4(o[3]), comps: comps, kind: Array.prototype.map.call(o[1], function (k) { return KIND[k]; }), bg: w4(o[4]), reach: o[2] };
  }
  return { scan: scanFast, scanJs: scan, take: take, hex: hex, unhex: unhex, clean: clean };
})();
if (typeof module !== 'undefined') module.exports = FF4PIECES;
/* Start screen pictures (v0.9.48). They all live in data/title.lzs: a container of TIM2 pictures, most packed as 'LZTX' + LZSS.
   A new picture keeps the old one's TIM2 header, size and colour depth (8-bit = 256 colours, 4-bit = 16); only the pixels and the
   palette change. Alpha in the file is 0..128. Pixels are stored in the PSP's blocks: 16x8 (8-bit) or 32x8 (4-bit). */
var FF4TITLE = (function () {
  var FILE = 'data/title.lzs';
  function u16(c, o) { return c[o] | (c[o + 1] << 8); }
  function u32(c, o) { return (c[o] | (c[o + 1] << 8) | (c[o + 2] << 16) | (c[o + 3] << 24)) >>> 0; }
  function p32(c, o, v) { c[o] = v & 255; c[o + 1] = (v >>> 8) & 255; c[o + 2] = (v >>> 16) & 255; c[o + 3] = (v >>> 24) & 255; }
  function isLztx(c, o) { return c[o] === 0x4C && c[o + 1] === 0x5A && c[o + 2] === 0x54 && c[o + 3] === 0x58; }
  function timOf(c, e) { return isLztx(c, e.off) ? FF4.lzssDecode(c.subarray(e.off + 4, e.off + e.size)) : c.slice(e.off, e.off + e.size); }
  /* reduce RGBA (alpha 0..255) to at most n colours: [palette (n*4, alpha 0..255), index per pixel]. Median cut; see-through pixels share one entry. */
  function quantize(rgba, n) {
    var N = rgba.length >> 2, key = new Uint32Array(N), seen = {}, list = [], i;
    for (i = 0; i < N; i++) { var a = rgba[i * 4 + 3], k = a < 2 ? 0 : ((rgba[i * 4] << 24) | (rgba[i * 4 + 1] << 16) | (rgba[i * 4 + 2] << 8) | a) >>> 0; key[i] = k; var s = seen[k]; if (s) s.n++; else { s = seen[k] = { k: k, n: 1, c: a < 2 ? [0, 0, 0, 0] : [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2], a] }; list.push(s); } }
    var boxes = [list];
    while (boxes.length < n) {
      var bi = -1, bs = 0, bch = 0;
      boxes.forEach(function (b, j) { if (b.length < 2) return; for (var ch = 0; ch < 4; ch++) { var lo = 255, hi = 0; b.forEach(function (q) { if (q.c[ch] < lo) lo = q.c[ch]; if (q.c[ch] > hi) hi = q.c[ch]; }); var w = 0; b.forEach(function (q) { w += q.n; }); var sc = (hi - lo) * Math.sqrt(w) * (ch === 3 ? 1.5 : 1); if (sc > bs) { bs = sc; bi = j; bch = ch; } } });
      if (bi < 0) break;
      var B = boxes[bi].slice().sort(function (p, q) { return p.c[bch] - q.c[bch]; }), tot = 0, half = 0, cut = 1; B.forEach(function (q) { tot += q.n; });
      for (var m = 0; m < B.length - 1; m++) { half += B[m].n; if (half >= tot / 2) { cut = m + 1; break; } cut = m + 1; }
      boxes.splice(bi, 1, B.slice(0, cut), B.slice(cut));
    }
    var pal = new Uint8Array(n * 4), map = {};
    boxes.forEach(function (b, j) { var t = [0, 0, 0, 0], w = 0; b.forEach(function (q) { w += q.n; for (var ch = 0; ch < 4; ch++) t[ch] += q.c[ch] * q.n; }); for (var ch = 0; ch < 4; ch++) pal[j * 4 + ch] = w ? Math.round(t[ch] / w) : 0; b.forEach(function (q) { map[q.k] = j; }); });
    var idx = new Uint8Array(N); for (i = 0; i < N; i++) idx[i] = map[key[i]];
    return { pal: pal, idx: idx };
  }
  /* a container entry's bytes with a new picture in it (rgba must be the picture's own width x height) */
  function encode(c, e, rgba) {
    var t = timOf(c, e).slice(), p = 16, clut = u32(t, p + 4), img = u32(t, p + 8), hsz = u16(t, p + 12), it = t[p + 19], w = u16(t, p + 20), h = u16(t, p + 22);
    if ((it !== 5 && it !== 4) || rgba.length !== w * h * 4) throw new Error('picture ' + e.name + ' has a form this tool does not write');
    var four = it === 4, n = Math.min(four ? 16 : 256, clut >> 2), Q = quantize(rgba, n), px = p + hsz, pal = px + img, per = four ? w / 32 : w / 16, x, y;
    for (var z = 0; z < img; z++) t[px + z] = 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var ix = Q.idx[y * w + x];
      if (four) { var nb = ((y >> 3) * per + (x >> 5)) * 256 + (y & 7) * 32 + (x & 31); t[px + (nb >> 1)] |= nb & 1 ? ix << 4 : ix; }
      else t[px + ((y >> 3) * per + (x >> 4)) * 128 + (y & 7) * 16 + (x & 15)] = ix; }
    for (var k = 0; k < n; k++) { t[pal + k * 4] = Q.pal[k * 4]; t[pal + k * 4 + 1] = Q.pal[k * 4 + 1]; t[pal + k * 4 + 2] = Q.pal[k * 4 + 2]; t[pal + k * 4 + 3] = Math.min(128, Math.round(Q.pal[k * 4 + 3] / 255 * 128)); }
    if (!isLztx(c, e.off)) return t;
    var z2 = FF4.lzssEncode(t), out = new Uint8Array(4 + z2.length); out[0] = 0x4C; out[1] = 0x5A; out[2] = 0x54; out[3] = 0x58; out.set(z2, 4); return out;
  }
  /* the container with some entries replaced ({name: bytes}); every file stays 32-aligned, the directory keeps its order */
  function rebuild(c, repl) {
    var E = FF4.entries(c), n = E.length, parts = [], pos = n * 64, low = {};
    Object.keys(repl).forEach(function (k) { low[k.toLowerCase()] = repl[k]; });
    E.forEach(function (e) { var b = low[e.name.toLowerCase()] || c.subarray(e.off, e.off + e.size); pos = (pos + 31) & ~31; parts.push([pos, b]); pos += b.length; });
    var out = new Uint8Array((pos + 31) & ~31); out.set(c.subarray(0, n * 64));
    parts.forEach(function (q, k) { out.set(q[1], q[0]); p32(out, 64 * k + 4, q[0]); p32(out, 64 * k + 8, q[1].length); });
    return out;
  }
  


  var SAFE0 = 45, SAFE1 = 467;    
  function fitSafe(rgba, w, h) {
    var b = bbox({ w: w, h: h, rgba: rgba }); if (!b || w !== 512 || (b[0] >= SAFE0 && b[2] <= SAFE1)) return rgba;
    var bw = b[2] - b[0] + 1, bh = b[3] - b[1] + 1, k = Math.min((SAFE1 - SAFE0 + 1) / bw, 1), nw = Math.max(1, Math.round(bw * k)), nh = Math.max(1, Math.round(bh * k));
    var ox = Math.round((w - nw) / 2), oy = Math.round(b[1] + (bh - nh) / 2), out = new Uint8ClampedArray(w * h * 4);
    for (var y = 0; y < nh; y++) for (var x = 0; x < nw; x++) {
      var sx0 = b[0] + x / k, sx1 = b[0] + (x + 1) / k, sy0 = b[1] + y / k, sy1 = b[1] + (y + 1) / k, r = 0, g = 0, bl = 0, a = 0, wt = 0;
      for (var sy = Math.floor(sy0); sy < Math.ceil(sy1); sy++) for (var sx = Math.floor(sx0); sx < Math.ceil(sx1); sx++) {
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; var cw = (Math.min(sx + 1, sx1) - Math.max(sx, sx0)) * (Math.min(sy + 1, sy1) - Math.max(sy, sy0)); if (cw <= 0) continue;
        var p = (sy * w + sx) * 4, al = rgba[p + 3] * cw; r += rgba[p] * al; g += rgba[p + 1] * al; bl += rgba[p + 2] * al; a += al; wt += cw; }
      var t = ((oy + y) * w + ox + x) * 4; if (oy + y < 0 || oy + y >= h || !a) continue; out[t] = r / a; out[t + 1] = g / a; out[t + 2] = bl / a; out[t + 3] = a / wt; }
    return out;
  }
  /* bounding box of what is drawn (alpha > 0): [x0, y0, x1, y1] or null */
  function bbox(pic) { var x0 = pic.w, y0 = pic.h, x1 = -1, y1 = -1; for (var y = 0; y < pic.h; y++) for (var x = 0; x < pic.w; x++) if (pic.rgba[(y * pic.w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1, y1]; }
  

  var KENRI = 'titleffivcc_kenri.tm2', KENRI_PNG = 'data:image/png;base64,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';
  return { FILE: FILE, encode: encode, rebuild: rebuild, quantize: quantize, bbox: bbox, fitSafe: fitSafe, SAFE0: SAFE0, SAFE1: SAFE1, timOf: timOf, KENRI: KENRI, KENRI_PNG: KENRI_PNG };
})();
if (typeof module !== 'undefined') module.exports = FF4TITLE;

var FF4_CHESTS = [2591768,0,3,288,17,96,13,1392,4,12,14,64,21,720,10,688,27,48,13,80,4,144,32,80,10,464,22,1056,22,16,4,32,8,720,8,160,8,160,2,800,5,80,4,800,19,524,6,24,3,60,8,12,7,304,24,96,6,112,1,24,4,544,7,1312,4,96,3,176,12,24,8,512,1,160,7,336,3,304,6,176,1,5984,104];
/* ---------- Randomizer (S.st.rz, v0.15.0) ----------
   rz = { on, seed, lvl ('1' Mild .. '4' Chaos), o: which parts roll, base: the preset the rolls started from }.
   Everything is rolled when the game is saved, from the seed: same seed + same switches = same game. Each part has its own stream
   (seed + part), so switching one part never changes another part's rolls. The rolls go into a COPY of the settings, in the fields
   the editors use (chest, shop, item, spell, hero), so the normal build writes them. Only the monster numbers need a write of their
   own (rzMon -> FF4MON.fightEdits, the table FF4 fights with). Nothing rolled is ever kept.
   What stays as it is, and why:
   - key items in chests (Rat Tail), chests and shops the player set by hand, chests the player removed, Interlude's own chests
     (FF4_CHESTS = the 485 chests and hidden items on FF4 maps, chest numbers below 2100)
   - Potion, Phoenix Down, Tent, Gysahl Greens and the Member's Writ in every shop that sells them
   - Toroia's gear shops never sell metal (v0.16.1), and a bow in a shop stays some bow
   - bosses and story fights: only monsters 0-159 roll, and none that a script starts a fight with (commands 0x7f and 0x80; 0x7f was missed until v0.16.0). The two opening
     fights use their own copies (208, 209).
   - which monsters you meet: the game loads monster pictures place by place, so a monster from elsewhere has no picture there. */
var FF4RZ = (function () {
  var PARTS = ['chests', 'shops', 'prices', 'gear', 'mp', 'magic', 'heroes', 'mons', 'loot', 'who'];   /* new parts go at the end (share codes) */
  var RANGE = {   /* percent, lowest and highest, Mild .. Chaos */
    prices: [[75, 150], [50, 200], [34, 300], [10, 500]], gear: [[80, 125], [67, 150], [50, 200], [25, 300]], mp: [[80, 125], [60, 170], [50, 200], [25, 300]],
    magic: [[80, 125], [67, 150], [50, 200], [25, 300]], hp: [[80, 125], [67, 150], [50, 200], [34, 300]], atk: [[90, 110], [80, 125], [70, 150], [50, 200]], loot: [[75, 150], [50, 200], [34, 300], [25, 500]] };
  var SPELLS = [11, 14, 15, 16, 17, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 47, 48, 64, 65, 66, 67, 68];   /* the ones whose strength is damage or healing */
  var STAPLES = [206, 212, 226, 235, 236], MONTOP = 160, BIG = 65000;
  function fresh() { var o = {}; PARTS.forEach(function (k) { o[k] = k === 'chests' || k === 'shops'; }); return { on: false, seed: '', lvl: '2', o: o }; }
  function rng(seed, part) {
    var h = 2166136261 >>> 0, t = String(seed) + '|' + part;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    var a = h;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* a factor between the two ends, as likely to go down as up */
  function factor(r, kind, L) { var g = RANGE[kind][L - 1], lo = Math.log(g[0] / 100), hi = Math.log(g[1] / 100); return Math.exp(lo + (hi - lo) * r()); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v))); }
  function nice(v) { var s = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 50 : 500; return Math.max(5, Math.round(v / s) * s); }
  function u16(e, o) { return e[o] | (e[o + 1] << 8); }
  function u32(e, o) { return (e[o] | (e[o + 1] << 8) | (e[o + 2] << 16) | (e[o + 3] << 24)) >>> 0; }
  /* what sort of thing an item is: rolls only swap like for like where that matters */
  function sort(D, id) {
    if (id === 0xffff) return 'gil';
    if (id > 313) return id === 322 ? 'heal' : null;
    var it = D.item(id), c = it.cat;
    if (D.equip(id) && c >= 1 && c <= 22) return c === 17 ? 'arrows' : c === 10 ? 'throw' : c >= 19 ? 'armor' : 'weapon';
    if (it.type & 0x80) return null;                                 /* key items */
    if (id >= 206 && id <= 227) return 'heal';
    if (id >= 176 && id <= 205 && id !== 200 && id !== 202) return 'battle';
    if (id >= 228 && id <= 235 || id === 237) return 'other';
    return null;
  }
  /* FF4_CHESTS = [first place, then for each run: bytes skipped, how many 12-byte entries] */
  function places(L) { var out = [], at = L[0]; for (var i = 1; i < L.length; i += 2) { at += L[i]; for (var k = 0; k < L[i + 1]; k++) { out.push(at); at += 12; } } return out; }
  function chestList(c) {   /* every chest and hidden item on an FF4 map: [{ id, item, gil }] */
    var e = c.w.elf; return places(c.spots).map(function (o) { return { id: 'tr:' + o, item: u16(e, o + 2), gil: u32(e, o + 4) }; });
  }
  function rollChests(c, st, L, r) {
    var own = st.chest || {}, gone = st.delchest || {}, D = c.D;
    var T = chestList(c).filter(function (t) { return !own[t.id] && !gone[t.id] && sort(D, t.item); });
    var got;
    if (L <= 2) {   /* the game's own treasure in other chests: nothing is lost. Mild: the same sort of thing only */
      got = T.map(function (t) { return t; });
      var groups = {}; T.forEach(function (t, i) { var k = L === 1 ? sort(D, t.item) : 'all'; (groups[k] = groups[k] || []).push(i); });
      Object.keys(groups).sort().forEach(function (k) { var at = groups[k], mix = shuffle(r, at); at.forEach(function (i, n) { got[i] = T[mix[n]]; }); });
    } else {
      var pool = { gear: [], heal: [], battle: [] }, gils = T.filter(function (t) { return t.item === 0xffff; }).map(function (t) { return t.gil; });
      c.I.ids().forEach(function (id) {
        if (id > 313 || c.I.isSpare(id) || id === 25 || id === 49 || id === 56 || id === 62 || id === 313 || (L === 3 && id >= 252)) return;
        var s = sort(D, id); if (!s) return; pool[s === 'heal' || s === 'battle' ? s : s === 'other' ? 'battle' : 'gear'].push(id); });
      pool.heal.push(322);
      got = T.map(function () { var x = r(), y = r(); if (x < 0.08 && gils.length) return { item: 0xffff, gil: gils[Math.floor(y * gils.length)] };
        var a = x < 0.45 ? pool.gear : x < 0.8 ? pool.heal : pool.battle; return { item: a[Math.floor(y * a.length)], gil: 0 }; });
    }
    st.chest = Object.assign({}, own);
    T.forEach(function (t, i) { var g = got[i], it = st.opts && st.opts.ff2heal ? c.I.ff2HealItem(g.item) : g.item;
      if (it === t.item && (it !== 0xffff || g.gil === t.gil)) return; st.chest[t.id] = { item: it, gil: it === 0xffff ? g.gil : 0 }; });
  }
  /* Toroia's two gear shops (19 weapons, 20 armor) sell no metal in the game, because metal gear locks up in the Dark Elf's cave next
     door. Rolled ones keep to that: no metal, and something the party there (Cecil, Tellah, Yang, Cid) can wear. */
  var NOMETAL = { 19: 1, 20: 1 }, CAVEPARTY = 1 << 12 | 1 << 5 | 1 << 7 | 1 << 4;
  function shopFits(D, k, id) { if (!NOMETAL[k]) return true; var q = D.equip(id), f = D.fx(id); return !!q && !!f && !(f.flags & 0x200) && !!(q.who & CAVEPARTY); }
  function rollShops(c, st, L, r) {
    var D = c.D, own = st.shop || {}, S = c.w.shops(), pool = {}, price = function (id) { return D.item(id).price; };
    function put(id) { var s = sort(D, id); if (!s || price(id) <= 10 && id !== 84 || STAPLES.indexOf(id) >= 0) return; pool[s] = pool[s] || []; if (pool[s].indexOf(id) < 0) pool[s].push(id); }
    S.forEach(function (s) { s.items.forEach(put); });
    if (L >= 2) c.I.ids().forEach(function (id) { if (id < 252 && sort(D, id) === 'battle') put(id); });
    if (L >= 3) c.I.ids().forEach(function (id) { if (id > 311 || c.I.isSpare(id) || id === 62 || (L === 3 && (id >= 252 || id >= 223 && id <= 225))) return; put(id); });
    Object.keys(pool).forEach(function (k) { pool[k].sort(function (a, b) { return a - b; }); });
    var near = [0, 2.5, 5, 1e9, 1e9][L];   /* Mild and Medium: about as expensive as what was there */
    st.shop = Object.assign({}, own);
    S.forEach(function (s, k) {
      if (own[k]) return; var used = {}, fixed = {}; s.items.forEach(function (id) { if (STAPLES.indexOf(id) >= 0 || !sort(D, id)) used[id] = fixed[id] = 1; });
      var list = s.items.map(function (id) {
        var x = r(); if (fixed[id]) return id;
        var so = sort(D, id), from = so === 'battle' || so === 'other' || (so === 'heal' && L >= 2) ? (pool.heal || []).concat(pool.battle || [], pool.other || []) : pool[so] || [], p = price(id);
        var bow = D.cat(id) === 16;   /* a shop that sells arrows keeps a bow to shoot them with */
        var A = from.filter(function (y) { return !used[y] && price(y) <= p * near && price(y) * near >= p && (!bow || D.cat(y) === 16) && shopFits(D, k, y); });
        var got = A.length ? A[Math.floor(x * A.length)] : null;
        if (got === null) got = used[id] ? s.items.filter(function (y) { return !used[y] && sort(D, y) === so && (!bow || D.cat(y) === 16); })[0] || s.items.filter(function (y) { return !used[y] && sort(D, y) === so; })[0] : id;   /* nothing fits: one of the shop's own */
        used[got] = 1; return got; });
      if (list.join() !== s.items.join()) st.shop[k] = list;
    });
  }
  function eachItem(c, st, fn) { c.I.ids().forEach(function (id) { if (id > 324 || c.I.isSpare(id)) return; fn(id, (st.item || {})[id] || {}); }); }
  function setItem(st, id, k, v) { st.item = st.item || {}; st.item[id] = Object.assign({}, st.item[id]); st.item[id][k] = v; }
  function rollPrices(c, st, L, r) {
    eachItem(c, st, function (id, cur) {
      var f = factor(r, 'prices', L), it = c.D.item(id), p = cur.price !== undefined ? cur.price : it.price; if (!p || !sort(c.D, id)) return;
      if (st.opts && st.opts.ff2heal && id >= 213 && id <= 220) return;   /* they are all the one Heal item then, with its own price */
      setItem(st, id, 'price', Math.min(650000, nice(p * f))); });
  }
  function rollGear(c, st, L, r) {
    var most = {}; eachItem(c, st, function (id) { var q = c.D.equip(id), k = c.D.cat(id); if (q && k >= 19) most[k] = Math.max(most[k] || 0, q.power); });
    eachItem(c, st, function (id, cur) {
      var f = factor(r, 'gear', L), q = c.D.equip(id), k = c.D.cat(id); if (!q || id === 62 || !(k >= 1 && k <= 22)) return;
      var p = cur.power !== undefined ? cur.power : q.power; if (!p) return;
      setItem(st, id, 'power', clamp(p * f, 1, k >= 19 ? Math.max(p, most[k]) : 255)); });
  }
  function setSpell(st, s, k, v) { st.spell = st.spell || {}; st.spell[s] = Object.assign({}, st.spell[s]); st.spell[s][k] = v; }
  function rollMp(c, st, L, r) {
    for (var s = 1; s < 76; s++) { var f = factor(r, 'mp', L), cur = (st.spell || {})[s] || {}, v = cur.mp !== undefined ? cur.mp : c.D.spell(s).mp; if (v) setSpell(st, s, 'mp', clamp(v * f, 1, 99)); }
  }
  function rollMagic(c, st, L, r) {
    SPELLS.forEach(function (s) { var f = factor(r, 'magic', L), cur = (st.spell || {})[s] || {}, v = cur.power !== undefined ? cur.power : c.D.spell(s).power; if (v) setSpell(st, s, 'power', clamp(v * f, 1, 255)); });
  }
  /* a hero's five stats trade places, for the start and for every level-up, so they grow like someone else. Both Cecils trade the same. */
  function heroPlan(L, r) {
    var out = {};
    for (var t = 0; t <= 12; t++) {
      var p = [0, 1, 2, 3, 4], a = Math.floor(r() * 5), b = (a + 1 + Math.floor(r() * 4)) % 5, full = shuffle(r, p), body = shuffle(r, [0, 1, 2]), flip = r() < 0.5;
      if (L === 1) { p[a] = b; p[b] = a; } else if (L === 2) p = body.concat(flip ? [4, 3] : [3, 4]); else p = full;
      out[t] = p;
    }
    out[9] = out[0]; out[16] = out[0].slice(); return out;
  }
  function rollHeroes(c, st, L, r) {
    var H = c.H, e = c.w.elf, plan = heroPlan(L, r), hs = st.hero = st.hero || {}, lv1 = !!hs.lv1, gz = !!hs.golbez;
    ['start', 'cmd', 'grow', 'learn'].forEach(function (k) { hs[k] = hs[k] || {}; });
    var mix = function (p, v) { return p.map(function (j) { return v[j]; }); };
    Object.keys(plan).forEach(function (t) { t = +t; if (t === 16 && !gz) return;
      hs.grow[t] = hs.grow[t] || {};
      H.growth(e, t, lv1).forEach(function (row) { var ed = hs.grow[t][row.lv] = Object.assign({}, hs.grow[t][row.lv]); ed.st = mix(plan[t], ed.st || row.st); }); });
    for (var k = 0; k <= 14; k++) { if (k === 14 && !gz) continue; var s = H.start(e, k, gz, lv1), ed = hs.start[k] = Object.assign({}, hs.start[k]); ed.st = mix(plan[k === 14 ? 16 : H.GJOB[k]], ed.st || s.st); }
  }
  /* monsters a script starts a fight with: story fights, left alone */
  function storyMons(c) {
    if (c.w._story) return c.w._story;
    var w = c.w, e = w.elf, fights = {}, out = {}, U = c.M.used(w);
    for (var s = 0; s < w.scr.n; s++) { var d = w.scr.get(s), p = 0, n = 0;
      while (d && p + 1 < d.length && n++ < 20000) { var o = u16(d, p); if (o === 0xffff) { p += 2; continue; } if (o >= 0x11c) break; if (o === 0x7f || o === 0x80) fights[u16(d, p + 2)] = 1; p += e[w.v(0x28D578 + o)] + 1; } }
    Object.keys(U.battles).forEach(function (m) { if (U.battles[m].some(function (i) { return fights[i]; })) out[m] = 1; });
    return (w._story = out);
  }
  function monIds(c) { var st = storyMons(c), u = c.M.used(c.w).count; return c.mons.filter(function (m) { return m.id < MONTOP && u[m.id] && !st[m.id]; }); }
  function rollMons(c, st, L, r) {
    st.rzMon = st.rzMon || {};
    monIds(c).forEach(function (m) { var a = factor(r, 'hp', L), b = factor(r, 'atk', L), x = st.rzMon[m.id] = st.rzMon[m.id] || {}; x.hp = clamp(m.hp * a, 1, BIG); x.atk = clamp(m.atk * b, 1, 255); });
  }
  function rollLoot(c, st, L, r) {
    st.rzMon = st.rzMon || {};
    monIds(c).forEach(function (m) { var a = factor(r, 'loot', L), b = factor(r, 'loot', L), x = st.rzMon[m.id] = st.rzMon[m.id] || {}; if (m.exp) x.exp = clamp(m.exp * a, 1, BIG); if (m.gil) x.gil = clamp(m.gil * b, 1, BIG); });
  }
  var ROLL = { chests: rollChests, shops: rollShops, prices: rollPrices, gear: rollGear, mp: rollMp, magic: rollMagic, heroes: rollHeroes, mons: rollMons, loot: rollLoot };
  /* c = { w: World, D: FF4ITEMS.Data, I: FF4ITEMS, H: FF4HEROES, M: FF4MON, mons: FF4MON.fight(program, parsed monster.dat), spots: chest places } */
  function roll(c, st0) {
    var st = JSON.parse(JSON.stringify(st0)), z = st.rz || fresh(), L = Math.max(1, Math.min(4, +z.lvl || 2)), seed = z.seed || 'FINALFANTASY';
    PARTS.forEach(function (k) { if (z.o && z.o[k] && ROLL[k]) ROLL[k](c, st, L, rng(seed, k)); });
    st.rz = { on: false }; return st;
  }
  return { PARTS: PARTS, RANGE: RANGE, fresh: fresh, rng: rng, roll: roll, chestList: chestList, heroPlan: heroPlan, monIds: monIds, sort: sort };
})();
if (typeof module !== 'undefined') module.exports = FF4RZ;
