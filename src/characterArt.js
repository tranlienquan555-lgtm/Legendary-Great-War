const HERO_DESIGNS = Object.freeze({
  ignar: { accent: "#ffd27a", hair: "#241b25", armor: "#672e2b", weapon: "greatsword", mantle: "cape", crest: "flame", trim: "#e9b65d" },
  voltar: { accent: "#fff0a0", hair: "#d7dce9", armor: "#34445f", weapon: "twinblade", mantle: "scarf", crest: "bolt", trim: "#b9d7ff" },
  frostia: { accent: "#d7f7ff", hair: "#b9e8f3", armor: "#3c718b", weapon: "staff", mantle: "icecloak", crest: "crystal", trim: "#b9f4ff" },
  morthex: { accent: "#d8b4ff", hair: "#21172d", armor: "#392548", weapon: "scythe", mantle: "shadow", crest: "crescent", trim: "#b18ce7" },
  aegiron: { accent: "#e4e4ee", hair: "#777987", armor: "#515c70", weapon: "shield", mantle: "tabard", crest: "crown", trim: "#d0c8b4" },
  sylvara: { accent: "#c8ffb7", hair: "#6a9d68", armor: "#315d48", weapon: "naturestaff", mantle: "leafcloak", crest: "leaf", trim: "#b5df8b" },
  drakmor: { accent: "#ffb18d", hair: "#4a2527", armor: "#63333a", weapon: "dragonblade", mantle: "dragonwings", crest: "horns", trim: "#e58b69" },
  lumiera: { accent: "#fff2bd", hair: "#f0dba4", armor: "#8b7955", weapon: "lightstaff", mantle: "wings", crest: "halo", trim: "#fff0b0" }
});

const ENEMY_FORMS = Object.freeze({
  wolf: ["#8e9aa8", "#d5e0ec"], spider: ["#7b526d", "#e6a4d1"], raider: ["#9a654c", "#e6b17b"],
  warrior: ["#68738b", "#d1d6e2"], sentinel: ["#5d7795", "#a9e5ff"], beast: ["#78536e", "#e2a2c2"],
  tree: ["#476f52", "#b8db8b"], goblin: ["#5c8b54", "#d0e69b"], stalker: ["#55765d", "#c0d69b"],
  spirit: ["#688c75", "#c6e9c4"], scorpion: ["#a45c37", "#f2b36f"], sand: ["#a97a45", "#f3d18b"],
  lizard: ["#9b583c", "#f5a16c"], knight: ["#92764b", "#f3d28b"], dragon: ["#547d9b", "#b7e7ff"],
  demon: ["#6f426c", "#e2a1df"], gate: ["#5d4c75", "#c6a9ed"], cultist: ["#56446f", "#d0a6ef"],
  emperor: ["#76505e", "#f3c28b"], generic: ["#786b83", "#d7c4e7"]
});

function escapeXml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[character]);
}

