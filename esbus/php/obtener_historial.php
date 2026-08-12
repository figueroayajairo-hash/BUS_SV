<?php
header('Content-Type: application/json');
require_once __DIR__ . DIRECTORY_SEPARATOR . 'conexión.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'historial_db.php';

$db = conectarPostgres();
if (!$db) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Error de conexión a la base de datos']);
    exit;
}

// GET obtenerHistorial.php?ruta=210  -> solo esa ruta
// GET obtenerHistorial.php           -> todas las rutas
$numeroRuta = trim($_GET['ruta'] ?? '');

$tablaHistorial = ensureHistorySchema($db);

if (!empty($numeroRuta)) {
    $query = 'SELECT hv.origen, hv.destino, hv.fecha, hv.hora, hv.fecha_hora, r.numero_ruta
              FROM ' . quoteIdentifier($db, $tablaHistorial) . ' hv
              LEFT JOIN public.rutas r ON r.id = hv.ruta_id
              WHERE r.numero_ruta = $1
              ORDER BY hv.fecha_hora DESC, hv.id DESC
              LIMIT 50';
    $result = pg_query_params($db, $query, [$numeroRuta]);
} else {
    $query = 'SELECT hv.origen, hv.destino, hv.fecha, hv.hora, hv.fecha_hora, r.numero_ruta
              FROM ' . quoteIdentifier($db, $tablaHistorial) . ' hv
              LEFT JOIN public.rutas r ON r.id = hv.ruta_id
              ORDER BY hv.fecha_hora DESC, hv.id DESC
              LIMIT 50';
    $result = pg_query($db, $query);
}

if (!$result) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Error al leer el historial: ' . pg_last_error($db)]);
    pg_close($db);
    exit;
}

$rutas = [];
while ($row = pg_fetch_assoc($result)) {
    $rutas[] = [
        'origin' => $row['origen'],
        'destination' => $row['destino'],
        'date' => $row['fecha_hora'] ?: ($row['fecha'] . ' ' . $row['hora']),
    ];
}

echo json_encode(['success' => true, 'rutas' => $rutas]);
pg_close($db);