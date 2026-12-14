const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const os = require('node:os');
const http = require('node:http');
const { spawn, execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const careersData = require('../js/trabalhe-conosco-data.js');
const careers = require('../js/trabalhe-conosco.js');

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

function request(port, reqPath, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path: reqPath,
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode, headers: res.headers, body });
        });
      }
    );
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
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

function buildMultipartBody(fields, fileField) {
  const boundary = '----BakenTestBoundary7MA4YWxkTrZu0gW';
  const chunks = [];

  for (const [name, value] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
        'utf8'
      )
    );
  }

  if (fileField) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${fileField.name}"; filename="${fileField.filename}"\r\nContent-Type: ${fileField.contentType}\r\n\r\n`,
        'utf8'
      )
    );
    chunks.push(Buffer.isBuffer(fileField.content) ? fileField.content : Buffer.from(fileField.content, 'utf8'));
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return {
    boundary,
    body: Buffer.concat(chunks),
  };
}

test('Catálogo de vagas contém apenas Encanador em Goiânia sem texto contraditório ou slop', () => {
  assert.equal(careersData.VACANCIES.length, 1);
  const vacancy = careersData.VACANCIES[0];
  assert.equal(vacancy.id, 'encanador');
  assert.equal(vacancy.title, 'Encanador');
  assert.equal(vacancy.location, 'Bueno, Marista e Serrinha · Goiânia, GO');
  assert.ok(vacancy.regime.includes('Tempo integral'));
  assert.equal(vacancy.compensation, 'R$ 3.080,00 + produção');
  assert.equal(vacancy.detailsOpen, true);
  assert.equal(vacancy.detailColumns.length, 2);
  assert.equal(vacancy.detailColumns[0].heading, 'Salário e benefícios');
  assert.ok(vacancy.detailColumns[0].items.some((item) => item.includes('SECONCI')));
  assert.ok(vacancy.detailColumns[0].items.some((item) => item.includes('Refeição na empresa')));
  assert.ok(vacancy.detailColumns[0].items.some((item) => item.includes('Seguro de vida')));
  assert.ok(vacancy.detailColumns[0].items.some((item) => item.includes('Cesta básica*')));
  assert.equal(vacancy.detailColumns[1].heading, 'Local de trabalho e horário');
  assert.ok(vacancy.detailColumns[1].items.some((item) => item.includes('07:00 às 17:00')));
  assert.ok(vacancy.detailColumns[1].items.some((item) => item.includes('07:00 às 16:00')));

  const markup = careers.buildVacancyCardMarkup(vacancy);
  assert.match(markup, /<details class="vacancy-details" open>/);
  assert.ok(markup.includes('Encanador'));

  const serialized = JSON.stringify(vacancy);
  assert.equal(serialized.toLowerCase().includes('florianópolis'), false);
  assert.equal(serialized.includes('TVaga'), false);
  assert.equal(serialized.includes('—'), false);
  for (const emoji of ['🚀', '✨', '💡', '🔥', '💰', '📲', '📍', '🤝']) {
    assert.equal(serialized.includes(emoji), false, `Emoji proibido encontrado em vaga: ${emoji}`);
  }
});

test('Validação JS de nome aceita acentos/espaços e rejeita números ou caracteres especiais', () => {
  assert.equal(careers.validateCandidateName('Maria Eduarda da Silva').valid, true);
  assert.equal(careers.validateCandidateName('  João   Conceição  ').value, 'João Conceição');

  for (const invalid of ['', 'Jo', 'Maria', 'João 123', 'Ana@Silva', 'Pedro-Henrique', 'Luiz! Costa', 'Carlos_Lima']) {
    assert.equal(careers.validateCandidateName(invalid).valid, false, `Deveria rejeitar nome: ${invalid}`);
  }
});

