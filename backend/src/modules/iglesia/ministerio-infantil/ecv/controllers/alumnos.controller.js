// backend/src/modules/iglesia/ministerio-infantil/ecv/controllers/alumnos.controller.js

import pool from "../../../../../config/db.js";

function errorPeticion(message, status = 400, evento = "VALIDACION_FALLIDA") {
  return Object.assign(new Error(message), { status, evento });
}

// LOGS SEGUROS: NO REGISTRAR DATOS PERSONALES
function registrarInscripcion(manual, evento, estado) {
  console.info(JSON.stringify({
    operacion: manual
      ? "INSCRIPCION_MANUAL"
      : "INSCRIPCION_PUBLICA",
    evento,
    estado,
  }));
}

function clasificarError(error) {
  if (error.status) {
    return {
      estado: error.status,
      evento: error.evento || "VALIDACION_FALLIDA",
      mensaje: error.message,
    };
  }

  if (error.code === "23505") {
    return {
      estado: 409,
      evento: "DNI_DUPLICADO",
      mensaje: "Ya existe un estudiante con ese DNI",
    };
  }

  if (error.code === "23503") {
    return {
      estado: 409,
      evento: "REGISTRO_RELACIONADO",
      mensaje: "El registro tiene datos relacionados",
    };
  }

  if (["22P02", "22007", "22008", "23502", "22001"].includes(error.code)) {
    return {
      estado: 400,
      evento: "DATOS_INVALIDOS",
      mensaje: "Los datos ingresados no son válidos",
    };
  }

  return {
    estado: 500,
    evento: "ERROR_INTERNO",
    mensaje: "Error al gestionar estudiantes",
  };
}

function responderError(res, error, manual = null) {
  const resultado = clasificarError(error);

  if (manual !== null) {
    registrarInscripcion(
      manual,
      resultado.evento,
      resultado.estado
    );
  } else if (resultado.estado === 500) {
    console.error(JSON.stringify({
      operacion: "GESTION_ESTUDIANTES",
      evento: "ERROR_INTERNO",
      estado: 500,
    }));
  }

  return res.status(resultado.estado).json({
    error:
      manual === false &&
      resultado.evento === "DNI_DUPLICADO"
        ? "No se pudo completar la inscripción. Consultá al equipo organizador."
        : resultado.mensaje,
  });
}

async function transaccion(operacion) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resultado = await operacion(client);

    await client.query("COMMIT");

    return resultado;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function validarId(valor) {
  const id = Number(valor);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw errorPeticion(
      "Identificador inválido",
      400,
      "IDENTIFICADOR_INVALIDO"
    );
  }

  return id;
}

function normalizarClase(valor) {
  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return null;
  }

  return validarId(valor);
}

function validarDatos(body) {
  const nombre = String(body.nombre ?? "").trim();
  const apellido = String(body.apellido ?? "").trim();
  const dni = String(body.dni ?? "").trim();
  const fecha = String(body.fecha_nacimiento ?? "").slice(0, 10);

  if (!nombre || !apellido) {
    throw errorPeticion(
      "Nombre y apellido obligatorios",
      400,
      "DATOS_OBLIGATORIOS"
    );
  }

  if (!/^\d{5,15}$/.test(dni)) {
    throw errorPeticion(
      "DNI inválido",
      400,
      "DNI_INVALIDO"
    );
  }

  const fechaValida = new Date(`${fecha}T00:00:00Z`);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    Number.isNaN(fechaValida.getTime()) ||
    fechaValida.toISOString().slice(0, 10) !== fecha ||
    fecha > new Date().toISOString().slice(0, 10)
  ) {
    throw errorPeticion(
      "Fecha de nacimiento inválida",
      400,
      "FECHA_INVALIDA"
    );
  }

  return [
    nombre,
    apellido,
    dni,
    fecha,
    body.genero ?? null,
    body.direccion ?? null,
    body.tutor_nombre ?? null,
    body.tutor_apellido ?? null,
    body.tutor_telefono ?? null,
    body.alergia_medicamento ?? false,
    body.alergia_medicamento_detalle ?? null,
    body.alergia_alimento ?? false,
    body.alergia_alimento_detalle ?? null,
    body.talle_remera ?? body.talla_remera ?? null,
  ];
}

