/* Filtrar rutas por ciudad */

function filtrarCiudad(ciudad) {

    let rutas = document.querySelectorAll(".ruta");

    rutas.forEach(ruta => {

        if (ruta.classList.contains(ciudad)) {

            ruta.style.display = "flex";

        } else {

            ruta.style.display = "none";

        }

    });

}


/* Buscador dinámico */

let input = document.querySelector("input");

input.addEventListener("keyup", function () {

    let filtro = input.value.toLowerCase();

    let rutas = document.querySelectorAll(".ruta");

    rutas.forEach(ruta => {

        let texto = ruta.innerText.toLowerCase();

        if (texto.includes(filtro)) {

            ruta.style.display = "flex";

        } else {

            ruta.style.display = "none";

        }

    });

});