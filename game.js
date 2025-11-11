// Core references
let player = null;
const storyElement = document.getElementById("story");
const choicesElement = document.getElementById("choices");
const sceneImage = document.getElementById("scene-image");
const enemyStats = document.getElementById("enemy-stats");
const attackInfo = document.getElementById("attack-info");
const lootElement = document.getElementById("loot");
const playerStats = document.getElementById("player-stats");

// UI groups
const classSelection = document.getElementById("class-selection");
const gameUI = document.getElementById("game-ui");
const inventoryPopup = document.getElementById("inventory");
const inventoryList = document.getElementById("inventory-list");
const characterPopup = document.getElementById("character");
const equipmentInfo = document.getElementById("equipment-info");
const buttonsBar = document.getElementById("buttons-bar");

// Classes
const classes = {
  warrior: {
    name: "Warrior",
    stats: { health: 120, mana: 30, strength: 10, speed: 5, magic: 2 },
    skill: { name: "Power Strike", damage: [12, 18], type: "physical" }
  },
  mage: {
    name: "Mage",
    stats: { health: 70, mana: 100, strength: 3, speed: 6, magic: 12 },
    skill: { name: "Fireball", damage: [15, 25], type: "magic" }
  },
  rogue: {
    name: "Rogue",
    stats: { health: 90, mana: 50, strength: 8, speed: 12, magic: 4 },
    skill: { name: "Backstab", damage: [10, 20], type: "physical" }
  }
};

// Startup
function startGame() {
  classSelection.classList.remove("hidden");
  gameUI.classList.add("hidden");
}

// Class selection buttons
document.getElementById("warrior-btn").onclick = () => chooseClass(classes.warrior);
document.getElementById("mage-btn").onclick = () => chooseClass(classes.mage);
document.getElementById("rogue-btn").onclick = () => chooseClass(classes.rogue);

function chooseClass(selected) {
  player = {
    class: selected.name,
    level: 1,
    xp: 0,
    xpToNext: 50,
    maxHealth: selected.stats.health,
    health: selected.stats.health,
    maxMana: selected.stats.mana,
    mana: selected.stats.mana,
    strength: selected.stats.strength,
    speed: selected.stats.speed,
    magic: selected.stats.magic,
    skill: selected.skill,
    gold: 0,
    inventory: [],
    equipment: { weapon: null, armor: null, accessory: null },
    currentScene: "start"
  };

  classSelection.classList.add("hidden");
  gameUI.classList.remove("hidden");
  buttonsBar.style.display = "block";
  showMessage(`You chose ${player.class}! Skill unlocked: ${player.skill.name}`);

  setTimeout(() => showScene("start"), 700);
}

function showMessage(text) {
  storyElement.textContent = text;
}

// Scenes
const scenes = {
  start: {
    text: "You awaken at the edge of an ancient forest. The air hums with magic.",
    image: "images/forest.jpg",
    choices: [
      { text: "Venture into the forest", next: "forestPath" },
      { text: "Walk toward the village", next: "village" }
    ]
  },
  forestPath: {
    text: "The forest thickens. A goblin jumps from the bushes!",
    image: "images/goblin.jpg",
    battle: { name: "Goblin", health: 40, damage: [5, 10], loot: "Goblin Dagger", xp: 15 }
  },
  village: {
    text: "The quiet village welcomes you. You rest for a moment.",
    image: "images/village.jpg",
    choices: [{ text: "Return to the forest", next: "forestPath" }]
  }
};

// Scene renderer
function showScene(key) {
  const scene = scenes[key];
  if (!scene) {
    storyElement.textContent = "Scene not found.";
    return;
  }

  player.currentScene = key;
  storyElement.textContent = scene.text;
  lootElement.textContent = "";
  enemyStats.textContent = "";
  attackInfo.textContent = "";
  sceneImage.src = scene.image || "images/forest.jpg";

  if (scene.battle) {
    startBattle(scene.battle);
    return;
  }

  choicesElement.innerHTML = "";
  if (scene.choices) {
    scene.choices.forEach(choice => {
      const btn = document.createElement("button");
      btn.textContent = choice.text;
      btn.onclick = () => showScene(choice.next);
      choicesElement.appendChild(btn);
    });
  }

  updateStats();
}

