<?php
header('Content-Type: application/json');
require_once __DIR__ . DIRECTORY_SEPARATOR . 'conexión.php';

$db = conectarPostgres();
if (!$db) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Error de conexión a la base de datos']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

$tablaHistorial = ensureHistorySchema($db);
$numeroRuta = trim($input['numeroRuta'] ?? $input['ruta'] ?? '');

if (!empty($numeroRuta)) {
    // Borra solo el historial de esa ruta
    $query  = 'DELETE FROM ' . quoteIdentifier($db, $tablaHistorial) . ' hv
               USING public.rutas r
               WHERE hv.ruta_id = r.id AND r.numero_ruta = $1';
    $result = pg_query_params($db, $query, [$numeroRuta]);
} else {
    // Borra todo el historial
    $query  = 'DELETE FROM ' . quoteIdentifier($db, $tablaHistorial);
    $result = pg_query($db, $query);
}

if ($result) {
    echo json_encode(['success' => true, 'message' => 'Historial limpiado correctamente']);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Error al limpiar el historial: ' . pg_last_error($db)]);
}

pg_close($db);