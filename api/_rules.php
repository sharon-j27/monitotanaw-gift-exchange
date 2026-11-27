<?php
// Helper (never called directly). Business rules and lookups shared by endpoints.
require_once __DIR__ . '/_auth.php';

/** ?page=1&per_page=10 (max 50) -> [page, perPage, offset] */
function page_params(): array {
    $page = max(1, (int)($_GET['page'] ?? 1));
    $per  = min(50, max(1, (int)($_GET['per_page'] ?? 10)));
    return [$page, $per, ($page - 1) * $per];
}

function paged(array $rows, int $total, int $page, int $per): array {
    return ['data' => $rows, 'total' => $total, 'page' => $page, 'per_page' => $per,
            'pages' => (int)ceil($total / $per)];
}

function valid_date(?string $d): bool {
    $x = DateTime::createFromFormat('Y-m-d', (string)$d);
    return $x && $x->format('Y-m-d') === $d;
}

/** Load a group; 404 if missing. */
function get_group(int $id): array {
    $st = db()->prepare('SELECT * FROM gift_groups WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: err('Group not found', 404);
}

/** Group must belong to this organizer, else 403. */
function owned_group(int $id, array $user): array {
    $g = get_group($id);
    if ((int)$g['organizer_id'] !== (int)$user['id']) err('This is not your group', 403);
    return $g;
}

/** Participant row belonging to the logged-in participant (or 403/404). */
function own_participant(int $participantId, array $user): array {
    $st = db()->prepare('SELECT * FROM participants WHERE id = ?');
    $st->execute([$participantId]);
    $p = $st->fetch() ?: err('Participant not found', 404);
    if ((int)$p['user_id'] !== (int)$user['id']) err('This is not your participant record', 403);
    return $p;
}

/** Is $receiverParticipantId the person this user must give a gift to? */
function is_my_recipient(int $receiverParticipantId, array $user): bool {
    $st = db()->prepare(
        'SELECT 1 FROM draws d JOIN participants g ON g.id = d.giver_id
         WHERE g.user_id = ? AND d.receiver_id = ?');
    $st->execute([$user['id'], $receiverParticipantId]);
    return (bool)$st->fetchColumn();
}

/** Random order using a CSPRNG (Fisher-Yates). */
function secure_shuffle(array $a): array {
    for ($i = count($a) - 1; $i > 0; $i--) {
        $j = random_int(0, $i);
        [$a[$i], $a[$j]] = [$a[$j], $a[$i]];
    }
    return $a;
}

/**
 * Derangement by one big cycle: shuffle, then each person gives to the next
 * (last gives to first). Nobody can get themselves when there are 2+ people.
 * Returns [giverId => receiverId].
 */
function make_assignments(array $participantIds): array {
    $order = secure_shuffle($participantIds);
    $n = count($order);
    $map = [];
    for ($i = 0; $i < $n; $i++) $map[$order[$i]] = $order[($i + 1) % $n];
    return $map;
}