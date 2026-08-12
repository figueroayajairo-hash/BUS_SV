function volver() {
  const path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
  if (path.includes('/perfil/idiomas/') || path.includes('/perfil/html/permisos.html') || path.includes('/perfil/html/formulario.html')) {
    window.location.href = '../html/index.html';
    return;
  }
  if (path.endsWith('/perfil/html/index.html') || path.endsWith('/perfil/html/')) {
    window.location.href = '../../esbus/html/index.html';
    return;
  }
  window.history.back();
}

function editarPerfil() {
  window.location.href = "perfil.html";
}

function calificarApp() {
  alert("Gracias por calificar la app ⭐");
}

function idiomas() {
  window.location.href = "../idiomas/index.html";
}

function historial() {
  window.location.href = "carpeta/index.html";
}

function permisos() {
  window.location.href = "permisos.html";
}

function cerrarSesion() {
  let confirmar = confirm("¿Seguro que quieres cerrar sesión?");
  if (confirmar) {
    alert("Sesión cerrada");
  }
}