function safeColor(value, fallback) {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function heroDesign(hero) {
  return HERO_DESIGNS[hero?.id] ?? HERO_DESIGNS.ignar;
}

function mantleShape(type) {
  const shapes = {
    cape: "M72 126 L168 126 L196 265 L120 235 L44 265 Z",
    scarf: "M76 124 L164 124 L184 232 L144 215 L120 254 L92 216 L56 236 Z",
    icecloak: "M72 126 L168 126 L202 250 L158 236 L120 268 L82 236 L38 250 Z",
    shadow: "M72 126 L168 126 L190 268 L120 225 L50 268 Z",
    tabard: "M76 126 L164 126 L170 270 L120 238 L70 270 Z",
    leafcloak: "M72 126 L168 126 L204 248 L150 232 L120 270 L90 232 L36 248 Z",
    dragonwings: "M74 126 L166 126 L216 218 L164 205 L120 260 L76 205 L24 218 Z",
    wings: "M76 126 L164 126 L214 212 L164 198 L120 252 L76 198 L26 212 Z"
  };
  return shapes[type] ?? shapes.cape;
}

function heroCrestMarkup(type, color, trim) {
  const shapes = {
    flame: '<path d="M120 55 Q92 36 112 5 Q116 24 131 27 Q149 10 145 0 Q169 38 120 55 Z"/>',
    bolt: '<path d="M128 3 L93 32 L117 32 L108 57 L148 20 L125 20 Z"/>',
    crystal: '<path d="M120 2 L146 25 L137 54 L103 54 L94 25 Z"/>',
    crescent: '<path d="M145 5 Q98 13 108 43 Q121 62 151 43 Q128 49 121 31 Q118 17 145 5 Z"/>',
    crown: '<path d="M91 15 L105 34 L120 7 L135 34 L149 15 L143 52 L97 52 Z"/>',
    leaf: '<path d="M120 4 Q159 17 139 49 Q112 63 96 35 Q99 12 120 4 Z M101 43 L139 15"/>',
    horns: '<path d="M120 48 Q88 48 83 5 Q108 17 120 31 Q132 17 157 5 Q152 48 120 48 Z"/>',
    halo: '<circle cx="120" cy="28" r="22" fill="none" stroke-width="7"/><path d="M120 0 V8 M120 48 V56 M92 28 H84 M156 28 H148"/>'
  };
  return '<g fill="' + color + '" stroke="' + trim + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + (shapes[type] ?? shapes.flame) + '</g>';
}

function weaponMarkup(type, color) {
  const base = '<path d="M178 119 L190 92 L184 205 L176 223 L171 203 Z" fill="' + color + '" stroke="#f8e7c0" stroke-width="3"/><path d="M168 183 L194 190 M181 202 L181 226" stroke="#d6b477" stroke-width="5" stroke-linecap="round"/>';
  const variants = {
    greatsword: '<path d="M176 123 L193 65 L207 124 L190 193 L178 191 Z" fill="' + color + '" stroke="#fff0c4" stroke-width="3"/><path d="M168 178 L203 186" stroke="#c99b57" stroke-width="7" stroke-linecap="round"/>',
    twinblade: '<path d="M178 128 L197 78 L194 151 Z M178 166 L195 215 L190 164 Z" fill="' + color + '" stroke="#fff0c4" stroke-width="3"/>',
    staff: '<path d="M183 70 L183 224" stroke="#c8dce8" stroke-width="7" stroke-linecap="round"/><path d="M183 45 L203 65 L183 87 L163 65 Z" fill="' + color + '" stroke="#e7fbff" stroke-width="3"/>',
    scythe: '<path d="M183 101 L183 229" stroke="#a88bca" stroke-width="7"/><path d="M181 100 Q220 52 207 35 Q200 74 166 70 Q165 94 181 100 Z" fill="' + color + '" stroke="#e7d5ff" stroke-width="3"/>',
    shield: '<path d="M176 121 L208 111 L211 170 Q196 202 180 208 L165 170 Z" fill="' + color + '" stroke="#e8e1cf" stroke-width="4"/><path d="M187 130 L187 185 M170 157 L204 157" stroke="#f6e6bc" stroke-width="4"/>',
    naturestaff: '<path d="M183 83 L183 224" stroke="#8c6540" stroke-width="7"/><path d="M183 83 Q142 63 161 39 Q184 48 183 83 Q213 37 225 62 Q219 88 183 83 Z" fill="' + color + '" stroke="#d5efaa" stroke-width="3"/>',
    dragonblade: '<path d="M177 121 Q194 83 210 60 L200 135 L183 203 L169 184 Z" fill="' + color + '" stroke="#ffe1c0" stroke-width="3"/><path d="M165 180 L201 191" stroke="#d8a06b" stroke-width="7"/>',
    lightstaff: '<path d="M183 78 L183 225" stroke="#d7c28d" stroke-width="7"/><circle cx="183" cy="57" r="20" fill="' + color + '" stroke="#fff5cb" stroke-width="4"/><path d="M183 25 V89 M151 57 H215" stroke="#fff7d5" stroke-width="3"/>'
  };
  return variants[type] ?? base;
}

export function createHeroArtwork(hero) {
  const id = escapeXml(hero?.id ?? "unknown");
  const name = escapeXml(hero?.name ?? "Unknown Hero");
  const color = safeColor(hero?.color, "#9b7bd5");
  const design = heroDesign(hero);
  const gradientId = "hero-" + id.replace(/[^a-z0-9_-]/gi, "-");
  const crest = heroCrestMarkup(design.crest, design.accent, design.trim);
  return `<svg class="character-art hero-character-art" viewBox="0 0 240 300" role="img" aria-label="${name}" data-art-id="${id}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="${design.armor}"/></linearGradient><radialGradient id="${gradientId}-glow"><stop stop-color="${color}" stop-opacity=".65"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="120" cy="268" rx="83" ry="20" fill="${color}" opacity=".2"/>
    <circle data-layer="element-aura" cx="120" cy="145" r="105" fill="url(#${gradientId}-glow)" opacity=".8"/>
    <path d="${mantleShape(design.mantle)}" fill="${design.armor}" stroke="${design.trim}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M82 132 L56 206 L82 222 L100 157 M158 132 L184 206 L158 222 L140 157" fill="${design.armor}" stroke="${design.trim}" stroke-width="5"/>
    <path data-layer="silhouette" d="M82 120 Q120 99 158 120 L169 190 L151 233 L89 233 L71 190 Z" fill="url(#${gradientId})" stroke="${design.trim}" stroke-width="5"/>
    <path d="M89 145 L120 160 L151 145 L145 202 L120 219 L95 202 Z" fill="#171a28" opacity=".82"/>
    <path d="M97 150 L120 164 L143 150 L136 178 L120 190 L104 178 Z" fill="${design.trim}" opacity=".88"/>
    <path d="M93 86 Q88 42 120 39 Q154 41 149 88 L145 125 Q120 144 95 125 Z" fill="#d9aa8b" stroke="#352b35" stroke-width="5"/>
    <path d="M92 83 Q77 40 112 27 Q152 20 158 66 L147 78 L137 54 Q113 69 93 83 Z" fill="${design.hair}" stroke="#191923" stroke-width="4"/>
    <path d="M105 92 L115 92 M127 92 L137 92" stroke="#392d36" stroke-width="4" stroke-linecap="round"/>
    <path d="M112 111 Q120 117 128 111" fill="none" stroke="#925c5b" stroke-width="3" stroke-linecap="round"/>
    <path d="M106 127 L120 141 L134 127" fill="none" stroke="${design.trim}" stroke-width="5"/>
    <path d="M101 126 L87 145 L102 161 M139 126 L153 145 L138 161" fill="${design.armor}" stroke="${design.trim}" stroke-width="4"/>
    <path d="M102 132 L120 145 L138 132" fill="none" stroke="${design.accent}" stroke-width="5"/>
    <g data-layer="weapon">${weaponMarkup(design.weapon, design.accent)}</g>
    <g data-layer="crest">${crest}</g>
    <path d="M73 258 L167 258" stroke="${design.accent}" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <circle cx="120" cy="258" r="5" fill="${design.accent}"/>
  </svg>`;
}

function hashText(value) {
  let hash = 2166136261;
  for (const character of String(value)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function enemyPalette(enemyClass) {
  const key = String(enemyClass ?? "");
  const family = Object.keys(ENEMY_FORMS).find((name) => key.includes(name)) ?? "generic";
  const [base, accent] = ENEMY_FORMS[family];
  const hue = hashText(key) % 19 - 9;
  return { base, accent, family, hue };
}

export function createEnemyArtwork(enemyClass, name, icon = "👾", isBoss = false) {
  const id = escapeXml(enemyClass ?? "enemy-generic");
  const label = escapeXml(name ?? "Unknown Enemy");
  const palette = enemyPalette(enemyClass);
  const boss = isBoss === true;
  const scale = boss ? 1.12 : 1;
  const crest = boss
    ? '<path data-layer="boss-crest" d="M120 28 L132 49 L155 36 L148 64 L172 61 L150 82 L90 82 L68 61 L92 64 L85 36 L108 49 Z" fill="' + palette.accent + '" stroke="#fff0cf" stroke-width="4"/>'
    : '<path d="M104 51 L120 34 L136 51" fill="none" stroke="' + palette.accent + '" stroke-width="6" stroke-linecap="round"/>';
  const earShape = palette.family === "wolf" || palette.family === "demon" || palette.family === "dragon"
    ? '<path d="M83 86 L56 40 L105 66 M157 86 L184 40 L135 66" fill="' + palette.base + '" stroke="' + palette.accent + '" stroke-width="5"/>'
    : '<path d="M78 105 L53 75 L87 83 M162 105 L187 75 L153 83" fill="' + palette.base + '" stroke="' + palette.accent + '" stroke-width="5"/>';
  const tail = palette.family === "scorpion" || palette.family === "dragon" || palette.family === "lizard"
    ? '<path d="M165 180 Q221 183 198 118 Q188 92 211 82" fill="none" stroke="' + palette.base + '" stroke-width="16" stroke-linecap="round"/><path d="M211 82 L226 91 L213 105 Z" fill="' + palette.accent + '"/>'
    : '<path d="M163 177 Q207 192 190 224" fill="none" stroke="' + palette.base + '" stroke-width="12" stroke-linecap="round"/>';
  const ornament = palette.family === "spider"
    ? '<path d="M91 144 L48 117 M87 164 L42 174 M149 144 L192 117 M153 164 L198 174" stroke="' + palette.accent + '" stroke-width="9" stroke-linecap="round"/>'
    : palette.family === "tree" || palette.family === "spirit"
      ? '<path d="M120 58 L120 26 M101 74 L78 47 M139 74 L162 47" stroke="' + palette.accent + '" stroke-width="9" stroke-linecap="round"/>'
      : '<path d="M92 186 L76 220 L105 209 M148 186 L164 220 L135 209" fill="none" stroke="' + palette.accent + '" stroke-width="7" stroke-linecap="round"/>';
  return `<svg class="character-art enemy-character-art" viewBox="0 0 240 260" role="img" aria-label="${label}" data-art-id="${id}" data-tier="${boss ? "boss" : "normal"}" data-family="${palette.family}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="enemy-${hashText(id)}"><stop stop-color="${palette.accent}" stop-opacity=".65"/><stop offset="1" stop-color="${palette.base}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="120" cy="220" rx="88" ry="25" fill="${palette.accent}" opacity=".2"/>
    <circle cx="120" cy="133" r="${boss ? 108 : 88}" fill="url(#enemy-${hashText(id)})"/>
    <g transform="translate(120 135) scale(${scale}) translate(-120 -135)" style="filter:hue-rotate(${palette.hue}deg)">
      ${tail}
      ${crest}
      ${earShape}
      <path data-layer="enemy-silhouette" d="M77 104 Q79 72 120 69 Q161 72 163 104 L177 170 L157 214 L83 214 L63 170 Z" fill="${palette.base}" stroke="${palette.accent}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M89 119 Q120 96 151 119 L145 169 L120 190 L95 169 Z" fill="#1b1927" stroke="${palette.accent}" stroke-width="4"/>
      <path d="M96 132 L111 136 L103 145 Z M144 132 L129 136 L137 145 Z" fill="#fff1c7"/>
      <path d="M111 163 Q120 171 129 163" fill="none" stroke="${palette.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M89 178 L68 202 L98 196 M151 178 L172 202 L142 196" fill="none" stroke="${palette.accent}" stroke-width="8" stroke-linecap="round"/>
      ${ornament}
      <path d="M104 192 L120 205 L136 192" fill="none" stroke="#f6e4c4" stroke-width="4"/>
    </g>
    <text x="120" y="249" text-anchor="middle" font-size="18" opacity=".92">${escapeXml(icon)}</text>
  </svg>`;
}