const VERSION_AUTORIZACION = "ecv-inscripcion-v1";

function validarInscripcionPublica(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw errorPeticion("Datos de inscripción inválidos");
  }

  if (
    body.autorizacion !== true ||
    body.autorizacion_version !== VERSION_AUTORIZACION
  ) {
    throw errorPeticion(
      "La autorización del responsable es obligatoria"
    );
  }

  if (
    !Number.isSafeInteger(body.edicion_id) ||
    body.edicion_id <= 0
  ) {
    throw errorPeticion("Edición inválida");
  }

  function validarTexto(campo, maximo, obligatorio = false) {
    const valor = body[campo];

    if (
      valor === undefined ||
      valor === null ||
      valor === ""
    ) {
      if (obligatorio) {
        throw errorPeticion(
          "Completá todos los datos obligatorios"
        );
      }

      return null;
    }

    if (typeof valor !== "string") {
      throw errorPeticion("Datos de inscripción inválidos");
    }

    const limpio = valor.trim();

    if (
      limpio.length > maximo ||
      (obligatorio && !limpio)
    ) {
      throw errorPeticion(
        "Revisá los datos ingresados"
      );
    }

    return limpio || null;
  }

  const datos = {
    nombre: validarTexto("nombre", 100, true),
    apellido: validarTexto("apellido", 100, true),
    dni: validarTexto("dni", 15, true),
    fecha_nacimiento: validarTexto(
      "fecha_nacimiento", 10, true
    ),
    genero: validarTexto("genero", 10, true),
    direccion: validarTexto("direccion", 200),
    talle_remera: validarTexto("talle_remera", 30),

    tutor_nombre: validarTexto(
      "tutor_nombre", 100, true
    ),

    tutor_apellido: validarTexto(
      "tutor_apellido", 100, true
    ),

    tutor_telefono: validarTexto(
      "tutor_telefono", 30, true
    ),

    alergia_medicamento: body.alergia_medicamento,
    alergia_alimento: body.alergia_alimento,
  };

  if (!["M", "F"].includes(datos.genero)) {
    throw errorPeticion("Seleccioná un sexo válido");
  }

  const telefono = datos.tutor_telefono;
  const digitos = telefono.replace(/\D/g, "");

  if (
    !/^[+0-9() -]+$/.test(telefono) ||
    digitos.length < 7 ||
    digitos.length > 15
  ) {
    throw errorPeticion(
      "Ingresá un teléfono de contacto válido"
    );
  }

  if (
    typeof datos.alergia_medicamento !== "boolean" ||
    typeof datos.alergia_alimento !== "boolean"
  ) {
    throw errorPeticion(
      "La información de salud es inválida"
    );
  }

  datos.alergia_medicamento_detalle =
    datos.alergia_medicamento
      ? validarTexto(
          "alergia_medicamento_detalle", 250, true
        )
      : null;

  datos.alergia_alimento_detalle =
    datos.alergia_alimento
      ? validarTexto(
          "alergia_alimento_detalle", 250, true
        )
      : null;

  return validarDatos(datos);
}

// VALIDAR CAPACIDAD Y DISPONIBILIDAD DE CLASE
async function validarClase(client, claseId, alumnoId = null) {
  if (claseId === null) return;

  const result = await client.query(`
    SELECT id, activo, eliminado, capacidad_maxima
    FROM clases
    WHERE id = $1
    FOR UPDATE
  `, [claseId]);

  const clase = result.rows[0];

  if (!clase || clase.eliminado || !clase.activo) {
    throw errorPeticion(
      "La clase no está disponible",
      400,
      "CLASE_NO_DISPONIBLE"
    );
  }

  const ocupacion = await client.query(`
    SELECT COUNT(*)::integer AS cantidad
    FROM alumnos
    WHERE clase_id = $1
      AND ($2::integer IS NULL OR id <> $2)
  `, [claseId, alumnoId]);

  if (
    ocupacion.rows[0].cantidad >= clase.capacidad_maxima
  ) {
    throw errorPeticion(
      "La clase alcanzó su capacidad máxima",
      409,
      "CAPACIDAD_AGOTADA"
    );
  }
}

