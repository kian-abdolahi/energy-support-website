<?php
require_once __DIR__ . '/db.php';
require_admin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['success' => false, 'error' => 'Method not allowed.'], 405);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $input['action'] ?? '';
$pdo = get_db();

if ($action === 'mark_read') {
    $id = (int) ($input['id'] ?? 0);
    if (!$id) json_out(['success' => false, 'error' => 'Missing id.'], 422);
    $stmt = $pdo->prepare('UPDATE contact_messages SET status = "read" WHERE id = ?');
    $stmt->execute([$id]);
    json_out(['success' => true]);
}

if ($action === 'delete') {
    $id = (int) ($input['id'] ?? 0);
    if (!$id) json_out(['success' => false, 'error' => 'Missing id.'], 422);
    $stmt = $pdo->prepare('DELETE FROM contact_messages WHERE id = ?');
    $stmt->execute([$id]);
    json_out(['success' => true]);
}

if ($action === 'clear_all') {
    $pdo->exec('DELETE FROM contact_messages');
    json_out(['success' => true]);
}

json_out(['success' => false, 'error' => 'Unknown action.'], 422);
