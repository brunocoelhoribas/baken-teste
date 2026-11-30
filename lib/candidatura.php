<?php

declare(strict_types=1);

const CAREERS_MAX_PDF_BYTES = 2097152;

const CAREERS_VALID_DDDS = [
    11, 12, 13, 14, 15, 16, 17, 18, 19,
    21, 22, 24, 27, 28,
    31, 32, 33, 34, 35, 37, 38,
    41, 42, 43, 44, 45, 46, 47, 48, 49,
    51, 53, 54, 55,
    61, 62, 63, 64, 65, 66, 67, 68, 69,
    71, 73, 74, 75, 77, 79,
    81, 82, 83, 84, 85, 86, 87, 88, 89,
    91, 92, 93, 94, 95, 96, 97, 98, 99,
];

const CAREERS_ALLOWED_VACANCIES = [
    'arquiteto' => 'Arquiteto',
    'contador' => 'Contador',
    'rh' => 'Recursos Humanos (RH)',
    'banco-de-talentos' => 'Banco de talentos (candidatura espontânea)',
];

function normalize_candidate_name(string $raw): string
{
    $collapsed = preg_replace('/\s+/u', ' ', trim($raw));
    return is_string($collapsed) ? $collapsed : trim($raw);
}

function validate_candidate_name(string $raw): array
{
    $name = normalize_candidate_name($raw);
    if ($name === '') {
        return ['valid' => false, 'value' => '', 'error' => 'Informe seu nome completo.'];
    }

    $length = function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name);
    if ($length < 3 || $length > 120) {
        return ['valid' => false, 'value' => $name, 'error' => 'O nome deve ter entre 3 e 120 caracteres.'];
    }

    if (!preg_match('/^\p{L}+(?: \p{L}+)*$/u', $name)) {
        return [
            'valid' => false,
            'value' => $name,
            'error' => 'Use apenas letras e espaços no nome, sem números ou caracteres especiais.',
        ];
    }

    $parts = explode(' ', $name);
    if (count($parts) < 2) {
        return ['valid' => false, 'value' => $name, 'error' => 'Informe nome e sobrenome.'];
    }

    return ['valid' => true, 'value' => $name, 'error' => null];
}

function validate_candidate_email(string $raw): array
{
    $email = trim($raw);
    if ($email === '') {
        return ['valid' => false, 'value' => '', 'error' => 'Informe seu e-mail.'];
    }

    if (preg_match('/[\r\n]/', $email) || strlen($email) > 254) {
        return ['valid' => false, 'value' => $email, 'error' => 'Informe um endereço de e-mail válido.'];
    }

    if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        return ['valid' => false, 'value' => $email, 'error' => 'Informe um endereço de e-mail válido.'];
    }

    $atPos = strrpos($email, '@');
    $domain = $atPos !== false ? strtolower(substr($email, $atPos + 1)) : '';
    if (!preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/i', $domain) || str_contains($domain, '..')) {
        return ['valid' => false, 'value' => $email, 'error' => 'Informe um endereço de e-mail válido.'];
    }

    if ($domain === 'baken.com.br' || str_ends_with($domain, '.baken.com.br')) {
        return ['valid' => false, 'value' => $email, 'error' => 'Use um endereço de e-mail pessoal para enviar sua candidatura.'];
    }

    return ['valid' => true, 'value' => $email, 'error' => null];
}

function extract_br_mobile_digits(string $raw): string
{
    $digits = preg_replace('/\D+/', '', $raw);
    if (!is_string($digits)) {
        return '';
    }

    if (strlen($digits) === 13 && str_starts_with($digits, '55')) {
        $digits = substr($digits, 2);
    }

    return $digits;
}