// INSCRIPCION PUBLICA Y MANUAL
async function crearAlumno(req, res, manual = false) {
  try {
    const datos = manual
      ? validarDatos(req.body)
      : validarInscripcionPublica(req.body);

    const claseId = manual
      ? normalizarClase(req.body.clase_id)
      : null;

    const alumno = await transaccion(async (client) => {

      // VERIFICAR EDICION ACTIVA E INSCRIPCIONES ABIERTAS
      // Solo aplica a las inscripciones publicas.
      if (!manual) {
        const edicion = await client.query(`
          SELECT id, inscripciones_abiertas
          FROM ediciones
          WHERE activa = TRUE
          ORDER BY anio DESC, id DESC
          LIMIT 1
          FOR SHARE
        `);

        if (
          !edicion.rowCount ||
          !edicion.rows[0].inscripciones_abiertas
        ) {
          throw errorPeticion(
            "Las inscripciones están cerradas",
            403,
            "INSCRIPCIONES_CERRADAS"
          );
        }
        if (edicion.rows[0].id !== req.body.edicion_id) {
          throw errorPeticion(
            "La edición cambió. Actualizá el formulario.",
            409,
            "EDICION_CAMBIADA"
          );
        }
      }

      await validarClase(client, claseId);

      const result = await client.query(`
        INSERT INTO alumnos (
          nombre,
          apellido,
          dni,
          fecha_nacimiento,
          genero,
          direccion,
          tutor_nombre,
          tutor_apellido,
          tutor_telefono,
          alergia_medicamento,
          alergia_medicamento_detalle,
          alergia_alimento,
          alergia_alimento_detalle,
          talle_remera,
          clase_id,
          autorizacion_version,
          autorizacion_fecha
        )
        VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,
          $9,$10,$11,$12,$13,$14,$15,
          $16,
          CASE
            WHEN $16::text IS NOT NULL
            THEN CURRENT_TIMESTAMP
            ELSE NULL
          END
        )
        RETURNING *
      `, [
        ...datos,
        claseId,
        manual ? null : VERSION_AUTORIZACION,
      ]);

      return result.rows[0];
    });

    registrarInscripcion(manual, "OK", 201);

    res.status(201).json({
      mensaje: "Estudiante inscripto correctamente",
      alumno: manual ? alumno : { id: alumno.id },
    });
  } catch (error) {
    responderError(res, error, manual);
  }
}

// INSCRIPCION PUBLICA MEDIANTE QR
export function inscribirAlumno(req, res) {
  return crearAlumno(req, res, false);
}

// INSCRIPCION MANUAL ADMINISTRATIVA
export function inscribirAlumnoManual(req, res) {
  return crearAlumno(req, res, true);
}

