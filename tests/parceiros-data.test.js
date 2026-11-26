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

test('PARTNER_CATEGORIES contém categorias de fornecedores e remove código morto', () => {
  assert.ok(Array.isArray(PARTNER_CATEGORIES));
  const ids = PARTNER_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, ['all', 'instalacoes']);
  assert.equal('FEATURED_ALLIANCES' in dataModule, false);

  for (const cat of PARTNER_CATEGORIES) {
    assert.equal(typeof cat.label, 'string');
    assert.ok(cat.label.trim().length > 0);
  }
});

test('PARTNERS_DATA mapeia fornecedores em img/parceiros sem logos de clientes e inicia com Instal Show', () => {
  assert.ok(Array.isArray(PARTNERS_DATA));
  assert.ok(PARTNERS_DATA.length >= 1);

  assert.equal(PARTNERS_DATA[0].id, 'instal-show');
  assert.equal(PARTNERS_DATA[0].logo, '/img/parceiros/instal-show.png');
  assert.equal(PARTNERS_DATA[0].logoSurface, 'dark');

  const partnersDir = path.join(ROOT, 'img', 'parceiros');
  assert.ok(fs.existsSync(partnersDir), 'Diretório img/parceiros deve existir');
  const diskLogos = fs
    .readdirSync(partnersDir)
    .map((name) => `/img/parceiros/${name}`)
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
    assert.ok(partner.logo && partner.logo.startsWith('/img/parceiros/'), `Logo fora de img/parceiros/: ${partner.logo}`);
    assert.equal(partner.logo.includes('/img/clientes/'), false, `Logo de cliente não deve estar em parceiros: ${partner.logo}`);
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
