<?php
require_once __DIR__ . '/conexion.php';

$conn = conectarPostgres();
if (!$conn) {
    die("Error de conexión: " . pg_last_error());
}

$result = pg_query($conn, "SELECT COUNT(*) FROM usuarios");
if (!$result) {
    echo "Error en consulta: " . pg_last_error($conn);
} else {
    $row = pg_fetch_row($result);
    echo "Conexión exitosa. Usuarios en la tabla: " . $row[0];
}

pg_close($conn);
?>