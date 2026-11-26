const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const dataModule = require('../js/parceiros-data.js');
const { PARTNER_CATEGORIES, PARTNERS_DATA } = dataModule;

const FORBIDDEN_BUZZWORDS = [
  'transformador',
  'revolucionário',
  'revolucionario',
  'futurista',
  'ecossistema 360',
  'experiência mágica',
  'experiencia magica',
  'seamless',
  'cutting-edge',
];

function collectStrings(value, acc = []) {
  if (typeof value === 'string') {
    acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, acc);
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) collectStrings(value[key], acc);
  }
  return acc;
}

test('PARTNER_CATEGORIES contém todas as categorias esperadas e remove código morto', () => {
  assert.ok(Array.isArray(PARTNER_CATEGORIES));
  const ids = PARTNER_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, ['all', 'instalacoes', 'incorporacao', 'shoppings', 'industria', 'hotelaria', 'parque-aquatico']);
  assert.equal('FEATURED_ALLIANCES' in dataModule, false);

  for (const cat of PARTNER_CATEGORIES) {
    assert.equal(typeof cat.label, 'string');
    assert.ok(cat.label.trim().length > 0);
  }
});

test('PARTNERS_DATA mapeia todos os 21 arquivos de img/clientes e respeita ordem padrão curada', () => {
  assert.ok(Array.isArray(PARTNERS_DATA));
  assert.equal(PARTNERS_DATA.length, 21);

  assert.equal(PARTNERS_DATA[0].id, 'instal-show');
  assert.equal(PARTNERS_DATA[0].logoSurface, 'dark');
  assert.equal(PARTNERS_DATA[1].id, 'opus');
  assert.equal(PARTNERS_DATA[2].id, 'flamboyant-urbanismo');

  const dreamPark = PARTNERS_DATA.find((p) => p.id === 'dream-park');
  assert.ok(dreamPark);
  assert.equal(dreamPark.category, 'parque-aquatico');
  assert.equal(dreamPark.categoryLabel, 'Parque Aquático');
  assert.match(dreamPark.summary.toLowerCase(), /parque aquático/);

  const diskLogos = fs
    .readdirSync(path.join(ROOT, 'img', 'clientes'))
    .map((name) => `/img/clientes/${name}`)
    .sort();

  const dataLogos = PARTNERS_DATA.map((p) => p.logo).sort();
  assert.deepEqual(dataLogos, diskLogos);

  const ids = new Set();
  const validCategories = new Set(PARTNER_CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id));

  for (const partner of PARTNERS_DATA) {
    assert.ok(partner.id && typeof partner.id === 'string');
    assert.equal(ids.has(partner.id), false, `ID duplicado: ${partner.id}`);
    ids.add(partner.id);

    assert.ok(partner.name && typeof partner.name === 'string');
    assert.ok(validCategories.has(partner.category), `Categoria inválida para ${partner.id}`);
    assert.ok(partner.categoryLabel && typeof partner.categoryLabel === 'string');
    assert.ok(partner.logo && typeof partner.logo === 'string');
    assert.ok(partner.location && typeof partner.location === 'string');
    assert.ok(partner.summary && typeof partner.summary === 'string');
    assert.ok(Array.isArray(partner.scopes) && partner.scopes.length > 0);
    assert.ok(Array.isArray(partner.projects));

    const logoPath = path.join(ROOT, partner.logo.replace(/^\//, ''));
    assert.ok(fs.existsSync(logoPath), `Logo ausente em disco: ${partner.logo}`);
  }
});

test('Catálogo de parceiros não contém em dash nem buzzwords proibidas', () => {
  const texts = collectStrings([PARTNER_CATEGORIES, PARTNERS_DATA]);
  for (const text of texts) {
    assert.equal(text.includes('—'), false, `Em dash proibido encontrado em: ${text}`);
    const lower = text.toLowerCase();
    for (const buzz of FORBIDDEN_BUZZWORDS) {
      assert.equal(lower.includes(buzz), false, `Buzzword "${buzz}" encontrada em: ${text}`);
    }
  }
});
