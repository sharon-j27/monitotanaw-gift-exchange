<?php
// Wish lists. Participants only.
//  GET                      -> my own items (optional ?q=, paging)
//  GET ?participant_id=X    -> allowed only if X is mine OR X is the person I drew
//  POST / PUT / DELETE      -> only on my own items
// Organizers get 403 everywhere: wish lists stay private.
require __DIR__ . '/db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$user = require_role('participant');
$id = (int)($_GET['id'] ?? 0);

function clean_item(array $in): array {
    $name  = trim((string)($in['item_name'] ?? ''));
    $desc  = isset($in['description']) ? trim((string)$in['description']) : null;
    $color = isset($in['preferred_color']) ? trim((string)$in['preferred_color']) : null;
    $price = $in['estimated_price'] ?? null;
    if ($name === '' || mb_strlen($name) > 120) err('item_name is required (max 120 characters)', 422);
    if ($price !== null && $price !== '' && (!is_numeric($price) || $price < 0)) err('estimated_price must be 0 or more', 422);
    return [$name, $desc ?: null, $color ?: null, ($price === '' || $price === null) ? null : (float)$price];
}

function own_item(int $id, array $user): array {
    $st = db()->prepare('SELECT w.*, p.user_id FROM wish_lists w JOIN participants p ON p.id = w.participant_id WHERE w.id = ?');
    $st->execute([$id]);
    $w = $st->fetch() ?: err('Wish list item not found', 404);
    if ((int)$w['user_id'] !== (int)$user['id']) err('This is not your wish list item', 403);
    return $w;
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $pid = (int)($_GET['participant_id'] ?? 0);
        if ($pid) {
            $st = db()->prepare('SELECT user_id FROM participants WHERE id = ?');
            $st->execute([$pid]);
            $owner = $st->fetchColumn();
            if ($owner === false) err('Participant not found', 404);
            $mine = ((int)$owner === (int)$user['id']);
            if (!$mine && !is_my_recipient($pid, $user)) err('You can only see your own list and your recipient\'s list', 403);
            $where = 'w.participant_id = ?'; $args = [$pid];
        } else {
            $where = 'p.user_id = ?'; $args = [$user['id']];
        }
        if (!empty($_GET['q'])) { $where .= ' AND w.item_name LIKE ?'; $args[] = '%' . $_GET['q'] . '%'; }
        [$page, $per, $off] = page_params();
        $from = 'FROM wish_lists w JOIN participants p ON p.id = w.participant_id';
        $c = db()->prepare("SELECT COUNT(*) $from WHERE $where");
        $c->execute($args);
        $total = (int)$c->fetchColumn();
        $st = db()->prepare("SELECT w.id, w.participant_id, w.item_name, w.description, w.preferred_color, w.estimated_price
                             $from WHERE $where ORDER BY w.id LIMIT $per OFFSET $off");
        $st->execute($args);
        out(paged($st->fetchAll(), $total, $page, $per));

        case 'POST':
        $in = body();
        $pid = (int)($in['participant_id'] ?? 0);
        if (!$pid && !empty($in['group_id'])) {
            $st = db()->prepare('SELECT id FROM participants WHERE group_id = ? AND user_id = ?');
            $st->execute([(int)$in['group_id'], $user['id']]);
            $pid = (int)$st->fetchColumn();
        }
        $p = own_participant($pid, $user);
        [$name, $desc, $color, $price] = clean_item($in);
        db()->prepare('INSERT INTO wish_lists (participant_id, item_name, description, preferred_color, estimated_price) VALUES (?,?,?,?,?)')
            ->execute([$p['id'], $name, $desc, $color, $price]);
        out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        if (!$id) err('id is required', 422);
        own_item($id, $user);
        [$name, $desc, $color, $price] = clean_item(body());
        db()->prepare('UPDATE wish_lists SET item_name = ?, description = ?, preferred_color = ?, estimated_price = ? WHERE id = ?')
            ->execute([$name, $desc, $color, $price, $id]);
        out(['message' => 'Item updated']);

    case 'DELETE':
        if (!$id) err('id is required', 422);
        own_item($id, $user);
        db()->prepare('DELETE FROM wish_lists WHERE id = ?')->execute([$id]);
        out(['message' => 'Item deleted']);

    default:
        method_not_allowed();
}