test('Formatação progressiva e validação JS de celular brasileiro (ANATEL)', () => {
  assert.equal(careers.formatBrazilianMobile('6'), '(6');
  assert.equal(careers.formatBrazilianMobile('62'), '(62');
  assert.equal(careers.formatBrazilianMobile('6299650'), '(62) 99650');
  assert.equal(careers.formatBrazilianMobile('62996509148'), '(62) 99650-9148');
  assert.equal(careers.formatBrazilianMobile('+5562996509148'), '(62) 99650-9148');

  assert.equal(careers.validateBrazilianMobile('(62) 99650-9148').valid, true);
  assert.equal(careers.validateBrazilianMobile('(11) 98765-4321').valid, true);
  assert.equal(careers.validateBrazilianMobile('+5562996509148').formatted, '(62) 99650-9148');

  for (const invalid of ['', '6233002711', '(62) 89650-9148', '(62) 90650-9148', '(00) 99650-9148', '(20) 99650-9148', '(62) 99999-9999']) {
    assert.equal(careers.validateBrazilianMobile(invalid).valid, false, `Deveria rejeitar telefone: ${invalid}`);
  }
});

test('Validação JS de e-mail e currículo PDF (extensão, tamanho 2 MB e magic header %PDF-)', () => {
  assert.equal(careers.validateCandidateEmail('candidato@baken.com.br').valid, true);
  for (const invalidEmail of ['', 'invalido', 'a@b', 'teste@dominio', 'a b@dominio.com']) {
    assert.equal(careers.validateCandidateEmail(invalidEmail).valid, false);
  }

  assert.equal(careers.validatePdfFileMeta({ name: 'curriculo.pdf', size: 1024, type: 'application/pdf' }).valid, true);
  assert.equal(careers.validatePdfFileMeta({ name: 'curriculo.docx', size: 1024, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }).valid, false);
  assert.equal(careers.validatePdfFileMeta({ name: 'curriculo.pdf', size: 0, type: 'application/pdf' }).valid, false);
  assert.equal(careers.validatePdfFileMeta({ name: 'curriculo.pdf', size: careers.MAX_PDF_BYTES + 1, type: 'application/pdf' }).valid, false);

  assert.equal(careers.hasPdfMagicHeader(Buffer.from('%PDF-1.7\n')), true);
  assert.equal(careers.hasPdfMagicHeader(Buffer.from('MZ\x90\x00\x03')), false);
  assert.equal(careers.hasPdfMagicHeader(Buffer.from('%PD')), false);
});

test('Arquivos PHP passam no php -l e validadores server-side espelham regras de nome, celular, PDF e destinatários', () => {
  for (const phpFile of ['config.php', 'router.php', 'lib/mailer.php', 'lib/candidatura.php', 'send-candidatura.php']) {
    const out = execFileSync('php', ['-l', path.join(ROOT, phpFile)], { encoding: 'utf8' });
    assert.match(out, /No syntax errors detected/);
  }

  const phpScript = `
    require ${JSON.stringify(path.join(ROOT, 'config.php'))};
    require ${JSON.stringify(path.join(ROOT, 'lib/candidatura.php'))};
    require ${JSON.stringify(path.join(ROOT, 'lib/mailer.php'))};

    assert(validate_candidate_name('Maria Clara Souza')['valid'] === true);
    assert(validate_candidate_name('Maria123 Souza')['valid'] === false);
    assert(validate_candidate_name('Maria@Souza')['valid'] === false);
    assert(validate_candidate_name('Maria')['valid'] === false);

    assert(validate_candidate_email('maria@exemplo.com.br')['valid'] === true);
    assert(validate_candidate_email("maria@exemplo.com\\r\\n")['valid'] === false);
    assert(validate_candidate_email('maria@localhost')['valid'] === false);
    assert(validate_candidate_email('maria@baken.com.br')['valid'] === false);
    assert(validate_candidate_email('maria@sub.baken.com.br')['valid'] === false);

    $tel = validate_br_mobile_phone('+55 (62) 99650-9148');
    assert($tel['valid'] === true && $tel['formatted'] === '(62) 99650-9148');
    assert(validate_br_mobile_phone('(20) 99650-9148')['valid'] === false);
    assert(validate_br_mobile_phone('(62) 90650-9148')['valid'] === false);
    assert(validate_br_mobile_phone('(62) 89650-9148')['valid'] === false);
    assert(validate_br_mobile_phone('(62) 99999-9999')['valid'] === false);

    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n1 0 obj\\n%%EOF\\n")['valid'] === true);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.7\\n1 0 obj\\n<< /OpenAction [0 /Fit] >>\\n%%EOF\\n")['valid'] === true);
    assert(validate_pdf_bytes('cv.txt', "%PDF-1.4\\n%%EOF\\n")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', 'texto puro')['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n1 0 obj\\n")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /JavaScript (alert(1)) >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /JS (app.alert(1)) >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /Launch /cmd >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /EmbeddedFile 5 0 R >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /RichMedia 5 0 R >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /XFA 5 0 R >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n<< /OpenAction << /S /JavaScript >> >>\\n%%EOF")['valid'] === false);
    assert(validate_pdf_bytes('cv.pdf', "%PDF-1.4\\n" . str_repeat('a', CAREERS_MAX_PDF_BYTES) . "%%EOF")['valid'] === false);

    assert(validate_vacancy_choice('encanador')['slug'] === 'encanador');
    assert(validate_vacancy_choice('arquiteto')['slug'] === 'banco-de-talentos');
    assert(validate_vacancy_choice('contador')['slug'] === 'banco-de-talentos');
    assert(validate_vacancy_choice('rh')['slug'] === 'banco-de-talentos');

    assert(build_safe_attachment_filename('João Conceição Júnior') === 'curriculo-joao-conceicao-junior.pdf');
    assert(parse_email_list('lara.duarte@baken.com.br, rodrigo@baken.com.br') === ['lara.duarte@baken.com.br', 'rodrigo@baken.com.br']);
    echo 'OK';
  `;

  const result = execFileSync('php', ['-r', phpScript], { encoding: 'utf8' });
  assert.equal(result.trim(), 'OK');

  const configRaw = read('config.php');
  assert.ok(configRaw.includes('lara.duarte@baken.com.br,rodrigo@baken.com.br'));
});

