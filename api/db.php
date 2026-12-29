<?php
require_once __DIR__ . '/config.php';

/**
 * Returns a shared PDO connection, or sends a 500 JSON error
 * and exits if the connection fails (e.g. wrong credentials
 * still left as placeholders in config.php).
 */
function get_db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    try {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        // Force this connection's session timezone to UTC. Without this,
        // NOW() and every stored timestamp follow the hosting server's
        // default MySQL timezone (which varies by host and isn't
        // something we control) — pinning it to UTC here means the
        // frontend can always correctly interpret timestamps as UTC,
        // instead of silently being off by whatever offset the server
        // happens to be configured with.
        $pdo->exec("SET time_zone = '+00:00'");
        return $pdo;
    } catch (PDOException $e) {
        http_response_code(500);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'error' => 'Database connection failed. Check api/config.php credentials.',
        ]);
        exit;
    }
}

/** Sends a JSON response and stops execution. */
function json_out($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

/** True if the current visitor has a valid admin session. */
function is_admin_logged_in(): bool
{
    return !empty($_SESSION['admin_id']);
}

/** Stops the request with a 401 unless an admin session exists. */
function require_admin(): void
{
    if (!is_admin_logged_in()) {
        json_out(['success' => false, 'error' => 'Not authenticated.'], 401);
    }
}
