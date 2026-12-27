import { heroes, getHero } from "./heroes.js";

const STORAGE_KEY = "legendary-great-war-save-v1";
const defaultSave = {
  level: 1,
  gems: 350,
  gold: 2500,
  ownedHeroes: ["ignar"],
  selectedHero: "ignar",
  totalWins: 0
};

function loadSave() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...defaultSave, ...JSON.parse(stored) } : { ...defaultSave };
  } catch {
    return { ...defaultSave };
  }
}
const save = loadSave();
let activeView = "home";
let selectedHeroId = save.selectedHero;
let inspectHeroId = selectedHeroId;
let battle = null;
let toastTimer;

const app = document.querySelector("#app");
const ownedHeroes = () => heroes.filter((hero) => save.ownedHeroes.includes(hero.id));
const selectedHero = () => getHero(selectedHeroId);

function persist() {
  save.selectedHero = selectedHeroId;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch { /* Storage may be unavailable. */ }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showToast(message) {
  let node = document.querySelector(".toast");
  if (!node) {
    node = document.createElement("div");
    node.className = "toast";
    document.body.append(node);
  }
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 2400);
}

function navButton(view, icon, label) {
  return `<button class="nav-button ${activeView === view ? "active" : ""}" data-view="${view}">
    <span class="nav-icon">${icon}</span><span>${label}</span>
  </button>`;
}