function validate_br_mobile_phone(string $raw): array
{
    $digits = extract_br_mobile_digits($raw);
    if ($digits === '') {
        return ['valid' => false, 'formatted' => '', 'digits' => '', 'error' => 'Informe seu número de celular com DDD.'];
    }

    if (strlen($digits) !== 11) {
        return [
            'valid' => false,
            'formatted' => $digits,
            'digits' => $digits,
            'error' => 'Informe um celular brasileiro válido com DDD e 11 dígitos.',
        ];
    }

    $ddd = (int) substr($digits, 0, 2);
    if (!in_array($ddd, CAREERS_VALID_DDDS, true)) {
        return [
            'valid' => false,
            'formatted' => $digits,
            'digits' => $digits,
            'error' => 'O DDD informado não é um código brasileiro válido.',
        ];
    }

    $subscriber = substr($digits, 2);
    if ($subscriber[0] !== '9' || $subscriber[1] === '0') {
        return [
            'valid' => false,
            'formatted' => $digits,
            'digits' => $digits,
            'error' => 'Informe um número de celular válido iniciado com 9.',
        ];
    }

    if (preg_match('/^(\d)\1{8}$/', $subscriber)) {
        return [
            'valid' => false,
            'formatted' => $digits,
            'digits' => $digits,
            'error' => 'Informe um número de celular válido.',
        ];
    }

    $formatted = sprintf('(%s) %s-%s', substr($digits, 0, 2), substr($digits, 2, 5), substr($digits, 7, 4));
    return ['valid' => true, 'formatted' => $formatted, 'digits' => $digits, 'error' => null];
}

function validate_vacancy_choice(?string $raw): array
{
    $slug = strtolower(trim((string) ($raw ?? '')));
    if ($slug === '' || !isset(CAREERS_ALLOWED_VACANCIES[$slug])) {
        $slug = 'banco-de-talentos';
    }

    return [
        'slug' => $slug,
        'label' => CAREERS_ALLOWED_VACANCIES[$slug],
    ];
}

function inspect_pdf_security(string $bytes): array
{
    if (!preg_match('/^%PDF-[12]\.\d/', $bytes) || !str_contains($bytes, '%%EOF')) {
        return ['valid' => false, 'error' => 'O arquivo enviado não possui estrutura de PDF íntegra.'];
    }

    // Bloqueia ações ativas, scripts embutidos e anexos ocultos frequentemente usados em phishing/exploits via PDF.
    if (preg_match('/\/(JavaScript|JS|Launch|AA|EmbeddedFile|RichMedia|SubmitForm|ImportData|GoToR|GoToE|XFA)(?=[\s\/<\[\(]|$)/i', $bytes)) {
        return ['valid' => false, 'error' => 'O PDF contém recursos ativos não permitidos. Exporte o currículo como PDF simples e tente novamente.'];
    }

    if (preg_match('/\/OpenAction\b.{0,160}\/(JavaScript|JS|Launch|URI|SubmitForm|GoToR|GoToE)\b/is', $bytes)) {
        return ['valid' => false, 'error' => 'O PDF contém recursos ativos não permitidos. Exporte o currículo como PDF simples e tente novamente.'];
    }

    return ['valid' => true, 'error' => null];
}

function validate_pdf_bytes(string $originalName, string $bytes, int $maxBytes = CAREERS_MAX_PDF_BYTES): array
{
    $extension = strtolower(pathinfo(trim($originalName), PATHINFO_EXTENSION));
    if ($extension !== 'pdf') {
        return ['valid' => false, 'error' => 'O currículo deve ser enviado exclusivamente no formato PDF (.pdf).'];
    }

    $size = strlen($bytes);
    if ($size === 0) {
        return ['valid' => false, 'error' => 'O arquivo PDF enviado está vazio.'];
    }

    if ($size > $maxBytes) {
        return ['valid' => false, 'error' => 'O currículo em PDF deve ter no máximo 2 MB.'];
    }

    // Valida a assinatura binária para impedir renomeação de outros arquivos para .pdf.
    if (!str_starts_with($bytes, '%PDF-')) {
        return ['valid' => false, 'error' => 'O arquivo selecionado não é um documento PDF válido.'];
    }

    if (class_exists('finfo')) {
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->buffer($bytes);
        if (is_string($mime) && $mime !== '' && !in_array($mime, ['application/pdf', 'application/x-pdf'], true)) {
            return ['valid' => false, 'error' => 'O tipo do arquivo não corresponde a um documento PDF válido.'];
        }
    }

    return inspect_pdf_security($bytes);
}