// ADMIN: LISTAR TODOS LOS ESTUDIANTES
export async function listarAlumnos(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        a.*,
        c.nombre AS clase_nombre
      FROM alumnos a
      LEFT JOIN clases c
        ON c.id = a.clase_id
      ORDER BY a.apellido, a.nombre
    `);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
}

// DOCENTE: LISTAR ESTUDIANTES DE SUS CLASES
export async function listarMisAlumnos(req, res) {
  try {
    const claseId = normalizarClase(req.query.clase_id);

    const result = await pool.query(`
      SELECT
        a.id,
        a.nombre,
        a.apellido,
        a.talle_remera,
        a.clase_id,
        c.nombre AS clase_nombre
      FROM alumnos a

      JOIN clases c
        ON c.id = a.clase_id

      JOIN profesores_clases pc
        ON pc.clase_id = c.id

      WHERE pc.profesor_id = $1
        AND c.activo = TRUE
        AND c.eliminado = FALSE
        AND ($2::integer IS NULL OR c.id = $2)

      ORDER BY c.nombre, a.apellido, a.nombre
    `, [req.user.id, claseId]);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
}

// OBTENER ESTUDIANTE POR ID
export async function obtenerAlumno(req, res) {
  try {
    const id = validarId(req.params.id);

    let result;

    if (req.user.rol === "docente") {
      result = await pool.query(`
        SELECT
          a.id,
          a.nombre,
          a.apellido,
          a.talle_remera,
          a.clase_id,
          c.nombre AS clase_nombre
        FROM alumnos a

        JOIN clases c
          ON c.id = a.clase_id

        JOIN profesores_clases pc
          ON pc.clase_id = c.id

        WHERE a.id = $1
          AND pc.profesor_id = $2
          AND c.activo = TRUE
          AND c.eliminado = FALSE
      `, [id, req.user.id]);
    } else {
      result = await pool.query(`
        SELECT
          a.*,
          c.nombre AS clase_nombre
        FROM alumnos a
        LEFT JOIN clases c
          ON c.id = a.clase_id
        WHERE a.id = $1
      `, [id]);
    }

    if (!result.rowCount) {
      throw errorPeticion(
        "Estudiante no encontrado",
        404
      );
    }

    res.json(result.rows[0]);
  } catch (error) {
    responderError(res, error);
  }
}

// CAMBIAR ESTUDIANTE DE CLASE
export async function moverAlumno(req, res) {
  try {
    const id = validarId(req.params.id);

    if (!Object.hasOwn(req.body, "clase_id")) {
      throw errorPeticion("Debés indicar la clase");
    }

    const claseId = normalizarClase(req.body.clase_id);

    const alumno = await transaccion(async (client) => {
      await validarClase(client, claseId, id);

      const result = await client.query(`
        UPDATE alumnos
        SET clase_id = $1
        WHERE id = $2
        RETURNING *
      `, [claseId, id]);

      if (!result.rowCount) {
        throw errorPeticion(
          "Estudiante no encontrado",
          404
        );
      }

      return result.rows[0];
    });

    res.json(alumno);
  } catch (error) {
    responderError(res, error);
  }
}

// EDITAR ESTUDIANTE
export async function editarAlumno(req, res) {
  try {
    const id = validarId(req.params.id);
    const datos = validarDatos(req.body);

    const cambiarClase = Object.hasOwn(req.body, "clase_id");

    const claseId = cambiarClase
      ? normalizarClase(req.body.clase_id)
      : null;

    const alumno = await transaccion(async (client) => {
      if (cambiarClase) {
        await validarClase(client, claseId, id);
      }

      const result = await client.query(`
        UPDATE alumnos SET
          nombre = $1,
          apellido = $2,
          dni = $3,
          fecha_nacimiento = $4,
          genero = $5,
          direccion = $6,
          tutor_nombre = $7,
          tutor_apellido = $8,
          tutor_telefono = $9,
          alergia_medicamento = $10,
          alergia_medicamento_detalle = $11,
          alergia_alimento = $12,
          alergia_alimento_detalle = $13,
          talle_remera = $14,
          clase_id = CASE
            WHEN $17::boolean THEN $15::integer
            ELSE clase_id
          END
        WHERE id = $16
        RETURNING *
      `, [...datos, claseId, id, cambiarClase]);

      if (!result.rowCount) {
        throw errorPeticion(
          "Estudiante no encontrado",
          404
        );
      }

      return result.rows[0];
    });

    res.json(alumno);
  } catch (error) {
    responderError(res, error);
  }
}

// ELIMINAR ESTUDIANTE
export async function eliminarAlumno(req, res) {
  try {
    const id = validarId(req.params.id);

    const result = await pool.query(`
      DELETE FROM alumnos
      WHERE id = $1
      RETURNING id
    `, [id]);

    if (!result.rowCount) {
      throw errorPeticion(
        "Estudiante no encontrado",
        404
      );
    }

    res.json({
      mensaje: "Estudiante eliminado correctamente",
    });
  } catch (error) {
    responderError(res, error);
  }
}