<?php
// KEY FEATURE.
//  POST {group_id}      organizer only: lock the group and run the draw ONCE.
//                       Response never reveals who drew whom.
//  GET  ?group_id=X     participant only: my recipient + their wish list.
//  GET as organizer     403 always.
require __DIR__ . '/db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'POST':
        $user = require_role('organizer');
        $groupId = (int)(body()['group_id'] ?? 0);
        if (!$groupId) err('group_id is required', 422);

        $pdo = db();
        $pdo->beginTransaction();
        try {
            // Lock the group row so two clicks / two requests cannot both run the draw.
            $st = $pdo->prepare('SELECT * FROM gift_groups WHERE id = ? FOR UPDATE');
            $st->execute([$groupId]);
            $g = $st->fetch();
            if (!$g) { $pdo->rollBack(); err('Group not found', 404); }
            if ((int)$g['organizer_id'] !== (int)$user['id']) { $pdo->rollBack(); err('This is not your group', 403); }
            if ($g['status'] === 'locked') { $pdo->rollBack(); err('The draw was already done for this group', 409); }

            $st = $pdo->prepare('SELECT id FROM participants WHERE group_id = ?');
            $st->execute([$groupId]);
            $ids = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
            if (count($ids) < 2) { $pdo->rollBack(); err('At least 2 participants are needed to run the draw', 422); }

            $map = make_assignments($ids);
            $ins = $pdo->prepare('INSERT INTO draws (group_id, giver_id, receiver_id) VALUES (?,?,?)');
            foreach ($map as $giver => $receiver) {
                if ($giver === $receiver) throw new RuntimeException('Self-assignment detected');
                $ins->execute([$groupId, $giver, $receiver]);
            }
            $pdo->prepare("UPDATE gift_groups SET status = 'locked' WHERE id = ?")->execute([$groupId]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            err('Draw failed, nothing was saved', 500);
        }
        out(['message' => 'Draw complete. Group is now locked.', 'group_id' => $groupId,
             'status' => 'locked', 'participants_drawn' => count($ids)]);   // no giver/receiver data!

    case 'GET':
        $user = require_login();
        if ($user['role'] === 'organizer') err('Organizers cannot see who drew whom', 403);
        $groupId = (int)($_GET['group_id'] ?? 0);
        if (!$groupId) err('group_id is required', 422);

        $st = db()->prepare(
            'SELECT r.id, r.first_name, r.last_name, g.group_name, g.budget, g.exchange_date
             FROM participants me
             JOIN draws d ON d.giver_id = me.id
             JOIN participants r ON r.id = d.receiver_id
             JOIN gift_groups g ON g.id = me.group_id
             WHERE me.user_id = ? AND me.group_id = ?');
        $st->execute([$user['id'], $groupId]);
        $r = $st->fetch();
        if (!$r) err('No recipient yet: the draw has not been run, or you are not in this group', 404);

        $w = db()->prepare('SELECT id, item_name, description, preferred_color, estimated_price
                            FROM wish_lists WHERE participant_id = ? ORDER BY id');
        $w->execute([$r['id']]);
        out(['recipient' => ['participant_id' => (int)$r['id'], 'first_name' => $r['first_name'], 'last_name' => $r['last_name']],
             'group' => ['name' => $r['group_name'], 'budget' => $r['budget'], 'exchange_date' => $r['exchange_date']],
             'wish_list' => $w->fetchAll()]);

    default:
        method_not_allowed();
}