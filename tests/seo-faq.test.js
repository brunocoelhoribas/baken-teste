const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const http = require('node:http');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function request(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: reqPath }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, body });
      });
    });
    req.on('error', reject);
  });
}

async function waitForServer(port) {
  for (let i = 0; i < 30; i += 1) {
    try {
      await request(port, '/');
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  throw new Error('Servidor PHP de teste não respondeu a tempo');
}

function extractJsonLdBlocks(html) {
  const blocks = [];
  const regex = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    blocks.push(JSON.parse(match[1]));
  }
  return blocks;
}

test('index.html exibe seção #faq antes do footer com 5 perguntas reais e JSON-LD sincronizado', () => {
  const html = read('index.html');
  const faqPos = html.indexOf('<section class="home-faq" id="faq"');
  const mainEndPos = html.indexOf('</main>');
  const footerPos = html.indexOf('<footer class="site-footer">');

  assert.ok(faqPos > -1, 'Seção #faq não encontrada em index.html');
  assert.ok(mainEndPos > faqPos, 'Seção #faq deve ficar dentro de <main>');
  assert.ok(footerPos > mainEndPos, 'Seção #faq deve ficar antes do <footer>');

  const faqSection = html.slice(faqPos, mainEndPos);
  assert.equal(faqSection.includes('—'), false, 'Seção #faq não deve conter em dash');
  assert.equal(faqSection.toLowerCase().includes('assistência técnica pós-obra'), false, 'Pergunta de assistência técnica pós-obra não deve estar no FAQ');
  assert.ok(faqSection.includes('Fale com a Baken'), 'Botão do FAQ deve dizer Fale com a Baken');
  assert.equal(faqSection.includes('Falar com a engenharia'), false, 'Texto antigo Falar com a engenharia não deve existir');
  for (const emoji of ['🚀', '✨', '💡', '🔥']) {
    assert.equal(faqSection.includes(emoji), false, `Emoji proibido na seção #faq: ${emoji}`);
  }

  const questions = Array.from(
    faqSection.matchAll(/<span class="faq-item__question">([\s\S]*?)<\/span>/g),
    (m) => m[1].trim()
  );
  assert.equal(questions.length, 5, `Esperado 5 perguntas no FAQ, encontrado ${questions.length}`);

  const detailsMatches = faqSection.match(/<details class="faq-item"/g) || [];
  assert.equal(detailsMatches.length, questions.length);

  const jsonLdBlocks = extractJsonLdBlocks(html);
  assert.equal(jsonLdBlocks.length, 1);
  const graph = jsonLdBlocks[0]['@graph'];
  assert.ok(Array.isArray(graph), 'JSON-LD da home deve usar @graph');

  const orgNode = graph.find(
    (n) => Array.isArray(n['@type']) && n['@type'].includes('GeneralContractor') && n['@type'].includes('Organization')
  );
  const websiteNode = graph.find((n) => n['@type'] === 'WebSite');
  const webpageNode = graph.find((n) => n['@type'] === 'WebPage');
  const faqNode = graph.find((n) => n['@type'] === 'FAQPage');

  assert.ok(orgNode, 'Schema GeneralContractor/Organization ausente');
  assert.ok(websiteNode, 'Schema WebSite ausente');
  assert.ok(webpageNode, 'Schema WebPage ausente');
  assert.ok(faqNode, 'Schema FAQPage ausente');
  assert.equal(faqNode.mainEntity.length, questions.length);

  faqNode.mainEntity.forEach((entry, idx) => {
    assert.equal(entry['@type'], 'Question');
    assert.equal(entry.name, questions[idx]);
    assert.equal(entry.acceptedAnswer['@type'], 'Answer');
    assert.ok(entry.acceptedAnswer.text.length > 40);
    assert.equal(entry.acceptedAnswer.text.includes('—'), false);
    assert.equal(entry.name.toLowerCase().includes('assistência técnica pós-obra'), false);
  });
});

test('sitemap.xml, robots.txt e llms.txt seguem URLs canônicas e regras de indexação', () => {
  const sitemap = read('sitemap.xml');
  const locs = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
  const expectedUrls = [
    'https://www.baken.com.br/',
    'https://www.baken.com.br/servicos',
    'https://www.baken.com.br/obras',
    'https://www.baken.com.br/sobre',
    'https://www.baken.com.br/blog',
    'https://www.baken.com.br/contato',
    'https://www.baken.com.br/trabalhe-conosco',
    'https://www.baken.com.br/blog/barramento-blindado-subestacao-media-tensao',
    'https://www.baken.com.br/blog/sistema-pex-hidraulica-predial',
    'https://www.baken.com.br/blog/combate-incendio-pressurizacao-escadas-alarme-cbmgo',
    'https://www.baken.com.br/blog/instal-show-2027',
    'https://www.baken.com.br/blog/kits-instalacao-hidraulica-incendio',
    'https://www.baken.com.br/blog/sistema-redux-esgoto-silencioso',
    'https://www.baken.com.br/blog/sistemas-grooved-sprinklers-combate-incendio',
    'https://www.baken.com.br/blog/instalacoes-eletricas-edificios-alto-padrao',
    'https://www.baken.com.br/blog/antes-de-fechar-as-paredes',
    'https://www.baken.com.br/politica-privacidade',
  ];

  assert.deepEqual(locs, expectedUrls);
  for (const url of locs) {
    assert.equal(url.endsWith('.html'), false, `Sitemap não deve conter .html: ${url}`);
  }
  for (const forbidden of ['/parceiros', '/obrigado-', '/portal-cliente', '/admin', '/404', '/logo-preview']) {
    assert.equal(sitemap.includes(forbidden), false, `Sitemap não deve conter ${forbidden}`);
  }

  const robots = read('robots.txt');
  assert.match(robots, /^Sitemap:\s*https:\/\/www\.baken\.com\.br\/sitemap\.xml$/m);
  for (const bot of ['OAI-SearchBot', 'GPTBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended']) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `Crawler ausente no robots.txt: ${bot}`);
  }
  for (const blocked of ['/admin', '/portal-cliente', '/api/', '/lib/', '/private-data/', '/obrigado-whatsapp', '/obrigado-formulario']) {
    assert.ok(robots.includes(`Disallow: ${blocked}`), `Rota privada ausente no robots.txt: ${blocked}`);
  }

  const llms = read('llms.txt');
  assert.equal(llms.includes('—'), false, 'llms.txt não deve conter em dash');
  assert.match(llms, /^# Baken Construtora/m);
  assert.ok(llms.includes('01.763.579/0001-07'));
  assert.ok(llms.includes('https://www.baken.com.br/servicos'));
  assert.ok(llms.includes('https://www.baken.com.br/blog/kits-instalacao-hidraulica-incendio'));
});

