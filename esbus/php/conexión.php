<?php
function conectarPostgres() {
    $host = "localhost";
    $port = "5432";
    $dbname = "Buses_sv";
    $username = "postgres";
    $password = "software";

    $conn = pg_connect("host=$host port=$port dbname=$dbname user=$username password=$password");

    if (!$conn) {
        error_log('Error de conexión PostgreSQL: ');

        return null;
    }

    pg_set_client_encoding($conn, "UTF8");
    return $conn;
}