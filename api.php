<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

define(
    'DATA_FILE',
    getenv('EXPENSE_DATA_FILE') ?: (__DIR__ . DIRECTORY_SEPARATOR . 'expenses.json')
);

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function ensureDataFile(): void
{
    $dir = dirname(DATA_FILE);
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }

    if (!file_exists(DATA_FILE)) {
        file_put_contents(DATA_FILE, "[]", LOCK_EX);
    }
}

function readExpenses(): array
{
    ensureDataFile();
    $raw = file_get_contents(DATA_FILE);

    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function writeExpenses(array $expenses): bool
{
    $json = json_encode($expenses, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    return $json !== false && file_put_contents(DATA_FILE, $json, LOCK_EX) !== false;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    respond(200, [
        'success' => true,
        'expenses' => readExpenses(),
    ]);
}

if ($method !== 'POST') {
    respond(405, ['success' => false, 'message' => 'Only GET and POST are allowed.']);
}

$payload = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($payload)) {
    respond(400, ['success' => false, 'message' => 'Invalid JSON payload.']);
}

$action = $payload['action'] ?? '';
$expenses = readExpenses();

if ($action === 'add') {
    $date = trim((string)($payload['date'] ?? ''));
    $title = trim((string)($payload['title'] ?? ''));
    $amount = (float)($payload['amount'] ?? 0);

    if ($date === '' || $title === '' || $amount <= 0) {
        respond(422, ['success' => false, 'message' => 'Date, title, and valid amount are required.']);
    }

    try {
        $id = bin2hex(random_bytes(8));
    } catch (Exception $e) {
        $id = uniqid('exp_', true);
    }

    $expenses[] = [
        'id' => $id,
        'date' => $date,
        'title' => $title,
        'amount' => $amount,
    ];

    if (!writeExpenses($expenses)) {
        respond(500, ['success' => false, 'message' => 'Failed to save expense data.']);
    }

    respond(201, ['success' => true, 'expenses' => $expenses]);
}

if ($action === 'delete') {
    $id = trim((string)($payload['id'] ?? ''));
    if ($id === '') {
        respond(422, ['success' => false, 'message' => 'Expense id is required.']);
    }

    $filtered = array_values(array_filter($expenses, static fn(array $item): bool => (string)($item['id'] ?? '') !== $id));

    if (count($filtered) === count($expenses)) {
        respond(404, ['success' => false, 'message' => 'Expense not found.']);
    }

    if (!writeExpenses($filtered)) {
        respond(500, ['success' => false, 'message' => 'Failed to update expense data.']);
    }

    respond(200, ['success' => true, 'expenses' => $filtered]);
}

respond(400, ['success' => false, 'message' => 'Invalid action.']);
