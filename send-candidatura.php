<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/lib/security.php';
require_once __DIR__ . '/lib/candidatura.php';
require_once __DIR__ . '/lib/mailer.php';

function careers_enforce_rate_limit(string $action, string $subject, int $limit, int $window, string $message): void
{
    try {
        $allowed = rate_limit_for($action, $subject, $limit, $window);
    } catch (Throwable $exception) {
        error_log('Falha no rate limiting de candidatura (' . $action . '): ' . $exception->getMessage());
        return;
    }

    if (!$allowed) {
        http_response_code(429);
        header('Retry-After: ' . $window);
        echo json_encode([
            'success' => false,
            'message' => $message,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Método de requisição inválido.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!careers_origin_allowed(APP_URL, APP_ENV)) {
    http_response_code(403);
    echo json_encode([
        'success' => false,
        'message' => 'Origem da requisição não autorizada.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$requestIp = careers_client_ip();
careers_enforce_rate_limit(
    'careers_req_ip',
    $requestIp,
    15,
    3600,
    'Muitas tentativas em sequência. Aguarde alguns minutos antes de tentar novamente.'
);

// Quando post_max_size é excedido, o PHP esvazia $_POST e $_FILES mantendo CONTENT_LENGTH.
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0 && $_POST === [] && $_FILES === []) {
    http_response_code(413);
    echo json_encode([
        'success' => false,
        'message' => 'O arquivo enviado excede o limite máximo de 2 MB.',
        'fieldErrors' => [
            'curriculo' => 'O currículo em PDF deve ter no máximo 2 MB.',
        ],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (trim((string) ($_POST['empresa_site'] ?? '')) !== '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Não foi possível validar sua solicitação.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (defined('RECAPTCHA_SECRET_KEY') && RECAPTCHA_SECRET_KEY !== '' && RECAPTCHA_SECRET_KEY !== 'SUA_SECRET_KEY_AQUI') {
    $recaptchaToken = isset($_POST['g-recaptcha-response']) ? trim((string) $_POST['g-recaptcha-response']) : '';
    if ($recaptchaToken === '') {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Falha na verificação de segurança. Atualize a página e tente novamente.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';
    $postData = http_build_query([
        'secret' => RECAPTCHA_SECRET_KEY,
        'response' => $recaptchaToken,
        'remoteip' => $requestIp !== 'unknown' ? $requestIp : ($_SERVER['REMOTE_ADDR'] ?? ''),
    ]);

    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-type: application/x-www-form-urlencoded\r\n",
            'content' => $postData,
            'timeout' => 5,
        ],
    ]);

    $response = @file_get_contents($verifyUrl, false, $context);
    $result = is_string($response) ? json_decode($response, true) : null;

    $actionMismatch = isset($result['action']) && $result['action'] !== 'submit_candidatura';
    $hostnameMismatch = APP_ENV === 'production'
        && isset($result['hostname'])
        && careers_normalize_host((string) $result['hostname']) !== careers_normalize_host(APP_URL);
    if (!is_array($result) || empty($result['success']) || $actionMismatch || $hostnameMismatch || (isset($result['score']) && (float) $result['score'] < RECAPTCHA_MIN_SCORE)) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'message' => 'Submissão bloqueada pelo filtro anti-spam.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

$tmpPath = isset($_FILES['curriculo']['tmp_name']) && is_string($_FILES['curriculo']['tmp_name'])
    ? $_FILES['curriculo']['tmp_name']
    : '';

try {
    $nameCheck = validate_candidate_name((string) ($_POST['nome'] ?? ''));
    $emailCheck = validate_candidate_email((string) ($_POST['email'] ?? ''));
    $phoneCheck = validate_br_mobile_phone((string) ($_POST['telefone'] ?? ''));
    $vacancy = validate_vacancy_choice(isset($_POST['vaga']) ? (string) $_POST['vaga'] : '');
    $pdfCheck = validate_pdf_upload($_FILES['curriculo'] ?? null);

    $fieldErrors = [];
    if (!$nameCheck['valid']) {
        $fieldErrors['nome'] = $nameCheck['error'];
    }
    if (!$emailCheck['valid']) {
        $fieldErrors['email'] = $emailCheck['error'];
    }
    if (!$phoneCheck['valid']) {
        $fieldErrors['telefone'] = $phoneCheck['error'];
    }
    if (!$pdfCheck['valid']) {
        $fieldErrors['curriculo'] = $pdfCheck['error'];
    }

    if ($fieldErrors !== []) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Revise os campos destacados antes de enviar sua candidatura.',
            'fieldErrors' => $fieldErrors,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $recipients = careers_notification_recipients();
    if ($recipients === []) {
        error_log('CAREERS_NOTIFICATION_EMAILS sem destinatários válidos.');
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Destinatário de recrutamento não configurado no servidor.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $normalizedEmail = strtolower($emailCheck['value']);
    $pdfHash = hash('sha256', $pdfCheck['bytes']);
    careers_enforce_rate_limit(
        'careers_send_ip',
        $requestIp,
        3,
        3600,
        'Você atingiu o limite de candidaturas por hora. Tente novamente mais tarde.'
    );
    careers_enforce_rate_limit(
        'careers_send_email',
        $normalizedEmail,
        2,
        86400,
        'Este e-mail já atingiu o limite diário de candidaturas.'
    );
    careers_enforce_rate_limit(
        'careers_dedup',
        $normalizedEmail . '|' . $pdfHash,
        1,
        86400,
        'Este currículo já foi enviado hoje com este e-mail. Nossa equipe já recebeu sua candidatura.'
    );
    careers_enforce_rate_limit(
        'careers_global',
        'site',
        40,
        3600,
        'Recebemos um alto volume de candidaturas neste momento. Tente novamente em alguns minutos.'
    );

    $attachmentName = build_safe_attachment_filename($nameCheck['value']);
    $subject = '[Trabalhe Conosco] Nova candidatura (' . $vacancy['label'] . ') - ' . $nameCheck['value'];
    $emailHtml = build_candidatura_email_html([
        'vaga' => $vacancy['label'],
        'nome' => $nameCheck['value'],
        'email' => $emailCheck['value'],
        'telefone' => $phoneCheck['formatted'],
        'digits' => $phoneCheck['digits'],
        'arquivo' => $attachmentName,
        'data_envio' => date('d/m/Y H:i:s'),
    ]);

    $sent = send_site_mail(
        $recipients,
        $subject,
        $emailHtml,
        $emailCheck['value'],
        $nameCheck['value'],
        [[
            'name' => $attachmentName,
            'contentType' => 'application/pdf',
            'content' => $pdfCheck['bytes'],
        ]],
        'Baken Construtora · Trabalhe Conosco'
    );

    if ($sent) {
        echo json_encode([
            'success' => true,
            'message' => 'Candidatura enviada com sucesso. Nossa equipe analisará seu currículo e entrará em contato caso haja aderência com a vaga.',
        ], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Não foi possível concluir o envio da candidatura neste momento. Tente novamente em instantes.',
        ], JSON_UNESCAPED_UNICODE);
    }
} finally {
    if ($tmpPath !== '' && is_file($tmpPath)) {
        @unlink($tmpPath);
    }
}
