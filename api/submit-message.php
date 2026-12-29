<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['success' => false, 'error' => 'Method not allowed.'], 405);
}

// Simple honeypot: a hidden field named "website" that real visitors
// never fill in. If it has a value, silently pretend success (so bots
// don't learn to look elsewhere) without touching the database.
if (!empty($_POST['website'])) {
    json_out(['success' => true]);
}

$name    = trim($_POST['name'] ?? '');
$company = trim($_POST['company'] ?? '');
$email   = trim($_POST['email'] ?? '');
$role    = trim($_POST['role'] ?? '');
$message = trim($_POST['message'] ?? '');

$errors = [];
if ($name === '' || mb_strlen($name) > 150) $errors[] = 'name';
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) $errors[] = 'email';
if ($message === '' || mb_strlen($message) > 5000) $errors[] = 'message';
if (mb_strlen($company) > 150) $errors[] = 'company';
if (mb_strlen($role) > 120) $errors[] = 'role';

if ($errors) {
    json_out(['success' => false, 'error' => 'Please check the following fields: ' . implode(', ', $errors)], 422);
}

$pdo = get_db();
$stmt = $pdo->prepare(
    'INSERT INTO contact_messages (name, company, email, role, message, status, created_at)
     VALUES (:name, :company, :email, :role, :message, "new", NOW())'
);
$stmt->execute([
    ':name' => $name,
    ':company' => $company !== '' ? $company : null,
    ':email' => $email,
    ':role' => $role !== '' ? $role : null,
    ':message' => $message,
]);

json_out(['success' => true]);
