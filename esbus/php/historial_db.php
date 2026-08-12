<?php
function quoteIdentifier($db, $identifier) {
    $identifier = trim((string) $identifier);
    if ($identifier === '') {
        return '""';
    }

    $parts = array_map(function ($part) {
        return '"' . str_replace('"', '""', trim($part)) . '"';
    }, explode('.', $identifier));

    return implode('.', $parts);
}

function tableExists($db, $tableName) {
    $result = pg_query_params($db, 'SELECT to_regclass($1) AS table_name', [$tableName]);
    if (!$result || pg_num_rows($result) === 0) {
        return false;
    }

    $row = pg_fetch_assoc($result);
    return !empty($row['table_name']);
}

function columnExists($db, $tableName, $columnName) {
    $query = 'SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3';
    $result = pg_query_params($db, $query, [explode('.', $tableName)[0] ?? 'public', explode('.', $tableName)[1] ?? $tableName, $columnName]);
    if (!$result) {
        return false;
    }

    return pg_num_rows($result) > 0;
}

function ensureRutasTable($db) {
    if (!tableExists($db, 'public.rutas')) {
        pg_query($db, 'CREATE TABLE public.rutas (id BIGSERIAL PRIMARY KEY, numero_ruta VARCHAR(50) NOT NULL UNIQUE)');
    }

    if (!columnExists($db, 'public.rutas', 'numero_ruta')) {
        pg_query($db, 'ALTER TABLE public.rutas ADD COLUMN numero_ruta VARCHAR(50)');
    }

    return true;
}

function ensureHistorialTable($db, $tableName) {
    if (!tableExists($db, $tableName)) {
        pg_query($db, 'CREATE TABLE ' . quoteIdentifier($db, $tableName) . ' (id BIGSERIAL PRIMARY KEY, ruta_id BIGINT, origen TEXT, destino TEXT, fecha DATE, hora TIME, fecha_hora TIMESTAMP)');
        return $tableName;
    }

    if (!columnExists($db, $tableName, 'ruta_id')) {
        pg_query($db, 'ALTER TABLE ' . quoteIdentifier($db, $tableName) . ' ADD COLUMN ruta_id BIGINT');
    }
    if (!columnExists($db, $tableName, 'origen')) {
        pg_query($db, 'ALTER TABLE ' . quoteIdentifier($db, $tableName) . ' ADD COLUMN origen TEXT');
    }
    if (!columnExists($db, $tableName, 'destino')) {
        pg_query($db, 'ALTER TABLE ' . quoteIdentifier($db, $tableName) . ' ADD COLUMN destino TEXT');
    }
    if (!columnExists($db, $tableName, 'fecha')) {
        pg_query($db, 'ALTER TABLE ' . quoteIdentifier($db, $tableName) . ' ADD COLUMN fecha DATE');
    }
    if (!columnExists($db, $tableName, 'hora')) {
        pg_query($db, 'ALTER TABLE ' . quoteIdentifier($db, $tableName) . ' ADD COLUMN hora TIME');
    }
    if (!columnExists($db, $tableName, 'fecha_hora')) {
        pg_query($db, 'ALTER TABLE ' . quoteIdentifier($db, $tableName) . ' ADD COLUMN fecha_hora TIMESTAMP');
    }

    return $tableName;
}

function resolveExistingTable($db, array $candidates) {
    foreach ($candidates as $candidate) {
        if (tableExists($db, $candidate)) {
            return $candidate;
        }
    }

    return $candidates[0] ?? 'public.historial_viajes';
}

function ensureHistorySchema($db) {
    ensureRutasTable($db);

    $tablaHistorial = resolveExistingTable($db, ['public.historial_viajes', 'public.historial', 'public.viajes_historial', 'public.historial_rutas']);
    if (!tableExists($db, $tablaHistorial)) {
        pg_query($db, 'CREATE TABLE ' . quoteIdentifier($db, $tablaHistorial) . ' (id BIGSERIAL PRIMARY KEY, ruta_id BIGINT, origen TEXT, destino TEXT, fecha DATE, hora TIME, fecha_hora TIMESTAMP)');
    }

    return ensureHistorialTable($db, $tablaHistorial);
}
