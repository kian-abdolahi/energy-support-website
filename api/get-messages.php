<?php
require_once __DIR__ . '/db.php';
require_admin();

$pdo = get_db();
$rows = $pdo->query(
    'SELECT id, name, company, email, role, message, status, created_at
     FROM contact_messages
     ORDER BY created_at DESC'
)->fetchAll();

json_out(['success' => true, 'messages' => $rows]);