// Combat
function startBattle(enemy) {
  let enemyHP = enemy.health;
  enemyStats.textContent = `${enemy.name} - HP: ${enemyHP}`;
  choicesElement.innerHTML = "";

  const minPhys = Math.max(1, Math.floor(player.strength / 2));
  const maxPhys = Math.max(minPhys, minPhys + player.strength);

  const attackBtn = document.createElement("button");
  attackBtn.textContent = `Attack (${minPhys}–${maxPhys})`;
  attackBtn.onmouseover = () => attackInfo.textContent = `Attack damage range: ${minPhys} – ${maxPhys}`;
  attackBtn.onclick = () => {
    const dmg = rand(minPhys, maxPhys);
    enemyHP -= dmg;
    showAttack(`You hit the ${enemy.name} for ${dmg} damage!`);
    enemyStats.textContent = `${enemy.name} - HP: ${Math.max(enemyHP,0)}`;
    if (enemyHP <= 0) winBattle(enemy);
    else enemyAttack(enemy, enemyHP);
  };

  const skillBtn = document.createElement("button");
  const sMin = player.skill.damage[0], sMax = player.skill.damage[1];
  skillBtn.textContent = `${player.skill.name} (${sMin}–${sMax})`;
  skillBtn.onmouseover = () => attackInfo.textContent = `${player.skill.name} range: ${sMin} – ${sMax}`;
  skillBtn.onclick = () => {
    // magic skill check for mana
    if (player.skill.type === "magic" && player.mana < 10) {
      showAttack("Not enough mana!");
      return;
    }
    if (player.skill.type === "magic") player.mana -= 10;

    let dmg = rand(sMin, sMax);
    // Rogue has crit chance for Backstab
    if (player.class === "Rogue" && player.skill.name === "Backstab") {
      if (Math.random() < 0.25) { dmg = dmg * 2; showAttack("Critical Backstab!"); }
    }
    enemyHP -= dmg;
    showAttack(`You use ${player.skill.name} for ${dmg} damage!`);
    enemyStats.textContent = `${enemy.name} - HP: ${Math.max(enemyHP,0)}`;
    if (enemyHP <= 0) winBattle(enemy);
    else enemyAttack(enemy, enemyHP);
    updateStats();
  };

  choicesElement.appendChild(attackBtn);
  choicesElement.appendChild(skillBtn);
}

// Enemy attack
function enemyAttack(enemy, hp) {
  const dmg = rand(enemy.damage[0], enemy.damage[1]);
  player.health -= dmg;
  showAttack(`The ${enemy.name} hits you for ${dmg} damage!`);
  updateStats();
  if (player.health <= 0) {
    storyElement.textContent = "You have fallen in battle...";
    choicesElement.innerHTML = `<button onclick="resetGame()">Restart</button>`;
  }
}

function showAttack(text) {
  const msg = document.createElement("p");
  msg.textContent = text;
  attackInfo.appendChild(msg);
  setTimeout(() => msg.remove(), 2200);
}

function winBattle(enemy) {
  showMessage(`You defeated the ${enemy.name}!`);
  player.inventory.push(enemy.loot);
  lootElement.textContent = `Loot: ${enemy.loot}`;
  updateInventory();
  gainXP(enemy.xp || 10);
  updateStats();
  choicesElement.innerHTML = `<button onclick="showScene('start')">Continue</button>`;
}

// Utilities
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Inventory / character
function updateInventory() {
  inventoryList.innerHTML = "";
  player.inventory.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    inventoryList.appendChild(li);
  });
}

// Stats display with inline tooltips
function updateStats() {
  playerStats.innerHTML = `
    <span class="stat">❤️ <strong>HP</strong>: ${player.health}/${player.maxHealth}
      <span class="tooltiptext">Health points. If this reaches 0 you die.</span>
    </span>
    |
    <span class="stat">💧 <strong>Mana</strong>: ${player.mana}/${player.maxMana}
      <span class="tooltiptext">Mana, used for spells and some skills.</span>
    </span>
    |
    <span class="stat">💪 <strong>STR</strong>: ${player.strength}
      <span class="tooltiptext">Strength increases physical damage.</span>
    </span>
    |
    <span class="stat">⚡ <strong>SPD</strong>: ${player.speed}
      <span class="tooltiptext">Speed affects dodge chance and initiative.</span>
    </span>
    |
    <span class="stat">🔮 <strong>MAG</strong>: ${player.magic}
      <span class="tooltiptext">Magic increases spell power.</span>
    </span>
  `;
}

// XP & leveling
function gainXP(amount) {
  player.xp += amount;
  showAttack(`You gained ${amount} XP!`);
  if (player.xp >= player.xpToNext) {
    player.level++;
    player.xp -= player.xpToNext;
    player.xpToNext = Math.floor(player.xpToNext * 1.4);
    player.maxHealth += 15;
    player.health = player.maxHealth;
    player.maxMana += 5;
    player.mana = player.maxMana;
    player.strength += 2;
    player.magic += 1;
    player.speed += 1;
    showAttack(`⭐ Level up! Now level ${player.level}`);
  }
}

// Buttons and popups
document.getElementById("inventory-btn").onclick = () => inventoryPopup.classList.remove("hidden");
document.getElementById("close-inventory").onclick = () => inventoryPopup.classList.add("hidden");

document.getElementById("character-btn").onclick = () => {
  characterPopup.classList.remove("hidden");
  equipmentInfo.textContent = `Weapon: ${player.equipment.weapon || "None"} | Armor: ${player.equipment.armor || "None"} | Accessory: ${player.equipment.accessory || "None"}`;
};
document.getElementById("close-character").onclick = () => characterPopup.classList.add("hidden");

document.getElementById("save-btn").onclick = () => {
  localStorage.setItem("rpgSave", JSON.stringify(player));
  alert("Game saved!");
};

document.getElementById("reset-btn").onclick = () => {
  localStorage.removeItem("rpgSave");
  location.reload();
};

function resetGame() {
  localStorage.removeItem("rpgSave");
  location.reload();
}

// Init
startGame();
