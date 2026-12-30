export const WEAPONS = {
  m4: {
    id: 'm4',
    slot: 0,
    shortName: 'M4A1',
    name: 'M4A1 Carbine',
    damage: 24,
    fireRate: 0.11,
    magSize: 30,
    maxReserve: 150,
    reloadTime: 1.55,
    spread: 0.014,
    adsSpread: 0.005,
    adsFov: 58,
    pellets: 1,
    auto: true,
    recoil: 0.016,
    range: 120,
    tracerColor: 0xfde68a,
  },
  tactical: {
    id: 'tactical',
    slot: 0,
    shortName: 'TAC-R',
    name: 'Tactical Rifle MK-II',
    damage: 34,
    fireRate: 0.095,
    magSize: 36,
    maxReserve: 180,
    reloadTime: 1.25,
    spread: 0.009,
    adsSpread: 0.0025,
    adsFov: 50,
    pellets: 1,
    auto: true,
    recoil: 0.011,
    range: 140,
    tracerColor: 0x4ade80,
  },
  smg: {
    id: 'smg',
    slot: 1,
    shortName: 'MP5K',
    name: 'MP5K Compact',
    damage: 16,
    fireRate: 0.075,
    magSize: 28,
    maxReserve: 140,
    reloadTime: 1.35,
    spread: 0.025,
    adsSpread: 0.011,
    adsFov: 60,
    pellets: 1,
    auto: true,
    recoil: 0.012,
    range: 70,
    tracerColor: 0xfcd34d,
  },
  shotgun: {
    id: 'shotgun',
    slot: 1,
    shortName: 'SHOTGUN',
    name: 'Heavy Shotgun M88',
    damage: 21,
    fireRate: 0.68,
    magSize: 8,
    maxReserve: 48,
    reloadTime: 1.85,
    spread: 0.072,
    adsSpread: 0.048,
    adsFov: 64,
    pellets: 8,
    auto: false,
    recoil: 0.055,
    range: 42,
    tracerColor: 0xfb923c,
  },
  pistol: {
    id: 'pistol',
    slot: 2,
    shortName: 'P226',
    name: 'SIG P226 Tactical',
    damage: 28,
    fireRate: 0.22,
    magSize: 15,
    maxReserve: 90,
    reloadTime: 1.15,
    spread: 0.015,
    adsSpread: 0.006,
    adsFov: 60,
    pellets: 1,
    auto: false,
    recoil: 0.02,
    range: 85,
    tracerColor: 0xfef08a,
  },
  plasma: {
    id: 'plasma',
    slot: 2,
    shortName: 'PLASMA',
    name: 'Plasma Sniper X-9',
    damage: 118,
    fireRate: 0.72,
    magSize: 6,
    maxReserve: 36,
    reloadTime: 1.75,
    spread: 0.006,
    adsSpread: 0.0008,
    adsFov: 36,
    pellets: 1,
    auto: false,
    recoil: 0.04,
    range: 180,
    tracerColor: 0x38bdf8,
    splashRadius: 2.6,
  },
};

export const WEAPON_CHAIN = [
  { id: 'tactical', slot: 0, label: 'Tactical Rifle MK-II', desc: 'Улучшает слот 1 (M4A1 → Tactical Rifle): повышенный урон, глушитель, лазерный целеуказатель и высокая точность.' },
  { id: 'shotgun', slot: 1, label: 'Heavy Shotgun M88', desc: 'Улучшает слот 2 (MP5K → Heavy Shotgun): 8 картечин за выстрел, сокрушительный урон в ближнем бою.' },
  { id: 'plasma', slot: 2, label: 'Plasma Sniper X-9', desc: 'Улучшает слот 3 (P226 → Plasma Sniper): плазменный луч с уроном 118, сплэш-взрывом и снайперским прицелом.' },
];

export function createInitialLoadout() {
  return ['m4', 'smg', 'pistol'].map((id) => {
    const w = WEAPONS[id];
    return {
      id: w.id,
      mag: w.magSize,
      reserve: w.maxReserve,
    };
  });
}

/**
 * Generates 3 reward choices after completing a mission.
 */