test('css/main.css remove @import de fontes e todas as páginas públicas possuem canonical e schema válido', () => {
  const mainCss = read('css/main.css');
  assert.equal(mainCss.includes('fonts.googleapis.com'), false, 'css/main.css não deve ter @import duplicado do Google Fonts');
  assert.match(mainCss, /\.article-content p\s*\{[^}]*text-align:\s*justify;/, 'css/main.css deve justificar .article-content p');
  assert.match(mainCss, /\.article-content li,[\s\S]*?text-align:\s*left;/, 'css/main.css deve manter .article-content li alinhado à esquerda');

  for (const fontPage of ['politica-privacidade.html', 'lib/layout.php']) {
    const content = read(fontPage);
    assert.ok(content.includes('fonts.googleapis.com/css2'), `${fontPage} deve carregar fontes via <link>`);
  }

  const canonicalPages = [
    ['index.html', 'https://www.baken.com.br/'],
    ['sobre.html', 'https://www.baken.com.br/sobre'],
    ['servicos.html', 'https://www.baken.com.br/servicos'],
    ['obras.html', 'https://www.baken.com.br/obras'],
    ['blog.html', 'https://www.baken.com.br/blog'],
    ['contato.html', 'https://www.baken.com.br/contato'],
    ['trabalhe-conosco.html', 'https://www.baken.com.br/trabalhe-conosco'],
    ['politica-privacidade.html', 'https://www.baken.com.br/politica-privacidade'],
    ['blog/kits-instalacao-hidraulica-incendio.html', 'https://www.baken.com.br/blog/kits-instalacao-hidraulica-incendio'],
    ['blog/sistema-redux-esgoto-silencioso.html', 'https://www.baken.com.br/blog/sistema-redux-esgoto-silencioso'],
    ['blog/sistemas-grooved-sprinklers-combate-incendio.html', 'https://www.baken.com.br/blog/sistemas-grooved-sprinklers-combate-incendio'],
    ['blog/instalacoes-eletricas-edificios-alto-padrao.html', 'https://www.baken.com.br/blog/instalacoes-eletricas-edificios-alto-padrao'],
    ['blog/antes-de-fechar-as-paredes.html', 'https://www.baken.com.br/blog/antes-de-fechar-as-paredes'],
    ['blog/instal-show-2027.html', 'https://www.baken.com.br/blog/instal-show-2027'],
    ['blog/sistema-pex-hidraulica-predial.html', 'https://www.baken.com.br/blog/sistema-pex-hidraulica-predial'],
    ['blog/combate-incendio-pressurizacao-escadas-alarme-cbmgo.html', 'https://www.baken.com.br/blog/combate-incendio-pressurizacao-escadas-alarme-cbmgo'],
    ['blog/barramento-blindado-subestacao-media-tensao.html', 'https://www.baken.com.br/blog/barramento-blindado-subestacao-media-tensao'],
  ];

  for (const [file, canonicalUrl] of canonicalPages) {
    const html = read(file);
    assert.ok(
      html.includes(`<link rel="canonical" href="${canonicalUrl}">`),
      `Canonical ausente ou divergente em ${file}`
    );
    assert.match(html, /<meta property="og:image" content="https:\/\/www\.baken\.com\.br\//, `og:image absoluto ausente em ${file}`);
  }

  const blogFiles = fs.readdirSync(path.join(ROOT, 'blog')).filter((f) => f.endsWith('.html'));
  assert.equal(blogFiles.length, 9);
  for (const file of blogFiles) {
    const html = read(`blog/${file}`);
    assert.ok(html.includes('/css/main.css'), `Referência a /css/main.css ausente em blog/${file}`);
    assert.ok(html.includes('class="article-content"'), `Classe article-content ausente em blog/${file}`);
    const blocks = extractJsonLdBlocks(html);
    assert.equal(blocks.length, 1, `Esperado 1 bloco JSON-LD em blog/${file}`);
    const graph = blocks[0]['@graph'];
    assert.ok(graph.some((n) => n['@type'] === 'Article'), `Schema Article ausente em blog/${file}`);
    assert.ok(graph.some((n) => n['@type'] === 'BreadcrumbList'), `Schema BreadcrumbList ausente em blog/${file}`);
    if (file === 'instal-show-2027.html') {
      const eventNode = graph.find((n) => n['@type'] === 'Event');
      assert.ok(eventNode, 'Schema Event ausente em blog/instal-show-2027.html');
      assert.equal(eventNode.url, 'https://instalshow.com.br');
      assert.equal(eventNode.startDate, '2027-04-15');
      assert.equal(eventNode.location.address.addressLocality, 'Goiânia');
      assert.equal(eventNode.location.address.addressRegion, 'GO');
      assert.ok(html.includes('href="https://instalshow.com.br"'));
      assert.ok(html.includes('rel="noopener noreferrer"'));
      assert.ok(html.includes('solicitar uma reunião com nossa equipe.'));
      assert.equal(html.includes('—'), false, 'blog/instal-show-2027.html não deve conter em dash');
      for (const emoji of ['🚀', '✨', '💡', '🔥']) {
        assert.equal(html.includes(emoji), false, `Emoji proibido em blog/instal-show-2027.html: ${emoji}`);
      }
    }
    if (file === 'sistema-pex-hidraulica-predial.html') {
      assert.equal(html.includes('—'), false, 'blog/sistema-pex-hidraulica-predial.html não deve conter em dash');
      for (const emoji of ['🚀', '✨', '💡', '🔥']) {
        assert.equal(html.includes(emoji), false, `Emoji proibido em blog/sistema-pex-hidraulica-predial.html: ${emoji}`);
      }
    }
    if (file === 'barramento-blindado-subestacao-media-tensao.html') {
      assert.equal(html.includes('—'), false, 'blog/barramento-blindado-subestacao-media-tensao.html não deve conter em dash');
      for (const emoji of ['🚀', '✨', '💡', '🔥']) {
        assert.equal(html.includes(emoji), false, `Emoji proibido em blog/barramento-blindado-subestacao-media-tensao.html: ${emoji}`);
      }
    }
  }
});

test('Integração HTTP local com router.php serve /sitemap.xml, /robots.txt, /llms.txt e / com FAQPage', async (t) => {
  const port = await getFreePort();
  const proc = spawn('php', ['-S', `127.0.0.1:${port}`, 'router.php'], {
    cwd: ROOT,
    stdio: 'ignore',
  });

  t.after(() => {
    if (!proc.killed) proc.kill();
  });

  await waitForServer(port);

  const sitemapRes = await request(port, '/sitemap.xml');
  assert.equal(sitemapRes.status, 200);
  assert.match(sitemapRes.headers['content-type'], /application\/xml/);
  assert.ok(sitemapRes.body.includes('<loc>https://www.baken.com.br/</loc>'));

  const robotsRes = await request(port, '/robots.txt');
  assert.equal(robotsRes.status, 200);
  assert.match(robotsRes.headers['content-type'], /text\/plain/);
  assert.ok(robotsRes.body.includes('Sitemap: https://www.baken.com.br/sitemap.xml'));

  const llmsRes = await request(port, '/llms.txt');
  assert.equal(llmsRes.status, 200);
  assert.match(llmsRes.headers['content-type'], /text\/plain/);
  assert.ok(llmsRes.body.includes('# Baken Construtora'));

  const homeRes = await request(port, '/');
  assert.equal(homeRes.status, 200);
  assert.ok(homeRes.body.includes('id="faq"'));
  assert.ok(homeRes.body.includes('"@type": "FAQPage"'));

  const heroImgRes = await request(port, '/img/hero.webp');
  assert.equal(heroImgRes.status, 200);
  assert.equal(heroImgRes.headers['content-type'], 'image/webp');
  assert.match(heroImgRes.headers['cache-control'], /max-age=31536000/);

  const videoRes = await request(port, '/video/hero.mp4');
  assert.equal(videoRes.status, 200);
  assert.equal(videoRes.headers['content-type'], 'video/mp4');
  assert.match(videoRes.headers['cache-control'], /max-age=31536000/);

  const eventLogoRes = await request(port, '/img/instal-show-logo.webp');
  assert.equal(eventLogoRes.status, 200);
  assert.equal(eventLogoRes.headers['content-type'], 'image/webp');

  const eventPostRes = await request(port, '/blog/instal-show-2027');
  assert.equal(eventPostRes.status, 200);
  assert.match(eventPostRes.headers['content-type'], /text\/html/);
  assert.ok(eventPostRes.body.includes('Patrocinadora Oficial do Instal Show Goiânia 2027'));

  const pexPostRes = await request(port, '/blog/sistema-pex-hidraulica-predial');
  assert.equal(pexPostRes.status, 200);
  assert.match(pexPostRes.headers['content-type'], /text\/html/);
  assert.ok(pexPostRes.body.includes('Sistema PEX na Hidráulica Predial'));

  const pexImgRes = await request(port, '/img/blog/sistema-pex-hidraulica-predial.webp');
  assert.equal(pexImgRes.status, 200);
  assert.equal(pexImgRes.headers['content-type'], 'image/webp');

  const buswayPostRes = await request(port, '/blog/barramento-blindado-subestacao-media-tensao');
  assert.equal(buswayPostRes.status, 200);
  assert.match(buswayPostRes.headers['content-type'], /text\/html/);
  assert.ok(buswayPostRes.body.includes('Barramento Blindado (Busway) e Subestações de Média Tensão'));

  const buswayImgRes = await request(port, '/img/blog/barramento-subestacao-pex.webp');
  assert.equal(buswayImgRes.status, 200);
  assert.equal(buswayImgRes.headers['content-type'], 'image/webp');
});

test('Faixa Instal Show 2027 na home está entre Hero e Sobre sem em dash ou emojis', () => {
  const html = read('index.html');
  const heroEnd = html.indexOf('<!-- ═══ SOBRE ══════════════════════════════════════════════ -->');
  const stripPos = html.indexOf('<section class="home-event-strip" id="evento-instal-show"');
  const sobrePos = html.indexOf('<section class="home-sobre" id="sobre">');
  const heroStart = html.indexOf('<div class="hero-scroll-container">');

  assert.ok(stripPos > heroStart, 'Faixa Instal Show deve ficar após a hero');
  assert.ok(sobrePos > stripPos && heroEnd > stripPos, 'Faixa Instal Show deve ficar antes da seção Sobre');

  const stripHtml = html.slice(stripPos, sobrePos);
  assert.equal(stripHtml.includes('—'), false, 'Faixa Instal Show não deve conter em dash');
  for (const emoji of ['🚀', '✨', '💡', '🔥']) {
    assert.equal(stripHtml.includes(emoji), false, `Emoji proibido na faixa Instal Show: ${emoji}`);
  }
  assert.equal(stripHtml.includes('/img/logo.svg'), false, 'Faixa Instal Show não deve repetir a logo da Baken');
  assert.ok(stripHtml.includes('/img/instal-show-logo.webp'));
  assert.ok(stripHtml.includes('event-banner__sponsor-badge'));
  assert.ok(stripHtml.includes('Patrocinadora Oficial'));
  assert.ok(stripHtml.includes('Instal Show Goiânia 2027'));
  assert.ok(stripHtml.includes('Em 2027, o setor volta a se encontrar.'));
  assert.ok(stripHtml.includes('15 de abril de 2027'));
  assert.ok(stripHtml.includes('Goiânia (GO)'));
  assert.ok(stripHtml.includes('href="/blog/instal-show-2027"'));
});

test('Otimizações WebP, preload LCP e política de Cache-Control em vercel.json', () => {
  const indexHtml = read('index.html');
  assert.ok(
    indexHtml.includes('<link rel="preload" as="image" href="/img/hero.webp" fetchpriority="high">'),
    'Preload da imagem LCP hero.webp ausente'
  );
  for (const asset of [
    '/img/hero.webp',
    '/img/sobre.webp',
    '/img/destaque/flamboyant-urbanismo.webp',
    '/img/destaque/OpusBrava Design.webp',
    '/img/destaque/OpusSense.webp',
    '/img/destaque/Flamboyant Shopping-1.webp',
  ]) {
    assert.ok(indexHtml.includes(asset), `Asset WebP ausente em index.html: ${asset}`);
  }

  const vercel = JSON.parse(read('vercel.json'));
  const mediaCache = vercel.routes.find((r) => typeof r.src === 'string' && r.src.includes('img|video'));
  const staticCache = vercel.routes.find((r) => typeof r.src === 'string' && r.src.includes('css|js'));
  assert.ok(mediaCache && mediaCache.headers && mediaCache.headers['Cache-Control'].includes('max-age=31536000'));
  assert.ok(staticCache && staticCache.headers && staticCache.headers['Cache-Control'].includes('max-age=86400'));
});
