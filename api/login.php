<?php
// POST {username,password} = login | GET = who am I | DELETE = logout
require __DIR__ . '/db.php';
require __DIR__ . '/_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        out(['user' => require_login()]);
    case 'POST':
        $in = body();
        $username = trim((string)($in['username'] ?? ''));
        $password = (string)($in['password'] ?? '');
        if ($username === '' || $password === '') err('Username and password are required', 422);
        $st = db()->prepare('SELECT * FROM users WHERE username = ?');
        $st->execute([$username]);
        $u = $st->fetch();
        if (!$u || !password_verify($password, $u['password_hash'])) err('Invalid username or password', 401);
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int)$u['id'];
        out(['user' => ['id' => (int)$u['id'], 'username' => $u['username'], 'name' => $u['name'],
                        'email' => $u['email'], 'role' => $u['role']]]);
    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        out(['message' => 'Logged out']);
    default:
        method_not_allowed();
}