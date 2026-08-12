// ==========================
// NAVEGACIÓN
// ==========================

function irAjustes() {
  window.location.href = "index.html";
}

// ==========================
// FOTO DE PERFIL
// ==========================

document
  .getElementById("fileInput")
  .addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        document.getElementById("profilePic").src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  });

// ==========================
// MOSTRAR / OCULTAR PASSWORD
// ==========================

function togglePassword() {
  const input = document.getElementById("password");
  if (input.type === "password") {
    input.type = "text";
  } else {
    input.type = "password";
  }
}