function careers_client_ip(): string
{
    $candidates = [];
    if (!empty($_SERVER['HTTP_X_VERCEL_FORWARDED_FOR']) && is_string($_SERVER['HTTP_X_VERCEL_FORWARDED_FOR'])) {
        $candidates[] = trim($_SERVER['HTTP_X_VERCEL_FORWARDED_FOR']);
    }
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR']) && is_string($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $parts = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
        if (isset($parts[0])) {
            $candidates[] = trim($parts[0]);
        }
    }
    if (!empty($_SERVER['REMOTE_ADDR']) && is_string($_SERVER['REMOTE_ADDR'])) {
        $candidates[] = trim($_SERVER['REMOTE_ADDR']);
    }

    foreach ($candidates as $ip) {
        if (filter_var($ip, FILTER_VALIDATE_IP) !== false) {
            return $ip;
        }
    }

    return 'unknown';
}

function careers_normalize_host(?string $urlOrHost): string
{
    if (!is_string($urlOrHost) || trim($urlOrHost) === '') {
        return '';
    }
    $parsedHost = str_contains($urlOrHost, '://')
        ? (string) parse_url($urlOrHost, PHP_URL_HOST)
        : trim($urlOrHost);
    $host = strtolower($parsedHost);
    return str_starts_with($host, 'www.') ? substr($host, 4) : $host;
}

function careers_origin_allowed(string $appUrl, string $appEnv): bool
{
    if ($appEnv === 'development') {
        return true;
    }

    $expectedHost = careers_normalize_host($appUrl);
    if ($expectedHost === '') {
        return false;
    }

    $origin = isset($_SERVER['HTTP_ORIGIN']) && is_string($_SERVER['HTTP_ORIGIN']) ? trim($_SERVER['HTTP_ORIGIN']) : '';
    $referer = isset($_SERVER['HTTP_REFERER']) && is_string($_SERVER['HTTP_REFERER']) ? trim($_SERVER['HTTP_REFERER']) : '';

    if ($origin !== '') {
        return careers_normalize_host($origin) === $expectedHost;
    }
    if ($referer !== '') {
        return careers_normalize_host($referer) === $expectedHost;
    }

    $secFetchSite = isset($_SERVER['HTTP_SEC_FETCH_SITE']) && is_string($_SERVER['HTTP_SEC_FETCH_SITE'])
        ? strtolower(trim($_SERVER['HTTP_SEC_FETCH_SITE']))
        : '';
    return $secFetchSite === 'same-origin';
}

function validate_pdf_upload(?array $file, int $maxBytes = CAREERS_MAX_PDF_BYTES): array
{
    if (!is_array($file) || !isset($file['error'])) {
        return ['valid' => false, 'bytes' => '', 'originalName' => '', 'error' => 'Anexe seu currículo em PDF.'];
    }

    $errorCode = (int) $file['error'];
    if ($errorCode === UPLOAD_ERR_NO_FILE) {
        return ['valid' => false, 'bytes' => '', 'originalName' => '', 'error' => 'Anexe seu currículo em PDF.'];
    }

    if ($errorCode === UPLOAD_ERR_INI_SIZE || $errorCode === UPLOAD_ERR_FORM_SIZE) {
        return ['valid' => false, 'bytes' => '', 'originalName' => '', 'error' => 'O currículo em PDF deve ter no máximo 2 MB.'];
    }

    if ($errorCode !== UPLOAD_ERR_OK) {
        return ['valid' => false, 'bytes' => '', 'originalName' => '', 'error' => 'Não foi possível receber o arquivo enviado. Tente novamente.'];
    }

    $tmpPath = isset($file['tmp_name']) && is_string($file['tmp_name']) ? $file['tmp_name'] : '';
    $originalName = isset($file['name']) && is_string($file['name']) ? $file['name'] : '';

    if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
        return ['valid' => false, 'bytes' => '', 'originalName' => $originalName, 'error' => 'Falha ao processar o arquivo enviado.'];
    }

    $bytes = @file_get_contents($tmpPath);
    if (!is_string($bytes)) {
        return ['valid' => false, 'bytes' => '', 'originalName' => $originalName, 'error' => 'Não foi possível ler o arquivo enviado.'];
    }

    $check = validate_pdf_bytes($originalName, $bytes, $maxBytes);
    if (!$check['valid']) {
        return ['valid' => false, 'bytes' => '', 'originalName' => $originalName, 'error' => $check['error']];
    }

    return [
        'valid' => true,
        'bytes' => $bytes,
        'originalName' => basename($originalName),
        'error' => null,
    ];
}

