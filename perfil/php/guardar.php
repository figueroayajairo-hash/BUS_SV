<?php
require_once __DIR__ . '/conexion.php';

try {
    $conn = conectarPostgres();
    if (!$conn) {
        throw new Exception("Error de conexión");
    }

    $nombre   = trim($_POST['nombre_usuario'] ?? '');
    $email    = trim($_POST['correo_electronico'] ?? '');
    $password = $_POST['contrasena'] ?? '';
    $foto     = null;

    if (empty($nombre) || empty($email) || empty($password)) {
        throw new Exception('Nombre, correo y contraseña son obligatorios.');
    }

    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);

    if (isset($_FILES['foto_perfil']) && $_FILES['foto_perfil']['error'] === UPLOAD_ERR_OK) {
        $ext = pathinfo($_FILES['foto_perfil']['name'], PATHINFO_EXTENSION);
        $filename = uniqid('perfil_', true) . '.' . $ext;
        $uploadDir = __DIR__ . '/../uploads/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        $destino = $uploadDir . $filename;
        if (move_uploaded_file($_FILES['foto_perfil']['tmp_name'], $destino)) {
            $foto = 'uploads/' . $filename;
        }
    }

    $sql = "INSERT INTO usuarios (nombre_usuario, correo_electronico, contrasena, foto_perfil_url) 
            VALUES ($1, $2, $3, $4)";
    
    $result = pg_prepare($conn, "insert_user", $sql);
    if (!$result) {
        throw new Exception("Error al preparar la consulta: " . pg_last_error($conn));
    }

    $result = pg_execute($conn, "insert_user", array($nombre, $email, $hashedPassword, $foto));
    if (!$result) {
        throw new Exception("Error al ejecutar la consulta: " . pg_last_error($conn));
    }

    $rows_affected = pg_affected_rows($result);
    if ($rows_affected == 0) {
        throw new Exception("No se insertaron filas.");
    }

    echo "Datos guardados correctamente ✅";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
} finally {
    if (isset($conn) && $conn) {
        pg_close($conn);
    }
}
?>