export function getRewardChoices(completedLevelIndex, player) {
  const choices = [];

  // 1) Weapon upgrade following M4 -> Tactical Rifle -> Heavy Shotgun -> Plasma Sniper
  const ownedIds = new Set(player.slots.map((s) => s.id));
  const nextWeapon =
    WEAPON_CHAIN.find((w) => !ownedIds.has(w.id) && w.slot === completedLevelIndex) ||
    WEAPON_CHAIN.find((w) => !ownedIds.has(w.id));

  if (nextWeapon) {
    const spec = WEAPONS[nextWeapon.id];
    choices.push({
      id: `weapon_${nextWeapon.id}`,
      category: 'weapon',
      tag: 'НОВОЕ ОРУЖИЕ',
      title: nextWeapon.label,
      desc: nextWeapon.desc,
      meta: `Урон: ${spec.damage}${spec.pellets > 1 ? `×${spec.pellets}` : ''} • Магазин: ${spec.magSize} • Слот [${nextWeapon.slot + 1}]`,
      apply(p) {
        p.slots[nextWeapon.slot] = {
          id: spec.id,
          mag: spec.magSize,
          reserve: spec.maxReserve,
        };
        p.switchWeapon(nextWeapon.slot);
      },
    });
  } else {
    choices.push({
      id: 'ammo_overcharge',
      category: 'weapon',
      tag: 'БОЕКОМПЛЕКТ',
      title: 'Бронебойные патроны',
      desc: 'Все стволы получают +25% к урону и полный запас боеприпасов.',
      meta: '+25% урон • Полный боезапас',
      apply(p) {
        p.damageMult *= 1.25;
        p.refillAllAmmo();
      },
    });
  }

  // 2) Armor & Max HP upgrade
  const hpGain = 35;
  const armorGain = 45;
  choices.push({
    id: 'armor_boost',
    category: 'armor',
    tag: 'ЗАЩИТА И ВЫЖИВАНИЕ',
    title: 'Кевларовая броня+',
    desc: `Увеличивает максимальное здоровье на +${hpGain} HP, максимальную броню на +${armorGain} и полностью восстанавливает защиту.`,
    meta: `Макс. HP: ${player.maxHp} → ${player.maxHp + hpGain} • Броня: ${player.maxArmor + armorGain}`,
    apply(p) {
      p.maxHp += hpGain;
      p.maxArmor += armorGain;
      p.hp = p.maxHp;
      p.armor = p.maxArmor;
    },
  });

  // 3) Tactical bonus (rotates / adapts to player perks)
  const tacticalPool = [
    {
      id: 'tactical_grenades',
      category: 'tactical',
      tag: 'ТАКТИЧЕСКИЙ БОНУС',
      title: 'Пояс с гранатами',
      desc: 'Добавляет +3 осколочные гранаты (клавиша G) и увеличивает их урон по зоне на +30%.',
      meta: `Гранаты: ${player.grenades} → ${player.grenades + 3} • Усиленный взрыв`,
      apply(p) {
        p.grenades += 3;
        p.grenadeDamageMult *= 1.3;
        p.perks.add('Гранаты+');
      },
    },
    {
      id: 'tactical_speed',
      category: 'tactical',
      tag: 'ТАКТИЧЕСКИЙ БОНУС',
      title: 'Адреналиновый привод',
      desc: 'Ускоряет бег и спринт на +20%, а выносливость восстанавливается почти мгновенно.',
      meta: 'Скорость +20% • Быстрая выносливость',
      apply(p) {
        p.speedMult *= 1.2;
        p.staminaRegenMult *= 1.65;
        p.perks.add('Ускорение');
      },
    },
    {
      id: 'tactical_scanner',
      category: 'tactical',
      tag: 'ТАКТИЧЕСКИЙ БОНУС',
      title: 'Тактический сканер',
      desc: 'Увеличивает дальность радара, отмечает всех врагов и периодически запускает импульс обнаружения.',
      meta: 'Радар x1.6 • Авто-сканирование каждые 8 сек',
      apply(p) {
        p.hasScanner = true;
        p.radarRange = 54;
        p.perks.add('Сканер');
      },
    },
  ];

  // Prefer one the player doesn't already have
  const unpicked = tacticalPool.filter((t) => {
    if (t.id === 'tactical_scanner' && pHas(player, 'Сканер')) return false;
    if (t.id === 'tactical_speed' && pHas(player, 'Ускорение')) return false;
    return true;
  });
  const pick = unpicked.length > 0 ? unpicked[completedLevelIndex % unpicked.length] : tacticalPool[0];
  choices.push(pick);

  return choices;
}

function pHas(player, label) {
  return player.perks && player.perks.has(label);
}
