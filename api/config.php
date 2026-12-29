<?php
/**
 * ============================================================
 * DATABASE CREDENTIALS — fill these in with the values from
 * Hostinger hPanel → Databases → MySQL Databases.
 * ============================================================
 * DB_HOST is almost always "localhost" on Hostinger.
 * DB_NAME / DB_USER look like "u318860023_something".
 * DB_PASS is the password you set when creating the database.
 */
define('DB_HOST', 'localhost');
define('DB_NAME', 'REPLACE_WITH_YOUR_DB_NAME');
define('DB_USER', 'REPLACE_WITH_YOUR_DB_USER');
define('DB_PASS', 'Kian'); // EXAMPLE value – use the real password only on the server

/**
 * Session cookie settings — keeps the admin login working
 * correctly over HTTPS.
 */
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}
