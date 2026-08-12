<?php
if (isset($_FILES['foto_perfil']) && $_FILES['foto_perfil']['error'] === UPLOAD_ERR_OK) {
    $ext      = pathinfo($_FILES['foto_perfil']['name'], PATHINFO_EXTENSION);
    $filename = uniqid() . '.' . $ext;
    $destino  = '../uploads/' . $filename;
    move_uploaded_file($_FILES['foto_perfil']['tmp_name'], $destino);
    $foto = $destino;
} else {
    $foto = null;
}
?>