<?php
// Participants. Organizer: full CRUD in own groups (only while the group is open).
// Participant: read-only list of names in groups they joined.
require __DIR__ . '/db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$user = require_login();
$id = (int)($_GET['id'] ?? 0);

function load_participant(int $id): array {
    $st = db()->prepare('SELECT * FROM participants WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: err('Participant not found', 404);
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $groupId = (int)($_GET['group_id'] ?? 0);
        if ($user['role'] === 'organizer') {
            $cols = 'p.id, p.group_id, p.user_id, p.first_name, p.last_name, p.email';
            $where = 'g.organizer_id = ?';
        } else {
            $cols = 'p.id, p.group_id, p.first_name, p.last_name';   // no emails for other participants
            $where = 'p.group_id IN (SELECT group_id FROM participants WHERE user_id = ?)';
        }
        $args = [$user['id']];
        if ($groupId) { $where .= ' AND p.group_id = ?'; $args[] = $groupId; }
        if ($id)      { $where .= ' AND p.id = ?';       $args[] = $id; }
        if (!empty($_GET['q'])) {
            $where .= ' AND (p.first_name LIKE ? OR p.last_name LIKE ?)';
            $args[] = '%' . $_GET['q'] . '%'; $args[] = '%' . $_GET['q'] . '%';
        }
        [$page, $per, $off] = page_params();
        $from = 'FROM participants p JOIN gift_groups g ON g.id = p.group_id';
        $c = db()->prepare("SELECT COUNT(*) $from WHERE $where");
        $c->execute($args);
        $total = (int)$c->fetchColumn();
        $st = db()->prepare("SELECT $cols $from WHERE $where ORDER BY p.last_name, p.first_name LIMIT $per OFFSET $off");
        $st->execute($args);
        $rows = $st->fetchAll();
        if ($id && !$rows) err('Participant not found', 404);
        out(paged($rows, $total, $page, $per));

    case 'POST':   // invite: {group_id, first_name, last_name, email, password?}
        require_role('organizer');
        $in = body();
        $g = owned_group((int)($in['group_id'] ?? 0), $user);
        if ($g['status'] === 'locked') err('The draw is done; participants can no longer be added', 409);
        $first = trim((string)($in['first_name'] ?? ''));
        $last  = trim((string)($in['last_name'] ?? ''));
        $email = trim((string)($in['email'] ?? ''));
        if ($first === '' || $last === '') err('first_name and last_name are required', 422);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) err('A valid email is required', 422);

        $pdo = db();
        $pdo->beginTransaction();
        $st = $pdo->prepare('SELECT id, role FROM users WHERE email = ?');
        $st->execute([$email]);
        $u = $st->fetch();
        if ($u) {
            if ($u['role'] !== 'participant') { $pdo->rollBack(); err('That email belongs to a non-participant account', 409); }
            $userId = (int)$u['id'];
        } else {
            $pw = (string)($in['password'] ?? '');
            if (strlen($pw) < 6) { $pdo->rollBack(); err('New participant needs a starting password (min 6 characters)', 422); }
            $username = strtolower(explode('@', $email)[0]);
            $chk = $pdo->prepare('SELECT 1 FROM users WHERE username = ?');
            $chk->execute([$username]);
            if ($chk->fetchColumn()) $username .= random_int(100, 999);
            $pdo->prepare('INSERT INTO users (username, name, email, password_hash, role) VALUES (?,?,?,?,?)')
                ->execute([$username, "$first $last", $email, password_hash($pw, PASSWORD_DEFAULT), 'participant']);
            $userId = (int)$pdo->lastInsertId();
        }
        $dup = $pdo->prepare('SELECT 1 FROM participants WHERE group_id = ? AND user_id = ?');
        $dup->execute([$g['id'], $userId]);
        if ($dup->fetchColumn()) { $pdo->rollBack(); err('This person is already in the group', 409); }
        $pdo->prepare('INSERT INTO participants (group_id, user_id, first_name, last_name, email) VALUES (?,?,?,?,?)')
            ->execute([$g['id'], $userId, $first, $last, $email]);
        $newId = (int)$pdo->lastInsertId();
        $pdo->commit();
        out(['id' => $newId, 'user_id' => $userId], 201);

    case 'PUT':    // {first_name, last_name}
        $u = require_role('organizer');
        if (!$id) err('id is required', 422);
        $p = load_participant($id);
        $g = owned_group((int)$p['group_id'], $u);
        if ($g['status'] === 'locked') err('This group is locked', 409);
        $in = body();
        $first = trim((string)($in['first_name'] ?? ''));
        $last  = trim((string)($in['last_name'] ?? ''));
        if ($first === '' || $last === '') err('first_name and last_name are required', 422);
        db()->prepare('UPDATE participants SET first_name = ?, last_name = ? WHERE id = ?')->execute([$first, $last, $id]);
        out(['message' => 'Participant updated']);

    case 'DELETE':
        $u = require_role('organizer');
        if (!$id) err('id is required', 422);
        $p = load_participant($id);
        $g = owned_group((int)$p['group_id'], $u);
        if ($g['status'] === 'locked') err('The draw is done; participants cannot be removed', 409);
        db()->prepare('DELETE FROM participants WHERE id = ?')->execute([$id]);
        out(['message' => 'Participant removed']);

    default:
        method_not_allowed();
}