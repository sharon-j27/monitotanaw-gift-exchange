<?php
require __DIR__ . '/db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$user = require_login();
require_role('organizer');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    method_not_allowed();
}

$groupId = (int)($_GET['group_id'] ?? 0);
$group = owned_group($groupId, $user);

$st = db()->prepare("
    SELECT u.id, u.name, u.email
    FROM users u
    WHERE u.role = 'participant'
    AND NOT EXISTS (
        SELECT 1
        FROM participants p
        WHERE p.group_id = ?
        AND p.user_id = u.id
    )
    ORDER BY u.name
");

$st->execute([$group['id']]);

out(['data' => $st->fetchAll()]);
