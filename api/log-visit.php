<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['success' => false, 'error' => 'Method not allowed.'], 405);
}

// Only accept known page slugs, so this can't be used to insert
// arbitrary junk data into the table.
$allowed_pages = ['home', 'about', 'services', 'industries', 'our-approach', 'contact'];
$page = trim($_POST['page'] ?? '');

if (!in_array($page, $allowed_pages, true)) {
    // Fail silently with a 204-style success — a visitor's browser
    // sending an unexpected value shouldn't surface an error to them.
    json_out(['success' => true]);
}

// A per-browser anonymous ID (see js/main.js) — lets the dashboard count
// unique devices instead of raw page views. Loosely validated (just a
// length/character cap) since it's never used in a way that trusts it
// for anything security-sensitive, only for grouping in COUNT(DISTINCT).
$visitorId = trim($_POST['visitor_id'] ?? '');
if ($visitorId !== '' && !preg_match('/^[A-Za-z0-9-]{1,64}$/', $visitorId)) {
    $visitorId = '';
}

$pdo = get_db();
try {
    $stmt = $pdo->prepare('INSERT INTO site_visits (page, visitor_id, visited_at) VALUES (:page, :visitor_id, NOW())');
    $stmt->execute([':page' => $page, ':visitor_id' => $visitorId !== '' ? $visitorId : null]);
} catch (PDOException $e) {
    // The visitor_id column hasn't been added yet (see
    // sql/update-3-visitor-id.sql) — keep logging the visit without it
    // rather than losing the visit entirely.
    $stmt = $pdo->prepare('INSERT INTO site_visits (page, visited_at) VALUES (:page, NOW())');
    $stmt->execute([':page' => $page]);
}

json_out(['success' => true]);
