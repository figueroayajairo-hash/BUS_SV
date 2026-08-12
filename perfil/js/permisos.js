function cambiarEstado(tipo, checkbox) {
  const estado = document.getElementById("estado-" + tipo);

  if (checkbox.checked) {
    solicitarPermiso(tipo, checkbox); // le pasamos el checkbox para poder revertirlo
  } else {
    estado.textContent = "Inactivo";
    estado.style.color = "#bbb";
    localStorage.setItem(tipo, false);
    mostrarToast(`${capitalizarPrimera(tipo)} desactivado`);
  }
}

function capitalizarPrimera(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function mostrarToast(mensaje) {
  const toast = document.getElementById("toast");
  toast.textContent = mensaje;
  toast.classList.remove("hidden", "success");
  toast.classList.add("success");
  
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function solicitarPermiso(tipo, checkbox) {
  const estado = document.getElementById("estado-" + tipo);

  function activar() {
    estado.textContent = "Activo";
    estado.style.color = "#00c6ff";
    localStorage.setItem(tipo, true);
    mostrarToast(`${capitalizarPrimera(tipo)} activado ✓`);
  }

  function denegar(msg) {
    checkbox.checked = false; // revierte el toggle visualmente
    estado.textContent = "Inactivo";
    estado.style.color = "#bbb";
    localStorage.setItem(tipo, false);
    mostrarToast(msg);
  }

  switch (tipo) {
    case "ubicacion":
      navigator.geolocation.getCurrentPosition(
        () => activar(),
        () => denegar("Ubicación denegada")
      );
      break;

    case "notificaciones":
      Notification.requestPermission().then(p => {
        p === "granted" ? activar() : denegar("Notificaciones denegadas");
      });
      break;

    case "microfono":
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          stream.getTracks().forEach(t => t.stop()); // cierra el stream
          activar();
        })
        .catch(() => denegar("Micrófono denegado"));
      break;

    case "camara":
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          stream.getTracks().forEach(t => t.stop()); // cierra el stream
          activar();
        })
        .catch(() => denegar("Cámara denegada"));
      break;

    case "internet":
      navigator.onLine ? activar() : denegar("Sin conexión a internet");
      break;

    case "calendario":
      // Simular permiso de calendario (ya que no hay API directa)
      activar();
      break;
  }
}

// Helpers para actualizar estado UI y almacenamiento
function setEstado(tipo, activo) {
  const estado = document.getElementById("estado-" + tipo);
  const checkbox = document.getElementById(tipo);
  if (!estado || !checkbox) return;
  checkbox.checked = !!activo;
  if (activo) {
    estado.textContent = "Activo";
    estado.style.color = "#00c6ff";
    localStorage.setItem(tipo, true);
  } else {
    estado.textContent = "Inactivo";
    estado.style.color = "#bbb";
    localStorage.setItem(tipo, false);
  }
}

// Intenta usar Permissions API cuando sea posible, si no usar localStorage
function updatePermissionState(tipo) {
  if (!document.getElementById(tipo)) return;

  switch (tipo) {
    case "ubicacion":
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then(p => {
          setEstado(tipo, p.state === 'granted');
          p.onchange = () => setEstado(tipo, p.state === 'granted');
        }).catch(() => {
          setEstado(tipo, localStorage.getItem(tipo) === 'true');
        });
      } else {
        setEstado(tipo, localStorage.getItem(tipo) === 'true');
      }
      break;

    case "notificaciones":
      if (window.Notification && Notification.permission) {
        setEstado(tipo, Notification.permission === 'granted');
      } else {
        setEstado(tipo, localStorage.getItem(tipo) === 'true');
      }
      break;

    case "microfono":
    case "camara":
      if (navigator.permissions && navigator.permissions.query) {
        const name = tipo === 'microfono' ? 'microphone' : 'camera';
        navigator.permissions.query({ name }).then(p => {
          setEstado(tipo, p.state === 'granted');
          p.onchange = () => setEstado(tipo, p.state === 'granted');
        }).catch(() => {
          setEstado(tipo, localStorage.getItem(tipo) === 'true');
        });
      } else {
        setEstado(tipo, localStorage.getItem(tipo) === 'true');
      }
      break;

    case "internet":
      setEstado(tipo, navigator.onLine);
      break;

    case "calendario":
      setEstado(tipo, localStorage.getItem(tipo) === 'true');
      break;
  }
}

// Actualiza estados al cargar
window.onload = function () {
  const permisos = ["ubicacion", "notificaciones", "microfono", "camara", "calendario", "internet"];
  permisos.forEach(updatePermissionState);

  // Escuchar cambios de conexión
  window.addEventListener('online', () => setEstado('internet', true));
  window.addEventListener('offline', () => setEstado('internet', false));
};

function volver() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = "../../html/index.html";
  }
}

/* MODAL Y RESTAURAR */
function mostrarConfirmacion() {
  document.getElementById("modalConfirmacion").classList.remove("hidden");
}

function cerrarModal() {
  document.getElementById("modalConfirmacion").classList.add("hidden");
}

function restaurarPermisos() {
  const permisos = ["ubicacion", "notificaciones", "microfono", "camara", "calendario", "internet"];
  
  permisos.forEach(tipo => {
    const checkbox = document.getElementById(tipo);
    const estado = document.getElementById("estado-" + tipo);
    
    checkbox.checked = false;
    estado.textContent = "Inactivo";
    estado.style.color = "#bbb";
    localStorage.setItem(tipo, false);
  });
  cerrarModal();
  mostrarToast("Permisos restaurados a predeterminados");
}

// Cerrar modal al hacer click fuera
document.addEventListener("click", function(event) {
  const modal = document.getElementById("modalConfirmacion");
  if (modal && event.target === modal) {
    cerrarModal();
  }
});