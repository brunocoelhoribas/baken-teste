const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('parceiros.html segue estrutura estilo Criteo com hero igual a obras.html e sem seções removidas', () => {
  const html = read('parceiros.html');

  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<title>Nossos Parceiros \| Baken Construtora<\/title>/);
  assert.match(html, /href="\/css\/main\.css"/);
  assert.match(html, /href="\/css\/parceiros\.css"/);
  assert.match(html, /src="\/js\/main\.js"/);
  assert.match(html, /src="\/js\/parceiros-data\.js"/);
  assert.match(html, /src="\/js\/parceiros\.js"/);

  const h1Matches = html.match(/<h1[\s>]/g) || [];
  assert.equal(h1Matches.length, 1, 'Deve existir exatamente um H1');

  assert.match(html, /<header[\s>]/);
  assert.match(html, /<nav[\s>]/);
  assert.match(html, /<main[\s>]/);
  assert.match(html, /<footer[\s>]/);

  // Hero igual ao da página de obras, sem repetição de "Parceiros"
  assert.match(html, /class="page-hero"/);
  assert.match(html, /class="page-hero__img"/);
  assert.match(html, /class="page-hero__line"/);
  assert.match(html, /<div class="kicker">Nossas Parcerias<\/div>/);
  assert.match(html, /Empresas que confiam/);

  // Bloco de introdução sem o parágrafo removido e sem URLs localhost
  assert.equal(html.includes('Leve kits hidráulicos e de incêndio pré-testados'), false);
  assert.equal(html.includes('localhost'), false);
  assert.match(html, /href="\/contato" class="btn btn--primary"/);
  assert.match(html, /href="\/obrigado-whatsapp\?origem=parceiros" class="btn btn--outline-dark"/);

  // Remoções solicitadas pelo usuário
  assert.equal(html.includes('Panorama documentado'), false);
  assert.equal(html.includes('partners-hero__facts'), false);
  assert.equal(html.includes('partners-featured'), false);
  assert.equal(html.includes('Alianças em destaque'), false);
  assert.equal(html.includes('partners-standard'), false);
  assert.equal(html.includes('Método de entrega'), false);

  // Estrutura estilo Criteo com controles em sentence case e ícones stroke-width="1.5"
  assert.match(html, /class="partners-intro"/);
  assert.equal(html.includes('Use os filtros abaixo'), false);
  assert.match(html, /id="partners-category-toggle"/);
  assert.match(html, />Categoria</);
  assert.match(html, />Todas</);
  assert.equal(html.includes('>CATEGORIA<'), false);
  assert.equal(html.includes('>TODAS<'), false);
  assert.match(html, /stroke-width="1\.5"/);
  assert.match(html, /id="partners-category-menu"/);
  assert.match(html, /value="instalacoes"/);
  assert.match(html, /value="parque-aquatico"/);
  assert.match(html, /id="partners-sort-toggle"/);
  assert.match(html, /id="partners-sort-menu"/);
  assert.match(html, /data-sort="default"/);
  assert.match(html, /data-sort="asc"/);
  assert.match(html, /data-sort="desc"/);
  assert.match(html, /id="partners-load-more"/);

  // Estados obrigatórios e ausência de ficha técnica/modal
  assert.match(html, /data-partners-state="loading"/);
  assert.match(html, /data-partners-state="empty"/);
  assert.match(html, /data-partners-state="error"/);
  assert.equal(html.includes('partner-modal'), false);
  assert.equal(html.includes('Ver ficha'), false);

  // Seção "Conheça nossos serviços" e footer compacto padrão do blog
  assert.match(html, /Conheça nossos serviços/);
  assert.match(html, /href="\/servicos" class="btn btn--outline"/);
  assert.match(html, /Ver especialidades/);
  assert.match(html, /site-footer--compact/);
  assert.match(html, /href="\/politica-privacidade"/);
  assert.match(html, /href="\/portal-cliente"[^>]*>Portal</);
  assert.equal(html.includes('footer-grid'), false);

  // Anti-slop
  assert.equal(html.includes('—'), false, 'parceiros.html não deve conter em dash');
  assert.equal(/href=["']#["']/.test(html), false, 'parceiros.html não deve conter links mortos href="#"');
  for (const emoji of ['🚀', '✨', '💡', '🔥']) {
    assert.equal(html.includes(emoji), false, `Emoji proibido encontrado: ${emoji}`);
  }
});

test('css/parceiros.css alinha com container global 1280px, usa grid 3 colunas (7x3), spotlight nas logos e remove linha vermelha/modal', () => {
  const css = read('css/parceiros.css');
  assert.equal(css.includes('1140px'), false, 'Não deve restringir container a 1140px');
  assert.equal(css.includes('.partner-card-tile::after'), false, 'Não deve exibir linha de destaque inferior');
  assert.equal(css.includes('.partner-modal'), false, 'Estilos do modal de ficha técnica devem ser removidos');
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.partners-grid:has\(\.partner-card-tile:hover\)/);
  assert.match(css, /scale\(1\.06\)/);
  assert.match(css, /cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);
  assert.equal(read('tests/parceiros-page.test.js').length > 0, true);
  const toolbarMatch = css.match(/\.partners-toolbar\s*\{[^}]*\}/);
  assert.ok(toolbarMatch, 'Bloco .partners-toolbar deve existir');
  assert.equal(toolbarMatch[0].includes('#c8102e'), false, '.partners-toolbar deve usar hairline neutra, não #c8102e');
  assert.match(css, /@keyframes\s+partnerCardIn/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('Rotas e bloqueio de tests estão configurados em vercel.json, router.php, .htaccess e main.js', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const vercelRaw = read('vercel.json');
  assert.match(vercel.functions['api/index.php'].excludeFiles, /tests\/\*\*/);
  assert.match(vercelRaw, /parceiros/);

  const router = read('router.php');
  assert.match(router, /\btests\b/);

  const htaccess = read('.htaccess');
  assert.match(htaccess, /\btests\b/);

  const mainJs = read('js/main.js');
  assert.match(mainJs, /'\/parceiros'/);
});

test('Navegação global e seção #parceria da home integram /parceiros', () => {
  const pages = [
    'index.html',
    'sobre.html',
    'servicos.html',
    'obras.html',
    'blog.html',
    'contato.html',
    '404.html',
    'obrigado-formulario.html',
    'obrigado-whatsapp.html',
  ];

  const blogDir = path.join(ROOT, 'blog');
  for (const file of fs.readdirSync(blogDir)) {
    if (file.endsWith('.html')) pages.push(`blog/${file}`);
  }

  for (const page of pages) {
    const content = read(page);
    assert.match(content, /href="\/parceiros"/, `Link /parceiros ausente em ${page}`);
  }

  const indexHtml = read('index.html');
  const parceriaMatch = indexHtml.match(/<section class="home-parceria" id="parceria">[\s\S]*?<\/section>/);
  assert.ok(parceriaMatch, 'Seção #parceria não encontrada na index.html');
  assert.match(parceriaMatch[0], /href="\/parceiros"/, 'CTA para /parceiros ausente na seção #parceria');
});
