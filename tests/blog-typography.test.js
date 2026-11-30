const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('css/main.css justifica texto normal dos artigos do blog e preserva exceções alinhadas à esquerda', () => {
  const css = read('css/main.css');

  assert.match(
    css,
    /\.article-content\s+p\s*,\s*\.article-content\s+li\s*\{[^}]*text-align:\s*justify;[^}]*text-justify:\s*inter-word;[^}]*hyphens:\s*auto;[^}]*-webkit-hyphens:\s*auto;[^}]*\}/
  );

  assert.match(
    css,
    /\.article-content\s+\.article-cta-box\s+p\s*,\s*\.article-content\s+\.checklist-list\s+li\s*\{[^}]*text-align:\s*left;[^}]*hyphens:\s*none;[^}]*-webkit-hyphens:\s*none;[^}]*\}/
  );
});

test('todos os artigos em blog/*.html importam /css/main.css, usam lang="pt-BR" e .article-content', () => {
  const blogDir = path.join(ROOT, 'blog');
  const htmlFiles = fs
    .readdirSync(blogDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => entry.name);

  assert.ok(htmlFiles.length > 0, 'Nenhum artigo encontrado em blog/*.html');

  for (const file of htmlFiles) {
    const html = read(path.join('blog', file));
    assert.match(html, /<html[^>]*\blang="pt-BR"/i, `${file} deve declarar lang="pt-BR"`);
    assert.match(html, /href="\/css\/main\.css"/, `${file} deve importar /css/main.css`);
    assert.match(html, /class="[^"]*\barticle-content\b[^"]*"/, `${file} deve conter .article-content`);
  }
});
