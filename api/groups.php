<?php
// Groups: organizers = full CRUD on their own groups. Participants = read-only on groups they joined.
require __DIR__ . '/db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$user = require_login();
$id = (int)($_GET['id'] ?? 0);

function validate_group(array $in): array {
    $name = trim((string)($in['group_name'] ?? ''));
    $budget = $in['budget'] ?? null;
    $date = (string)($in['exchange_date'] ?? '');
    if ($name === '' || mb_strlen($name) > 100) err('group_name is required (max 100 characters)', 422);
    if (!is_numeric($budget) || $budget <= 0) err('budget must be a number greater than 0', 422);
    if (!valid_date($date)) err('exchange_date must be YYYY-MM-DD', 422);
    return [$name, (float)$budget, $date];
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if ($user['role'] === 'organizer') {
            $where = 'g.organizer_id = ?'; $args = [$user['id']];
        } else {
            $where = 'g.id IN (SELECT group_id FROM participants WHERE user_id = ?)'; $args = [$user['id']];
        }
        if ($id) { $where .= ' AND g.id = ?'; $args[] = $id; }
        if (!empty($_GET['q']))      { $where .= ' AND g.group_name LIKE ?'; $args[] = '%' . $_GET['q'] . '%'; }
        if (!empty($_GET['status']) && in_array($_GET['status'], ['open', 'locked'], true)) {
            $where .= ' AND g.status = ?'; $args[] = $_GET['status'];
        }
        [$page, $per, $off] = page_params();
        $c = db()->prepare("SELECT COUNT(*) FROM gift_groups g WHERE $where");
        $c->execute($args);
        $total = (int)$c->fetchColumn();
        $st = db()->prepare(
            "SELECT g.id, g.group_name, g.budget, g.exchange_date, g.status, g.organizer_id,
                    (SELECT COUNT(*) FROM participants p WHERE p.group_id = g.id) AS participant_count,
                    (SELECT p2.id FROM participants p2 WHERE p2.group_id = g.id AND p2.user_id = ?) AS my_participant_id
             FROM gift_groups g WHERE $where ORDER BY g.exchange_date, g.id LIMIT $per OFFSET $off");
        $st->execute(array_merge([$user['id']], $args));
        $rows = $st->fetchAll();
        if ($id && !$rows) err('Group not found', 404);
        out(paged($rows, $total, $page, $per));

    case 'POST':
        require_role('organizer');
        [$name, $budget, $date] = validate_group(body());
        db()->prepare('INSERT INTO gift_groups (group_name, budget, exchange_date, organizer_id) VALUES (?,?,?,?)')
            ->execute([$name, $budget, $date, $user['id']]);
        out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        require_role('organizer');
        if (!$id) err('id is required', 422);
        $g = owned_group($id, $user);
        if ($g['status'] === 'locked') err('This group is locked and can no longer be edited', 409);
        [$name, $budget, $date] = validate_group(body());
        db()->prepare('UPDATE gift_groups SET group_name = ?, budget = ?, exchange_date = ? WHERE id = ?')
            ->execute([$name, $budget, $date, $id]);
        out(['message' => 'Group updated']);

    case 'DELETE':
        require_role('organizer');
        if (!$id) err('id is required', 422);
        owned_group($id, $user);
        db()->prepare('DELETE FROM gift_groups WHERE id = ?')->execute([$id]);
        out(['message' => 'Group deleted']);

    default:
        method_not_allowed();
}