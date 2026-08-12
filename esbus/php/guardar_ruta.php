<?php
header('Content-Type: application/json');
require_once __DIR__ . DIRECTORY_SEPARATOR . 'conexión.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'historial_db.php';

function nombreRutaPorDefecto($numeroRuta) {
    $nombres = [
        '201' => 'TUDO Santa Ana - San Salvador',
        '210' => 'Ahuachapán - Apaneca',
        '214' => 'Ahuachapán - Santa Ana',
        '277' => 'Santa Ana - San Lorenzo (vía Atiquizaya)',
    ];

    return $nombres[$numeroRuta] ?? "Ruta $numeroRuta";
}

function getOrCreateRutaId($db, $numeroRuta, $nombreRuta = null) {
    $numeroRuta = trim((string) $numeroRuta);
    if ($numeroRuta === '') {
        return null;
    }

    $rutaQuery = "SELECT id FROM public.rutas WHERE numero_ruta = $1 LIMIT 1";
    $rutaResult = pg_query_params($db, $rutaQuery, [$numeroRuta]);

    if ($rutaResult && pg_num_rows($rutaResult) > 0) {
        return pg_fetch_result($rutaResult, 0, 'id');
    }

    if (empty($nombreRuta)) {
        $nombreRuta = nombreRutaPorDefecto($numeroRuta);
    }

    $insertQuery = "INSERT INTO public.rutas (numero_ruta, nombre_ruta) VALUES ($1, $2) RETURNING id";
    $insertResult = pg_query_params($db, $insertQuery, [$numeroRuta, $nombreRuta]);

    if ($insertResult && pg_num_rows($insertResult) > 0) {
        return pg_fetch_result($insertResult, 0, 'id');
    }

    return null;
}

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

$numeroRuta    = trim($input['numeroRuta'] ?? $input['ruta'] ?? '');
$nombreRuta    = trim($input['nombreRuta'] ?? '');
$origen        = trim($input['origen'] ?? '');
$destino       = trim($input['destino'] ?? '');
$fecha         = trim($input['fecha'] ?? '');
$hora          = trim($input['hora'] ?? '');
$fechaCompleta = trim($input['fechaCompleta'] ?? '');

if (empty($numeroRuta) || empty($origen) || empty($destino)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'numeroRuta, origen y destino son obligatorios']);
    exit;
}

if ($origen === $destino) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Origen y destino no pueden ser iguales']);
    exit;
}

if (empty($fecha)) {
    $fecha = date('Y-m-d');
}
if (empty($hora)) {
    $hora = date('H:i:s');
}
if (empty($fechaCompleta)) {
    $fechaCompleta = date('Y-m-d H:i:s');
}

// Resolver o crear el id de la ruta a partir de su número (210, 214, 201...)
$rutaId = getOrCreateRutaId($db, $numeroRuta, $nombreRuta);

if (!$rutaId) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => "No se pudo crear o resolver la ruta '$numeroRuta'"]);
    pg_close($db);
    exit;
}

$tablaHistorial = ensureHistorySchema($db);
$query = 'INSERT INTO ' . quoteIdentifier($db, $tablaHistorial) . ' (ruta_id, origen, destino, fecha, hora, fecha_hora)
          VALUES ($1, $2, $3, $4, $5, $6)';
$resultado = pg_query_params($db, $query, [$rutaId, $origen, $destino, $fecha, $hora, $fechaCompleta]);

if ($resultado) {
    echo json_encode(['success' => true, 'message' => 'Viaje guardado correctamente']);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Error al guardar los datos: ' . pg_last_error($db)]);
}

pg_close($db);