function build_safe_attachment_filename(string $candidateName): string
{
    $map = [
        'Á' => 'a', 'À' => 'a', 'Â' => 'a', 'Ã' => 'a', 'Ä' => 'a',
        'á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a',
        'É' => 'e', 'È' => 'e', 'Ê' => 'e', 'Ë' => 'e',
        'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
        'Í' => 'i', 'Ì' => 'i', 'Î' => 'i', 'Ï' => 'i',
        'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i',
        'Ó' => 'o', 'Ò' => 'o', 'Ô' => 'o', 'Õ' => 'o', 'Ö' => 'o',
        'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o',
        'Ú' => 'u', 'Ù' => 'u', 'Û' => 'u', 'Ü' => 'u',
        'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u',
        'Ç' => 'c', 'ç' => 'c', 'Ñ' => 'n', 'ñ' => 'n',
    ];
    $ascii = strtr($candidateName, $map);
    if (function_exists('iconv')) {
        $converted = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $ascii);
        if (is_string($converted) && $converted !== '') {
            $ascii = $converted;
        }
    }

    $slug = strtolower($ascii);
    $slug = (string) preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim($slug, '-');
    if (strlen($slug) > 60) {
        $slug = rtrim(substr($slug, 0, 60), '-');
    }

    return $slug !== '' ? 'curriculo-' . $slug . '.pdf' : 'curriculo-candidato.pdf';
}

function build_candidatura_email_html(array $data): string
{
    $esc = static fn(string $val): string => htmlspecialchars($val, ENT_QUOTES, 'UTF-8');

    $vaga = $esc((string) ($data['vaga'] ?? 'Banco de talentos (candidatura espontânea)'));
    $nome = $esc((string) ($data['nome'] ?? ''));
    $email = $esc((string) ($data['email'] ?? ''));
    $telefone = $esc((string) ($data['telefone'] ?? ''));
    $digits = preg_replace('/\D+/', '', (string) ($data['digits'] ?? '')) ?: '';
    $arquivo = $esc((string) ($data['arquivo'] ?? 'curriculo.pdf'));
    $dataEnvio = $esc((string) ($data['data_envio'] ?? date('d/m/Y H:i:s')));

    $whatsappLink = $digits !== ''
        ? ' &middot; <a href="https://wa.me/55' . $digits . '" style="color:#C8102E;text-decoration:none;">Abrir no WhatsApp</a>'
        : '';

    return '
      <div style="background:#FFFBEB;border:1px solid #FDE68A;border-left:3px solid #B45309;padding:10px 14px;margin-bottom:18px;font-size:13px;line-height:1.5;color:#78350F;">
        <strong>Origem externa:</strong> candidatura recebida pelo formulário público do site. Confirme os dados antes de responder ou acessar links presentes no currículo.
      </div>

      <div style="background:#f9f9f7;border-left:3px solid #C8102E;padding:12px 16px;margin-bottom:22px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#555555;font-weight:700;margin-bottom:4px;">Vaga de interesse</div>
        <div style="font-size:16px;font-weight:600;color:#0F0F0F;">' . $vaga . '</div>
      </div>

      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ecece8;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#555555;font-weight:700;margin-bottom:3px;">Nome completo</div>
            <div style="font-size:15px;color:#0F0F0F;">' . $nome . '</div>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ecece8;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#555555;font-weight:700;margin-bottom:3px;">E-mail</div>
            <div style="font-size:15px;"><a href="mailto:' . $email . '" style="color:#C8102E;text-decoration:none;">' . $email . '</a></div>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ecece8;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#555555;font-weight:700;margin-bottom:3px;">Celular</div>
            <div style="font-size:15px;color:#0F0F0F;"><a href="tel:+55' . $digits . '" style="color:#0F0F0F;text-decoration:none;">' . $telefone . '</a>' . $whatsappLink . '</div>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#555555;font-weight:700;margin-bottom:3px;">Currículo anexado (PDF)</div>
            <div style="font-size:15px;color:#0F0F0F;">' . $arquivo . '</div>
          </td>
        </tr>
      </table>

      <p style="margin:20px 0 0;font-size:12px;color:#555555;">
        Candidatura enviada pelo formulário Trabalhe Conosco em ' . $dataEnvio . '. O currículo não foi armazenado no servidor.
      </p>
    ';
}