test('trabalhe-conosco.html, CSS e navegação pública seguem Anti-Slop e atualizam somente o header', () => {
  const html = read('trabalhe-conosco.html');
  const css = read('css/trabalhe-conosco.css');

  const h1Matches = html.match(/<h1[\s>]/g) || [];
  assert.equal(h1Matches.length, 1, 'trabalhe-conosco.html deve possuir exatamente um H1');
  assert.ok(html.includes('<link rel="canonical" href="https://www.baken.com.br/trabalhe-conosco">'));
  assert.ok(html.includes('action="/send-candidatura.php"'));
  assert.ok(html.includes('enctype="multipart/form-data"'));
  assert.equal(html.includes('—'), false, 'trabalhe-conosco.html não deve conter em dash');
  assert.equal(/href=["']#["']/.test(html), false, 'trabalhe-conosco.html não deve conter href="#"');
  for (const emoji of ['🚀', '✨', '💡', '🔥', '💰', '📲', '📍', '🤝']) {
    assert.equal(html.includes(emoji), false, `Emoji proibido encontrado: ${emoji}`);
  }

  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);

  const publicPages = [
    'index.html',
    'sobre.html',
    'servicos.html',
    'obras.html',
    'blog.html',
    'contato.html',
    '404.html',
    'obrigado-formulario.html',
    'obrigado-whatsapp.html',
    'blog/antes-de-fechar-as-paredes.html',
    'blog/instal-show-2027.html',
    'blog/instalacoes-eletricas-edificios-alto-padrao.html',
    'blog/kits-instalacao-hidraulica-incendio.html',
    'blog/sistema-redux-esgoto-silencioso.html',
    'blog/sistemas-grooved-sprinklers-combate-incendio.html',
    'blog/combate-incendio-pressurizacao-escadas-alarme-cbmgo.html',
    'blog/barramento-blindado-subestacao-media-tensao.html',
    'blog/sistema-pex-hidraulica-predial.html',
  ];

  for (const page of publicPages) {
    const content = read(page);
    const matches = content.match(/href="\/trabalhe-conosco"/g) || [];
    assert.equal(matches.length, 2, `Esperado link /trabalhe-conosco apenas nos menus desktop e mobile em ${page}`);
  }
});

test('Integração HTTP local com router.php para /trabalhe-conosco e /send-candidatura.php', async (t) => {
  const port = await getFreePort();
  const tmpPrivateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'baken-careers-test-'));
  const proc = spawn('php', ['-S', `127.0.0.1:${port}`, 'router.php'], {
    cwd: ROOT,
    stdio: 'ignore',
    env: {
      ...process.env,
      APP_ENV: 'development',
      PRIVATE_DATA_DIR: tmpPrivateDir,
    },
  });

  t.after(() => {
    if (!proc.killed) proc.kill();
    fs.rmSync(tmpPrivateDir, { recursive: true, force: true });
  });

  await waitForServer(port);

  const pageRes = await request(port, '/trabalhe-conosco');
  assert.equal(pageRes.status, 200);
  assert.match(pageRes.headers['content-type'], /text\/html/);
  assert.ok(pageRes.body.includes('Trabalhe na Baken'));

  const redirectRes = await request(port, '/trabalhe-conosco.html');
  assert.equal(redirectRes.status, 301);
  assert.equal(redirectRes.headers.location, '/trabalhe-conosco');

  const getApiRes = await request(port, '/send-candidatura.php');
  assert.equal(getApiRes.status, 405);
  const getJson = JSON.parse(getApiRes.body);
  assert.equal(getJson.success, false);

  const invalidMultipart = buildMultipartBody(
    {
      vaga: 'encanador',
      nome: 'João 123',
      email: 'email-invalido',
      telefone: '(00) 99999-9999',
    },
    {
      name: 'curriculo',
      filename: 'curriculo.pdf',
      contentType: 'application/pdf',
      content: 'conteudo que nao e pdf',
    }
  );

  const postRes = await request(port, '/send-candidatura.php', {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${invalidMultipart.boundary}`,
      'Content-Length': String(invalidMultipart.body.length),
    },
    body: invalidMultipart.body,
  });

  assert.equal(postRes.status, 400);
  const postJson = JSON.parse(postRes.body);
  assert.equal(postJson.success, false);
  assert.ok(postJson.fieldErrors.nome);
  assert.ok(postJson.fieldErrors.email);
  assert.ok(postJson.fieldErrors.telefone);
  assert.ok(postJson.fieldErrors.curriculo);

  const spoofAndJsPdfMultipart = buildMultipartBody(
    {
      vaga: 'banco-de-talentos',
      nome: 'Maria Silva',
      email: 'teste@baken.com.br',
      telefone: '(62) 99650-9148',
    },
    {
      name: 'curriculo',
      filename: 'curriculo.pdf',
      contentType: 'application/pdf',
      content: '%PDF-1.4\n<< /JavaScript (alert(1)) >>\n%%EOF\n',
    }
  );

  const spoofRes = await request(port, '/send-candidatura.php', {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${spoofAndJsPdfMultipart.boundary}`,
      'Content-Length': String(spoofAndJsPdfMultipart.body.length),
    },
    body: spoofAndJsPdfMultipart.body,
  });

  assert.equal(spoofRes.status, 400);
  const spoofJson = JSON.parse(spoofRes.body);
  assert.equal(spoofJson.success, false);
  assert.ok(spoofJson.fieldErrors.email);
  assert.ok(spoofJson.fieldErrors.curriculo);

  // Dispara requisições acima do teto de 15/hora por IP para validar bloqueio HTTP 429.
  let rateLimitedRes = null;
  for (let i = 0; i < 15; i += 1) {
    const res = await request(port, '/send-candidatura.php', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${invalidMultipart.boundary}`,
        'Content-Length': String(invalidMultipart.body.length),
      },
      body: invalidMultipart.body,
    });
    if (res.status === 429) {
      rateLimitedRes = res;
      break;
    }
  }

  assert.ok(rateLimitedRes, 'Rate limit de requisições por IP deveria retornar HTTP 429');
  assert.equal(rateLimitedRes.headers['retry-after'], '3600');
  const rateJson = JSON.parse(rateLimitedRes.body);
  assert.equal(rateJson.success, false);
});
