
<?php

// ==========================================
// DATABASE CONFIGURATION
// ==========================================

$configFile = __DIR__ . '/config.local.php';

if (!file_exists($configFile)) {
    http_response_code(500);
    exit('Database configuration file not found.');
}

$config = require $configFile;


// ==========================================
// DATABASE CONNECTION
// ==========================================

function db(): PDO
{
    global $config;

    $host = $config['db_host'];
    $database = $config['db_name'];
    $username = $config['db_user'];
    $password = $config['db_pass'];

    $dsn = "mysql:host={$host};dbname={$database};charset=utf8mb4";

    try {
        return new PDO($dsn, $username, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]);

    } catch (PDOException $e) {

        error_log('Database connection failed: ' . $e->getMessage());

        http_response_code(500);
        exit('Database connection failed.');
    }
}


// ==========================================
// JSON RESPONSE HELPER
// ==========================================

function json_out(array $data, int $status = 200): void
{
    http_response_code($status);

    header('Content-Type: application/json; charset=utf-8');

    echo json_encode($data);
    exit;
}
