<?php
require_once __DIR__ . '/db.php';

json_out([
    'success' => true,
    'authenticated' => is_admin_logged_in(),
    'username' => $_SESSION['admin_username'] ?? null,
]);
