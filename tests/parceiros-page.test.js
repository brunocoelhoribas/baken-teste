const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('parceiros.html foca em fornecedores parceiros, remove filtro de categoria e usa paginação 3x3', () => {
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

  // Hero alinhada à página de obras com foco em fornecedores/marcas
  assert.match(html, /class="page-hero"/);
  assert.match(html, /class="page-hero__img"/);
  assert.match(html, /class="page-hero__line"/);
  assert.match(html, /<div class="kicker">Nossas Parcerias<\/div>/);
  assert.match(html, /Marcas que sustentam/);
  assert.match(html, /Fornecedores e fabricantes homologados/);

  // Texto sem menções a clientes (incorporadoras, hotéis, shoppings) e sem URLs localhost
  assert.equal(html.toLowerCase().includes('incorporadoras'), false);
  assert.equal(html.toLowerCase().includes('redes hoteleiras'), false);
  assert.equal(html.toLowerCase().includes('shopping centers'), false);
  assert.equal(html.includes('Use os filtros abaixo'), false);
  assert.equal(html.includes('localhost'), false);
  assert.match(html, /href="\/contato" class="btn btn--primary"/);
  assert.match(html, /href="\/obrigado-whatsapp\?origem=parceiros" class="btn btn--outline-dark"/);

  // Controles de ordenação e paginação numérica (sem Categoria e sem Carregar mais)
  assert.match(html, /class="partners-intro"/);
  assert.equal(html.includes('partners-category-toggle'), false);
  assert.equal(html.includes('partners-category-menu'), false);
  assert.equal(html.includes('partners-load-more'), false);
  assert.match(html, /id="partners-sort-toggle"/);
  assert.match(html, /id="partners-sort-menu"/);
  assert.match(html, /data-sort="default"/);
  assert.match(html, /data-sort="asc"/);
  assert.match(html, /data-sort="desc"/);
  assert.match(html, /stroke-width="1\.5"/);
  assert.match(html, /id="partners-pagination"/);
  assert.match(html, /id="partners-page-prev"/);
  assert.match(html, /id="partners-page-numbers"/);
  assert.match(html, /id="partners-page-next"/);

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

test('css/parceiros.css alinha 1280px, usa cards 3x3 mais leves, paginação acessível e remove linha vermelha/modal', () => {
  const css = read('css/parceiros.css');
  assert.equal(css.includes('1140px'), false, 'Não deve restringir container a 1140px');
  assert.equal(css.includes('.partner-card-tile::after'), false, 'Não deve exibir linha de destaque inferior');
  assert.equal(css.includes('.partner-modal'), false, 'Estilos do modal de ficha técnica devem ser removidos');
  assert.equal(css.includes('.partners-load-more'), false, 'Botão Carregar mais deve ser substituído por paginação');
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /min-height:\s*168px/);
  assert.match(css, /height:\s*96px/);
  assert.match(css, /max-height:\s*80px/);
  assert.match(css, /\.partners-pagination\b/);
  assert.match(css, /\.partners-grid:has\(\.partner-card-tile:hover\)/);
  assert.match(css, /cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);
  const toolbarMatch = css.match(/\.partners-toolbar\s*\{[^}]*\}/);
  assert.ok(toolbarMatch, 'Bloco .partners-toolbar deve existir');
  assert.equal(toolbarMatch[0].includes('#c8102e'), false, '.partners-toolbar deve usar hairline neutra, não #c8102e');
  assert.match(css, /@keyframes\s+partnerCardIn/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('Rotas redirecionam /parceiros para / temporariamente e mantêm bloqueio de tests', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const vercelRaw = read('vercel.json');
  assert.match(vercel.functions['api/index.php'].excludeFiles, /tests\/\*\*/);
  const partnerRedirectRoute = vercel.routes.find(
    (r) => typeof r.src === 'string' && r.src.includes('parceiros') && r.status === 302
  );
  assert.ok(partnerRedirectRoute, 'vercel.json deve redirecionar /parceiros com 302');
  assert.equal(partnerRedirectRoute.headers.Location, '/');
  assert.equal(vercelRaw.includes('(sobre|servicos|obras|parceiros|'), false);

  const router = read('router.php');
  assert.match(router, /\btests\b/);
  assert.match(router, /'\/parceiros'\s*=>\s*'\/'/);
  assert.match(router, /'\/parceiros\.html'\s*=>\s*'\/'/);

  const htaccess = read('.htaccess');
  assert.match(htaccess, /\btests\b/);
  assert.match(htaccess, /RewriteRule\s+\^parceiros\(\?:\\\.html\)\?\/\?\$\s+\/\s+\[R=302,L,NC\]/);

  const mainJs = read('js/main.js');
  assert.equal(mainJs.includes("'/parceiros'"), false);
});

test('Navegação pública não exibe /parceiros e seção #parceria da home exibe Clientes sem botão de parceiros', () => {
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
    assert.equal(content.includes('href="/parceiros"'), false, `Link /parceiros ainda ativo em ${page}`);
  }

  const indexHtml = read('index.html');
  const parceriaMatch = indexHtml.match(/<section class="home-parceria" id="parceria">[\s\S]*?<\/section>/);
  assert.ok(parceriaMatch, 'Seção #parceria não encontrada na index.html');
  assert.match(parceriaMatch[0], /<div class="sec-header__kicker">Clientes<\/div>/);
  assert.match(parceriaMatch[0], /aria-label="Clientes Baken"/);
  assert.match(parceriaMatch[0], /class="clients-carousel(?:\s|")/);
  assert.match(parceriaMatch[0], /class="partners-orbit"/);
  assert.match(parceriaMatch[0], /class="partner-orbit__item"/);
  assert.match(parceriaMatch[0], /id="clients-carousel-track"/);
  assert.equal(parceriaMatch[0].includes('id="clients-prev"'), false, 'Botão seta anterior não deve existir no carrossel automático');
  assert.equal(parceriaMatch[0].includes('id="clients-next"'), false, 'Botão seta próxima não deve existir no carrossel automático');
  assert.equal(parceriaMatch[0].includes('clients-carousel__controls'), false, 'Controles de setas não devem existir no carrossel automático');
  assert.equal(indexHtml.includes('clients-carousel__btn'), false, 'Estilos de setas do carrossel devem ser removidos');
  assert.match(indexHtml, /requestAnimationFrame\(tick\)/, 'Carrossel de clientes deve manter rotação automática');
  assert.equal(parceriaMatch[0].includes('href="/parceiros"'), false, 'Botão Ver todos os parceiros deve ser removido da seção Clientes');

  const clientLogos = fs.readdirSync(path.join(ROOT, 'img', 'clientes')).sort();
  assert.equal(clientLogos.length, 20, 'Deve haver 20 logos em img/clientes');
  for (const file of clientLogos) {
    assert.ok(
      parceriaMatch[0].includes(`/img/clientes/${file}`),
      `Logo de cliente ausente no carrossel da home: /img/clientes/${file}`
    );
  }
});