function shell(content) {
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark"><span>✦</span></div><div class="brand-name">LEGENDARY<small>GREAT WAR</small></div></div>
        <div class="nav-label">THẾ GIỚI HUYỀN THOẠI</div>
        <nav class="nav-list">
          ${navButton("home", "⌂", "Trang chủ")}
          ${navButton("heroes", "♙", "Anh hùng")}
          ${navButton("summon", "✧", "Triệu hồi")}
          ${navButton("inventory", "▣", "Túi đồ")}
          ${navButton("arena", "⚔", "Đấu trường")}
        </nav>
        <div class="sidebar-bottom">
          <div class="account-card">
            <div class="account-row"><span>NGƯỜI PHIÊU LƯU</span><strong>Lv. ${save.level}</strong></div>
            <div class="xp-track"><div class="xp-fill"></div></div>
            <div class="account-row" style="margin-top:8px"><span>420 / 1.000 XP</span><span>42%</span></div>
          </div>
          <div class="sidebar-note">BẢN THỬ NGHIỆM ĐẦU TIÊN<br>V 0.1.0 · OFFLINE PROTOTYPE</div>
        </div>
      </aside>
      <main class="main-area">
        <header class="topbar">
          <div>
            <div class="mobile-brand">✦ LEGENDARY GREAT WAR</div>
            <div class="top-meta">THE AGE OF LEGENDS · SEASON I</div>
          </div>
          <div class="top-actions">
            <div class="currency" title="Vàng"><span>◈</span> ${save.gold.toLocaleString("vi-VN")}</div>
            <div class="currency" title="Kim cương"><span>💎</span> ${save.gems}</div>
            <div class="profile-chip"><div class="avatar">♟</div><div><strong>Nhà thám hiểm</strong><small>Cấp độ ${save.level}</small></div></div>
          </div>
        </header>
        ${content}
      </main>
    </div>`;
}

function heroFigure(hero) {
  if (hero.asset) {
    return `<div class="hero-art-image" style="--hero-color:${hero.color}"><img src="${hero.asset}" alt="${escapeHtml(hero.name)}"></div>`;
  }
  return `<div class="hero-figure" style="--hero-color:${hero.color}">
    <div class="aura"></div><div class="cape"></div><div class="head"></div><div class="hair"></div><div class="armor"></div><div class="weapon"></div>
  </div>`;
}

function heroCardArt(hero) {
  return hero.asset
    ? `<img class="hero-card-image" src="${hero.asset}" alt="">`
    : `<span class="hero-symbol">${hero.symbol}</span>`;
}

function heroUnitArt(hero) {
  return hero.asset ? `<img src="${hero.asset}" alt="">` : hero.symbol;
}

function renderHome() {
  const hero = selectedHero();
  shell(`
    <section class="page-heading">
      <div><div class="eyebrow">Chào mừng trở lại, chiến binh</div><h1>Hành trình huyền thoại</h1><p class="subheading">Số phận của vương quốc đang nằm trong tay những anh hùng.</p></div>
      <span class="tag">✦ BẢN THỬ NGHIỆM 0.1</span>
    </section>
    <section class="panel hero-feature">
      <div class="feature-copy">
        <div class="eyebrow">Anh hùng được chọn · ${hero.element}</div>
        <h2>${hero.name}</h2>
        <div class="tag">${hero.rarity} RARITY · ${hero.role.toUpperCase()}</div>
        <p>${hero.description}</p>
        <div class="feature-stats">
          <div class="feature-stat"><strong>${hero.power.toLocaleString("vi-VN")}</strong><small>Lực chiến</small></div>
          <div class="feature-stat"><strong>${hero.stars} ★</strong><small>Sao</small></div>
          <div class="feature-stat"><strong>Lv. ${hero.level}</strong><small>Cấp độ</small></div>
        </div>
        <div class="btn-row"><button class="primary-btn" data-action="start-battle">⚔ VÀO CHIẾN</button><button class="secondary-btn" data-view="heroes">XEM ANH HÙNG</button></div>
      </div>
      <div class="feature-art">${heroFigure(hero)}</div>
    </section>
    <div class="section-row"><h2>Khám phá thế giới</h2><button class="text-link" data-view="arena">ĐẾN ĐẤU TRƯỜNG ↗</button></div>
    <section class="quick-grid">
      <article class="panel quick-card"><div class="quick-icon">🗺️</div><h3>Chiến dịch</h3><p>Khám phá vùng đất cổ xưa và đối đầu quái vật.</p></article>
      <article class="panel quick-card"><div class="quick-icon">🔮</div><h3>Triệu hồi</h3><p>Gọi những anh hùng huyền thoại về đội hình.</p></article>
      <article class="panel quick-card"><div class="quick-icon">🏆</div><h3>Đấu trường</h3><p>Thử sức trong trận chiến mô phỏng.</p></article>
    </section>
    <div class="section-row"><h2>Nhiệm vụ hằng ngày</h2><span class="tag">ĐANG DIỄN RA</span></div>
    <section class="content-grid">
      <div class="panel panel-pad">
        <div class="quest-list">
          <div class="quest"><div class="quest-icon">⚔️</div><div class="quest-copy"><strong>Tham gia một trận chiến</strong><small>Hoàn thành 1 trận bất kỳ</small></div><div class="quest-reward">+50 vàng</div></div>
          <div class="quest"><div class="quest-icon">♙</div><div class="quest-copy"><strong>Thăm đội hình anh hùng</strong><small>Kiểm tra thông tin một anh hùng</small></div><div class="quest-reward">+20 vàng</div></div>
          <div class="quest"><div class="quest-icon">✧</div><div class="quest-copy"><strong>Triệu hồi sức mạnh mới</strong><small>Thực hiện một lần triệu hồi</small></div><div class="quest-reward">+10 kim cương</div></div>
        </div>
      </div>
      <div class="panel panel-pad"><div class="eyebrow">Tiến trình của bạn</div><h2 style="margin-top:8px">Những chiến thắng</h2><div class="feature-stat" style="margin-top:18px"><strong>${save.totalWins}</strong><small>Trận đã thắng</small></div><p class="subheading" style="margin-top:14px">Mỗi trận chiến là một bước tiến trên con đường trở thành huyền thoại.</p></div>
    </section>`);
}

function heroCard(hero) {
  const isOwned = save.ownedHeroes.includes(hero.id);
  return `<button class="hero-card ${selectedHeroId === hero.id ? "selected" : ""}" data-hero="${hero.id}" style="--hero-color:${hero.color}">
    <div class="hero-card-art" style="--hero-color:${hero.color}">${heroCardArt(hero)}</div>
    <div class="hero-card-info"><strong>${hero.name}</strong><small>${hero.element} · ${hero.role}</small><span class="rarity">${hero.rarity} · ${isOwned ? "ĐÃ SỞ HỮU" : "CHƯA SỞ HỮU"}</span></div>
  </button>`;
}

function renderHeroes() {
  const hero = getHero(inspectHeroId);
  const isOwned = save.ownedHeroes.includes(hero.id);
  shell(`
    <section class="page-heading"><div><div class="eyebrow">Bộ sưu tập chiến binh</div><h1>Những anh hùng</h1><p class="subheading">Mỗi anh hùng sở hữu nguyên tố, vai trò và kỹ năng riêng.</p></div><span class="tag">${ownedHeroes().length} / 8 ĐÃ SỞ HỮU</span></section>
    <section class="content-grid">
      <div class="roster-grid">${heroes.map(heroCard).join("")}</div>
      <aside class="panel detail-panel" style="--hero-color:${hero.color}">
        <div class="detail-top"><div class="detail-emblem">${hero.symbol}</div><div><h2>${hero.name}</h2><small>${hero.title}</small><div class="rarity">${hero.rarity} · ${hero.element.toUpperCase()}</div></div></div>
        <p class="subheading">${hero.description}</p>
        <div class="stat-line"><strong>Sức mạnh</strong><span>${hero.power}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, hero.power / 12)}%"></div></div>
        <div class="stat-line"><strong>Sinh lực</strong><span>${hero.hp}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, hero.hp / 16)}%"></div></div>
        <div class="stat-line"><strong>Tấn công</strong><span>${hero.attack}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, hero.attack / 2.2)}%"></div></div>
        <div class="stat-line"><strong>Phòng thủ</strong><span>${hero.defense}</span></div><div class="meter"><div class="meter-fill" style="width:${Math.min(100, hero.defense / 1.6)}%"></div></div>
        <div class="skill-list"><div class="eyebrow">Kỹ năng đặc biệt</div><div class="skill-item"><strong>${hero.skill}</strong><span>✦</span></div><small class="muted">${hero.skillDescription}</small></div>
        <button class="primary-btn" style="width:100%" data-action="choose-hero" ${!isOwned ? "disabled" : ""}>${isOwned ? "CHỌN ANH HÙNG" : "CHƯA SỞ HỮU"}</button>
      </aside>
    </section>`);
}

function renderSummon() {
  shell(`
    <section class="page-heading"><div><div class="eyebrow">Cánh cổng định mệnh</div><h1>Triệu hồi anh hùng</h1><p class="subheading">Mở cánh cổng cổ đại và tìm kiếm đồng minh cho hành trình của bạn.</p></div><span class="tag">TỈ LỆ ĐANG THỬ NGHIỆM</span></section>
    <section class="panel summon-banner">
      <div><div class="eyebrow">Lời gọi từ các vì sao</div><h2 style="font-size:27px;margin-top:10px">Triệu hồi huyền thoại</h2><p class="subheading" style="max-width:430px">Mỗi lần triệu hồi tốn 100 kim cương. Anh hùng mới sẽ được thêm vào bộ sưu tập; bản trùng lặp sẽ đổi thành vàng.</p><div class="btn-row"><button class="primary-btn" data-action="summon">✧ TRIỆU HỒI · 100 💎</button></div></div>
      <div class="summon-orb">✦</div>
    </section>
    <div class="section-row"><h2>Bộ sưu tập hiện tại</h2><span class="tag">${ownedHeroes().length} ANH HÙNG</span></div>
    <section class="roster-grid">${ownedHeroes().map(heroCard).join("")}</section>`);
}

function renderInventory() {
  shell(`
    <section class="page-heading"><div><div class="eyebrow">Kho báu của nhà thám hiểm</div><h1>Túi đồ</h1><p class="subheading">Quản lý tài nguyên và vật phẩm thu thập được.</p></div></section>
    <section class="inventory-grid">
      <article class="panel item-card"><div class="item-icon">💎</div><strong>Kim cương</strong><small>${save.gems} · Tài nguyên quý</small></article>
      <article class="panel item-card"><div class="item-icon">◈</div><strong>Vàng</strong><small>${save.gold.toLocaleString("vi-VN")} · Tiền tệ</small></article>
      <article class="panel item-card"><div class="item-icon">🔥</div><strong>Mảnh Hỏa</strong><small>0 · Nguyên liệu nâng cấp</small></article>
      <article class="panel item-card"><div class="item-icon">🧪</div><strong>Bình hồi phục</strong><small>0 · Vật phẩm tiêu hao</small></article>
      <article class="panel item-card"><div class="item-icon">⚔️</div><strong>Vũ khí cổ</strong><small>Chưa có · Trang bị</small></article>
      <article class="panel item-card"><div class="item-icon">💠</div><strong>Ngọc năng lượng</strong><small>0 · Đá khảm</small></article>
    </section>
    <p class="subheading" style="margin-top:18px">Hệ thống trang bị, nâng cấp và đá khảm sẽ được phát triển ở các bản tiếp theo.</p>`);
}

function createBattle() {
  const hero = selectedHero();
  battle = { heroHp: hero.hp, maxHeroHp: hero.hp, enemyHp: 1250, maxEnemyHp: 1250, energy: 0, finished: false, guarding: false, message: "Một kẻ canh giữ xuất hiện. Hãy chuẩn bị chiến đấu!" };
  activeView = "arena";
  render();
}

function renderBattle() {
  if (!battle) {
    shell(`
      <section class="page-heading"><div><div class="eyebrow">Thử thách chiến binh</div><h1>Đấu trường</h1><p class="subheading">Một trận chiến mô phỏng để thử sức mạnh của anh hùng.</p></div></section>
      <section class="panel panel-pad"><div class="eyebrow">Sẵn sàng chiến đấu?</div><h2 style="margin-top:9px">Cổng đấu trường đã mở</h2><p class="subheading">Chọn anh hùng của bạn, sau đó bước vào trận chiến với Quái Thú Hư Không.</p><div class="btn-row"><button class="primary-btn" data-action="start-battle">⚔ BẮT ĐẦU TRẬN ĐẤU</button><button class="secondary-btn" data-view="heroes">CHỌN ANH HÙNG</button></div></section>`);
    return;
  }
  const hero = selectedHero();
  const heroPercent = Math.max(0, battle.heroHp / battle.maxHeroHp * 100);
  const enemyPercent = Math.max(0, battle.enemyHp / battle.maxEnemyHp * 100);
  const status = battle.finished ? (battle.enemyHp <= 0 ? "CHIẾN THẮNG" : "THẤT BẠI") : "BOSS BATTLE";
  shell(`
    <section class="page-heading"><div><div class="eyebrow">Vùng đất hoang tàn · Ải 01</div><h1>Đấu trường sinh tử</h1><p class="subheading">Đánh bại Quái Thú Hư Không để bảo vệ vương quốc.</p></div><span class="tag">${status}</span></section>
    <section class="panel battle-panel">
      <div class="battle-stage">
        <div class="battle-unit" style="--unit-color:${hero.color}"><div class="unit-name">${hero.name}</div><div class="health-track"><div class="health-fill" style="width:${heroPercent}%"></div></div><div class="unit-art">${heroUnitArt(hero)}</div></div>
        <div class="battle-unit enemy" style="--unit-color:#b34b65"><div class="unit-name">Quái Thú Hư Không</div><div class="health-track"><div class="health-fill" style="width:${enemyPercent}%"></div></div><div class="unit-art">👹</div></div>
      </div>
      <div class="battle-hud">
        <div class="hud-stat"><strong>HP: ${Math.max(0, battle.heroHp)} / ${battle.maxHeroHp}</strong><div class="health-track"><div class="health-fill" style="width:${heroPercent}%"></div></div><div style="margin-top:8px">NĂNG LƯỢNG: ${battle.energy} / 100</div><div class="health-track" style="margin-top:5px"><div class="energy-fill" style="width:${battle.energy}%"></div></div></div>
        <div class="battle-center">✦ ${status} ✦</div>
        <div class="hud-stat" style="text-align:right"><strong>BOSS HP: ${Math.max(0, battle.enemyHp)} / ${battle.maxEnemyHp}</strong><div class="health-track"><div class="health-fill" style="width:${enemyPercent}%"></div></div><div style="margin-top:8px">MỤC TIÊU: HẠ GỤC BOSS</div></div>
      </div>
      <div class="battle-controls">
        <button class="primary-btn" data-action="attack" ${battle.finished ? "disabled" : ""}>⚔ TẤN CÔNG</button>
        <button class="skill-btn" data-action="skill" ${battle.finished || battle.energy < 100 ? "disabled" : ""}>✦ ${escapeHtml(hero.skill)}</button>
        <button class="secondary-btn" data-action="guard" ${battle.finished ? "disabled" : ""}>🛡 PHÒNG THỦ</button>
      </div>
      <div class="battle-message" aria-live="polite">${escapeHtml(battle.message)}</div>
    </section>
    <div class="btn-row"><button class="secondary-btn" data-action="leave-battle">RỜI ĐẤU TRƯỜNG</button>${battle.finished ? '<button class="primary-btn" data-action="start-battle">ĐÁNH LẠI</button>' : ""}</div>`);
}

function renderArenaLanding() { renderBattle(); }

function render() {
  if (activeView === "home") renderHome();
  else if (activeView === "heroes") renderHeroes();
  else if (activeView === "summon") renderSummon();
  else if (activeView === "inventory") renderInventory();
  else renderArenaLanding();
}

function enemyTurn() {
  if (!battle || battle.finished) return;
  const hero = selectedHero();
  const incoming = Math.max(25, 72 - Math.floor(hero.defense * 0.16));
  const damage = battle.guarding ? Math.floor(incoming * 0.35) : incoming;
  battle.heroHp = Math.max(0, battle.heroHp - damage);
  battle.guarding = false;
  if (battle.heroHp <= 0) {
    battle.finished = true;
    battle.message += " Bạn đã gục ngã. Hãy thử lại!";
  } else {
    battle.message += ` Quái thú phản công, gây ${damage} sát thương!`;
  }
}

function playerAction(type) {
  if (!battle || battle.finished) return;
  const hero = selectedHero();
  if (type === "attack") {
    const damage = hero.attack + Math.floor(Math.random() * 35) + 25;
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    battle.energy = Math.min(100, battle.energy + 35);
    battle.message = `${hero.name} tấn công, gây ${damage} sát thương. (+35 năng lượng)`;
  } else if (type === "skill") {
    if (battle.energy < 100) return;
    const damage = hero.attack * 3 + 120;
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    battle.energy = 0;
    battle.message = `${hero.skill}! Gây ${damage} sát thương!`;
    if (hero.id === "morthex" || hero.id === "sylvara" || hero.id === "lumiera") {
      const healing = Math.floor(battle.maxHeroHp * 0.16);
      battle.heroHp = Math.min(battle.maxHeroHp, battle.heroHp + healing);
      battle.message += ` Hồi ${healing} HP!`;
    }
  } else if (type === "guard") {
    battle.guarding = true;
    battle.message = `${hero.name} dựng thế phòng thủ, giảm sát thương đòn tiếp theo.`;
  }
  if (battle.enemyHp <= 0) {
    battle.finished = true;
    battle.message += " Quái thú đã bị đánh bại! Bạn nhận được 75 vàng và 20 kim cương.";
    save.gold += 75;
    save.gems += 20;
    save.totalWins += 1;
    persist();
  } else {
    enemyTurn();
  }
  render();
}

function summonHero() {
  if (save.gems < 100) {
    showToast("Bạn không đủ kim cương để triệu hồi.");
    return;
  }
  save.gems -= 100;
  const available = heroes.filter((hero) => !save.ownedHeroes.includes(hero.id));
  const pool = available.length ? available : heroes;
  const pulled = pool[Math.floor(Math.random() * pool.length)];
  if (save.ownedHeroes.includes(pulled.id)) {
    save.gold += 500;
    showToast(`Bạn nhận được 500 vàng từ bản trùng ${pulled.name}!`);
  } else {
    save.ownedHeroes.push(pulled.id);
    showToast(`Triệu hồi thành công: ${pulled.name}!`);
  }
  persist();
  render();
}

app.addEventListener("click", (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    activeView = viewButton.dataset.view;
    if (activeView !== "arena") battle = null;
    render();
    return;
  }
  const heroButton = event.target.closest("[data-hero]");
  if (heroButton) {
    inspectHeroId = heroButton.dataset.hero;
    render();
    return;
  }
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === "start-battle") createBattle();
  else if (action === "attack" || action === "skill" || action === "guard") playerAction(action);
  else if (action === "summon") summonHero();
  else if (action === "choose-hero") {
    if (save.ownedHeroes.includes(inspectHeroId)) {
      selectedHeroId = inspectHeroId;
      persist();
      showToast(`${selectedHero().name} đã được chọn!`);
      render();
    }
  } else if (action === "leave-battle") {
    battle = null;
    activeView = "home";
    render();
  }
});

render();
