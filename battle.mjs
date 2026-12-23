function mix(value) {
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}
// Older cards and the original NPC roster retain their majority poles only.
export function combatProfile(card) {
  const positive = ['발견', '여운', '한눈에'];
  const axes = card.axes ?? positive.map((pole, i) => card.taste[i] === pole ? 1 : -1);
  const [variation, rhythm, guard] = axes;
  const intervalMs = [925, 1085, 1320, 1460][(rhythm + 3) / 2];
  // A common linear adjustment for the four damage spread levels.
  const spreadLevel = (variation + 3) / 2;
  const mean = intervalMs / 100 * (1 + (0 + 25 * spreadLevel) / 10000);
  const spread = (10 + spreadLevel * 13) / 100;
  const low = Math.round(mean * (1 - spread) * 10);
  const high = Math.round(mean * 20) - low;
  // All four guards absorb 1.84 points at a normal hit of 11.965, before rounding.
  const flat = 1.84 * 0.5 + (guard / 6) * 1.27;
  const strongRate = (1.84 - flat) / 4;
  return {health:100, continuity:Math.max(0,55 - 0 * spreadLevel), intervalMs, low:low / 10, high:high / 10, flat, strongRate};
}
const fixed = value => Math.round(200 * value);
const display = units => Number((Math.max(0, units) / 200).toFixed(1));
const firstAttackMs = 1200;
const coefficients = {power:9.6, shield:6.8, heal:6.8, haste:74};
function fighter(card) {
  const profile = combatProfile(card);
  return {card, profile, hp:fixed(profile.health), max:fixed(profile.health),
    previous:0, period:profile.intervalMs, due:firstAttackMs, power:0, shield:0, used:false, acted:false};
}
function ready(f, opponent, turn) {
  switch (f.card.timing) {
    case '초반': return f.acted && opponent.acted;
    case '중반': return turn >= 5;
    case '위기': return f.hp * 100 <= f.max * 45;
    case '마무리': return opponent.hp * 100 <= opponent.max * 40;
    default: return false;
  }
}
function activate(f, seed, index) {
  const range = f.card.effect === '강화' ? 30 : 15;
  const delta = Math.floor(mix(seed ^ (0x58af2c93 + index)) / 2 ** 32 * (range*2+1)) - range;
  const c = {...coefficients};
  for (const key of ['power','shield','heal']) c[key] = (c[key]*10+delta)/10;
  f.used = true;
  let message;
  switch (f.card.effect) {
    case '강화':
      f.power = fixed(c.power) + Math.round((f.period - 1200) * 0.56);
      c.power = f.power / 200;
      message = '다음 공격의 피해가 ' + c.power + ' 증가합니다.';
      break;
    case '보호':
      f.shield = fixed(c.shield);
      message = '다음 공격의 피해를 최대 ' + c.shield + ' 흡수합니다.';
      break;
    case '회복': {
      const heal = Math.min(f.max - f.hp, fixed(c.heal));
      f.hp += heal;
      message = display(heal) + ' 회복 · 남은 체력 ' + display(f.hp);
      break;
    }
    case '가속':
      f.due -= Math.round(f.period * c.haste / 100);
      message = '다음 행동을 한 주기의 ' + c.haste + '%만큼 앞당깁니다.';
      break;
    default: throw new Error('알 수 없는 필살기입니다.');
  }
  return f.card.name + ' · ' + f.card.timing + ' ' + f.card.effect + ' 발동! ' + message;
}
export function duel(a, b, seed = Math.floor(Math.random() * 2 ** 32)) {
  const fs = [fighter(a), fighter(b)];
  const log = [a.name + ' 체력 ' + display(fs[0].hp) + ' · ' + b.name + ' 체력 ' + display(fs[1].hp)];
  const snapshot = () => fs.map(side => display(side.hp));
  const frames = [{kind:'start', hp:snapshot()}];
  let now = 0;
  for (let turn = 1; ; turn++) {
    const [x,y] = fs.map(f => Math.max(now, f.due));
    let i;
    if (x === y) { seed = mix(seed + 0x9e3779b9); i = seed >>> 31; }
    else i = y < x ? 1 : 0;
    const f = fs[i], other = fs[1-i];
    now = Math.min(x,y);
    f.due += f.period;
    f.acted = true;
    seed = mix(seed + 0x9e3779b9);
    const {low, high} = f.profile;
    let sample = seed;
    if (f.previous && mix(seed ^ 0x45183f1) % 100 < f.profile.continuity) {
      sample = ((seed & 0x3fffffff) | (f.previous & 0xc0000000)) >>> 0;
    }
    f.previous = sample;
    const roll = low + Math.floor((sample / 2 ** 32) * (Math.round((high - low) * 10) + 1)) / 10;
    const rolled = fixed(roll) + f.power;
    const raw = rolled + Math.round(Math.max(0, fixed(8)-rolled) * 4 / 100);
    const guard = fixed(other.profile.flat) + Math.round(Math.max(0, raw - fixed(7.965) + (f.power ? 400 : 0)) * other.profile.strongRate);
    const damage = Math.max(0, raw - guard - other.shield);
    f.power = 0;
    other.shield = 0;
    other.hp -= damage;
    log.push(turn + '턴 · ' + f.card.name + '의 공격! ' + display(damage) + ' 피해 · ' +
      other.card.name + ' 남은 체력 ' + display(other.hp));
    frames.push({kind:'attack', timeMs:now, actor:i, amount:display(damage), hp:snapshot()});
    if (other.hp <= 0) return {rulesVersion:2,a,b,winner:f.card,log,frames};
    const triggered = fs.filter((side,k) => !side.used && ready(side,fs[1-k],turn));
    for (const side of triggered) {
      log.push(activate(side,seed,fs.indexOf(side)));
      frames.push({kind:'skill', actor:fs.indexOf(side), effect:side.card.effect, hp:snapshot()});
    }
  }
}
export function tournament(players) {
  if (players.length < 2 || players.length > 512) throw new Error('참가 인원은 2~512명입니다.');
  const shuffled = [...players];
  for (let i = shuffled.length-1; i>0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
  }
  const width = 2 ** Math.ceil(Math.log2(players.length));
  const slots = [];
  // One player per pair first, so a bye can never compete with another bye.
  for (let i=0; i<width/2; i++) slots.push(shuffled[i],shuffled[i+width/2] ?? null);
  const rounds = [];
  let current = slots;
  while (current.length > 1) {
    const matches = [];
    for (let i=0; i<current.length; i+=2) {
      const a = current[i], b = current[i+1];
      matches.push(b ? duel(a,b) : {a,b:null,winner:a,log:[]});
    }
    rounds.push(matches);
    current = matches.map(match => match.winner);
  }
  return rounds;
}
