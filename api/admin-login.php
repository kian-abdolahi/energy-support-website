<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['success' => false, 'error' => 'Method not allowed.'], 405);
}

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;
const LOCKOUT_MINUTES = 15;

$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$pdo = get_db();

try {
    // Housekeeping: drop attempt records older than an hour so this
    // table never grows unbounded. Cheap enough to run on every call.
    $pdo->exec("DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL 1 HOUR");

    // How many failed attempts from this IP inside the lockout window?
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM login_attempts
         WHERE ip_address = ? AND attempted_at > NOW() - INTERVAL " . WINDOW_MINUTES . " MINUTE"
    );
    $stmt->execute([$ip]);
    $recentFailures = (int) $stmt->fetchColumn();
} catch (PDOException $e) {
    $missingTable = strpos($e->getMessage(), "doesn't exist") !== false;
    json_out([
        'success' => false,
        'error' => $missingTable
            ? "The login_attempts table hasn't been created yet. Run sql/update-1-login-protection.sql in phpMyAdmin (SQL tab), then try again."
            : 'Could not check login attempts.',
    ], 500);
}

if ($recentFailures >= MAX_ATTEMPTS) {
    json_out([
        'success' => false,
        'error' => 'Too many failed login attempts. Please try again in ' . LOCKOUT_MINUTES . ' minutes.',
    ], 429);
}

$username = trim($_POST['username'] ?? '');
$password = $_POST['password'] ?? '';

if ($username === '' || $password === '') {
    json_out(['success' => false, 'error' => 'Username and password are required.'], 422);
}

$stmt = $pdo->prepare('SELECT id, password_hash FROM admin_users WHERE username = ? LIMIT 1');
$stmt->execute([$username]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    // Record the failed attempt, then respond (with a small fixed
    // delay so timing doesn't reveal whether the username existed).
    try {
        $stmt = $pdo->prepare('INSERT INTO login_attempts (ip_address) VALUES (?)');
        $stmt->execute([$ip]);
    } catch (PDOException $e) {
        // Table missing was already reported above on the read side —
        // don't block the (correctly rejected) response over the write.
    }
    usleep(300000);

    $remaining = MAX_ATTEMPTS - ($recentFailures + 1);
    $error = $remaining > 0
        ? 'Incorrect username or password. ' . $remaining . ' attempt(s) remaining before a temporary lockout.'
        : 'Incorrect username or password. Too many failed attempts — please wait ' . LOCKOUT_MINUTES . ' minutes.';

    json_out(['success' => false, 'error' => $error], 401);
}

// Successful login — clear this IP's failed-attempt history.
try {
    $stmt = $pdo->prepare('DELETE FROM login_attempts WHERE ip_address = ?');
    $stmt->execute([$ip]);
} catch (PDOException $e) {
    // Non-critical — the login itself already succeeded below.
}

session_regenerate_id(true);
$_SESSION['admin_id'] = $user['id'];
$_SESSION['admin_username'] = $username;

json_out(['success' => true]);
