<?php
// Helper (never called directly). Sessions, login checks, role checks, response shortcuts.
require_once __DIR__ . '/db.php';

// Never print PHP warnings/notices into the response (they break the JSON).
ini_set('display_errors', '0');
error_reporting(E_ALL);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

/** Send JSON and stop. */
if (!function_exists('out')) {
    function out($data, int $code = 200): void {
        if (ob_get_length()) ob_clean();            // drop any stray output before the JSON
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}

/** Send {"error": "..."} and stop. */
if (!function_exists('err')) {
    function err(string $msg, int $code): void { out(['error' => $msg], $code); }
}

/** JSON body as an array (never null). */
if (!function_exists('body')) {
    function body(): array {
        $raw = file_get_contents('php://input');
        $in = json_decode($raw ?: '', true);
        return is_array($in) ? $in : [];
    }
}

// Any uncaught crash becomes a JSON 500 instead of an HTML error page.
set_exception_handler(function (Throwable $e) {
    error_log($e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    out(['error' => 'Server error'], 500);
});

/** Logged-in user row (without password) or null. */
function current_user(): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $st = db()->prepare('SELECT id, username, name, email, role FROM users WHERE id = ?');
    $st->execute([$_SESSION['user_id']]);
    return $st->fetch() ?: null;
}

/** 401 if not logged in. */
function require_login(): array {
    $u = current_user();
    if (!$u) err('Please log in first', 401);
    return $u;
}

/** 401 if not logged in, 403 if role not allowed. */
function require_role(string ...$roles): array {
    $u = require_login();
    if (!in_array($u['role'], $roles, true)) err('Your role is not allowed to do this', 403);
    return $u;
}

function method_not_allowed(): void { err('Method not allowed', 405); }