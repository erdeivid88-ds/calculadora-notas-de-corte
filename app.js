let catalogoUniversidades = [];
let universidadesFiltradas = [];
let carrerasActuales = [];
const cacheUniversidades = {};
const cachePonderaciones = {};
let ponderacionesActivas = {};
let indicePonderacionesActivo = {};
let manifestPonderaciones = [];
const ASIGNATURAS_ESPECIFICAS = [
  "Biologia",
  "Dibujo Tecnico II",
  "Diseno",
  "Empresa y Diseno de Modelos de Negocio",
  "Fisica",
  "Fundamentos Artisticos",
  "Geografia",
  "Geologia y Ciencias Ambientales",
  "Griego II",
  "Historia del Arte",
  "Historia de la Filosofia",
  "Latin II",
  "Lengua Extranjera",
  "Literatura Dramatica",
  "Matematicas II",
  "Matematicas Aplicadas a las CCSS",
  "Quimica",
  "Tecnologia e Ingenieria II"
];

function normalizarTexto(texto) {
  return (texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function normalizarClaveCarrera(universidad, carrera) {
  return `${normalizarTexto(universidad)}||${normalizarTexto(carrera)}`;
}

function normalizarFuente(json) {
  if (!json || typeof json !== "object") return {};
  return json.andalucia && typeof json.andalucia === "object"
    ? json.andalucia
    : json;
}

function extraerDataUniversidad(json) {
  if (!json || typeof json !== "object") return {};

  if (json.carreras && typeof json.carreras === "object") {
    return json.carreras;
  }

  const legacy = normalizarFuente(json);
  const firstUni = Object.keys(legacy)[0];
  return firstUni ? legacy[firstUni] : {};
}

function obtenerCarrerasConCorte(universidadData) {
  const salida = [];
  if (!universidadData || typeof universidadData !== "object") return salida;

  Object.entries(universidadData).forEach(([bloque, valor]) => {
    if (typeof valor === "number") {
      salida.push({ nombre: bloque, corte: valor, categoria: "" });
      return;
    }

    if (valor && typeof valor === "object") {
      Object.entries(valor).forEach(([nombreCarrera, notaCorte]) => {
        if (typeof notaCorte === "number" || notaCorte === null) {
          salida.push({
            nombre: nombreCarrera,
            corte: notaCorte,
            categoria: bloque
          });
        }
      });
    }
  });

  return salida;
}

function cargarAsignaturas() {
  const asignatura1 = document.getElementById("asignatura1");
  const asignatura2 = document.getElementById("asignatura2");
  if (!asignatura1 || !asignatura2) return;

  [asignatura1, asignatura2].forEach((select) => {
    select.innerHTML = "";
    ASIGNATURAS_ESPECIFICAS.forEach((asignatura) => {
      const option = document.createElement("option");
      option.value = asignatura;
      option.text = asignatura;
      select.appendChild(option);
    });
  });

  asignatura2.selectedIndex = 1;
}

function construirIndicePonderaciones() {
  const indice = {};
  Object.entries(ponderacionesActivas).forEach(([clave, valor]) => {
    const [uni, carrera] = clave.split("||");
    const claveNorm = `${normalizarTexto(uni)}||${normalizarTexto(carrera)}`;
    indice[claveNorm] = valor;
  });
  return indice;
}

function obtenerPonderacion(universidad, carrera, asignatura) {
  const clave = normalizarClaveCarrera(universidad, carrera);
  const regla = indicePonderacionesActivo[clave];

  if (!regla) return 0.1;
  if (regla.p02 && regla.p02.includes(asignatura)) return 0.2;
  if (regla.p01 && regla.p01.includes(asignatura)) return 0.1;
  return 0;
}

async function cargarPonderacionesParaComunidad(comunidad) {
  if (!manifestPonderaciones.length) {
    const m = await fetch("data-espana/ponderaciones-manifest.json").then((r) => r.json());
    manifestPonderaciones = Array.isArray(m?.items) ? m.items : [];
  }

  const item = manifestPonderaciones.find((x) => x.comunidad === comunidad);
  if (!item) {
    ponderacionesActivas = {};
    indicePonderacionesActivo = {};
    return;
  }

  if (!cachePonderaciones[item.file]) {
    cachePonderaciones[item.file] = await fetch(item.file).then((r) => r.json());
  }

  ponderacionesActivas = cachePonderaciones[item.file] || {};
  indicePonderacionesActivo = construirIndicePonderaciones();
}

// 🚀 CARGA DE DATOS MULTI-ARCHIVO
async function cargarDatos() {
  try {
    const manifest = await fetch("data-espana/manifest.json").then(r => r.json());
    catalogoUniversidades = Array.isArray(manifest?.universidades)
      ? manifest.universidades
      : [];

    console.log("Catalogo cargado:", catalogoUniversidades.length);
    cargarComunidades();

  } catch (error) {
    console.error("Error cargando JSON:", error);
  }
}

function cargarComunidades() {
  const comunidad = document.getElementById("comunidad");
  comunidad.innerHTML = "";

  const lista = [...new Set(catalogoUniversidades.map((u) => u.comunidad))].sort();
  lista.forEach((nombre) => {
    const opt = document.createElement("option");
    opt.value = nombre;
    opt.text = nombre;
    comunidad.appendChild(opt);
  });

  if (lista.length > 0) {
    comunidad.selectedIndex = 0;
    cargarProvincias();
  }
}

async function cargarProvincias() {
  const comunidad = document.getElementById("comunidad").value;
  const provincia = document.getElementById("provincia");
  provincia.innerHTML = "";

  await cargarPonderacionesParaComunidad(comunidad);

  const lista = [...new Set(
    catalogoUniversidades
      .filter((u) => u.comunidad === comunidad)
      .map((u) => u.provincia)
  )].sort();

  lista.forEach((nombre) => {
    const opt = document.createElement("option");
    opt.value = nombre;
    opt.text = nombre;
    provincia.appendChild(opt);
  });

  if (lista.length > 0) {
    provincia.selectedIndex = 0;
    await cargarUniversidades();
  }
}

// 🏛️ UNIVERSIDADES
async function cargarUniversidades() {
  const comunidad = document.getElementById("comunidad").value;
  const provincia = document.getElementById("provincia").value;
  const uni = document.getElementById("universidad");
  uni.innerHTML = "";

  universidadesFiltradas = catalogoUniversidades.filter(
    (u) => u.comunidad === comunidad && u.provincia === provincia
  );

  universidadesFiltradas.forEach((u, index) => {
    const opt = document.createElement("option");
    opt.value = String(index);
    opt.text = u.universidad;
    uni.appendChild(opt);
  });

  if (universidadesFiltradas.length > 0) {
    uni.selectedIndex = 0;
    await cargarCarreras();
  }
}

// 🎓 CARRERAS
async function cargarCarreras() {
  const uniIndex = parseInt(document.getElementById("universidad").value, 10);
  const car = document.getElementById("carrera");

  car.innerHTML = "";

  const seleccion = universidadesFiltradas[uniIndex];
  if (!seleccion) return;

  const file = seleccion.file;
  if (!cacheUniversidades[file]) {
    cacheUniversidades[file] = await fetch(`data-espana/${file}`).then((r) => r.json());
  }

  const uniData = extraerDataUniversidad(cacheUniversidades[file]);
  carrerasActuales = obtenerCarrerasConCorte(uniData);

  carrerasActuales.forEach((carrera, index) => {
    let opt = document.createElement("option");
    opt.value = String(index);
    const textoBase = carrera.categoria
      ? `${carrera.nombre} (${carrera.categoria})`
      : carrera.nombre;
    opt.text = carrera.corte === null
      ? `${textoBase} - Sin nota de corte publica`
      : textoBase;
    car.appendChild(opt);
  });

  car.selectedIndex = 0;
}

// 🧮 CÁLCULO NOTA
function calcular() {
  const resultado = document.getElementById("resultado");

  let bach = parseFloat(document.getElementById("media_bach").value);

  let ob = parseFloat(document.getElementById("ob").value);
  let asignatura1 = document.getElementById("asignatura1").value;
  let e1 = parseFloat(document.getElementById("e1").value);
  let asignatura2 = document.getElementById("asignatura2").value;
  let e2 = parseFloat(document.getElementById("e2").value);

  let carreraIndex = parseInt(document.getElementById("carrera").value, 10);
  const uniIndex = parseInt(document.getElementById("universidad").value, 10);
  const universidad = universidadesFiltradas?.[uniIndex]?.universidad || "";
  const carreraSeleccionada = carrerasActuales?.[carreraIndex];
  let corte = carreraSeleccionada?.corte;
  const carreraNombre = carreraSeleccionada?.nombre || "";

  if ((!Number.isFinite(corte) && corte !== null) || !Number.isFinite(bach) || !Number.isFinite(ob)) {
    resultado.classList.remove("ok", "bad");
    resultado.innerText = "Revisa media de Bachillerato y fase obligatoria";
    return;
  }

  // Las especificas son opcionales: si no se rellenan, no suman.
  if (!Number.isFinite(e1)) e1 = 0;
  if (!Number.isFinite(e2)) e2 = 0;

  const p1 = obtenerPonderacion(universidad, carreraNombre, asignatura1);
  const p2 = obtenerPonderacion(universidad, carreraNombre, asignatura2);
  let nota = (bach * 0.6) + (ob * 0.4) + (e1 * p1) + (e2 * p2);

  if (corte === null) {
    resultado.classList.remove("ok", "bad");
    resultado.innerText =
      `Tu nota de admision es ${nota.toFixed(2)} | Esp: ${asignatura1} x${p1} y ${asignatura2} x${p2} (sin nota de corte publica)`;
    return;
  }

  const entra = nota >= corte;

  resultado.classList.remove("ok", "bad");
  resultado.classList.add(entra ? "ok" : "bad");
  resultado.innerText = entra
    ? `ENTRAS (${nota.toFixed(2)} / ${corte}) | Esp: ${asignatura1} x${p1} y ${asignatura2} x${p2}`
    : `NO entras (${nota.toFixed(2)} / ${corte}) | Esp: ${asignatura1} x${p1} y ${asignatura2} x${p2}`;
}

// 🚀 INIT SEGURO (IMPORTANTE EN MAC + LIVE SERVER)
window.onload = () => {
  cargarAsignaturas();
  cargarDatos();
};
