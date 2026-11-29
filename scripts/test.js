require('dotenv').config();
const axios = require('axios');

const PORT = process.env.PUERTO || process.env.PORT || 8080;
const BASE_URL = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;

const api = axios.create({
    baseURL: BASE_URL,
    validateStatus: () => true
});

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

async function runTest(nombre, testFn) {
    totalTests++;
    try {
        await testFn();
        passedTests++;
        console.log(`  \x1b[32m✔ [OK]\x1b[0m ${nombre}`);
    } catch (err) {
        failedTests++;
        console.log(`  \x1b[31m✖ [FAIL]\x1b[0m ${nombre}`);
        console.log(`    \x1b[33mDetalle: ${err.message}\x1b[0m`);
    }
}

async function main() {
    console.log(`Iniciando suite de pruebas HTTP contra ${BASE_URL}...`);

    try {
        await api.get('/recintos', { timeout: 2500 });
    } catch (err) {
        console.error(`\n\x1b[31mError: No se pudo conectar con el servidor en ${BASE_URL}.\x1b[0m`);
        console.error('Asegúrate de que el servidor Express esté levantado antes de ejecutar los tests.\n');
        process.exit(1);
    }

    const fakeId = '507f1f77bcf86cd799439011';
    let idRecintoCreado = null;
    let idEventoCreado = null;

    console.log('\n========================================');
    console.log('       TESTS: ENDPOINTS DE RECINTOS     ');
    console.log('========================================');

    await runTest('POST /recintos -> 201 crea nuevo recinto correctamente', async () => {
        const payload = {
            nombre: 'Auditorio de Pruebas',
            direccion: 'Calle Mayor 123, Puerta A',
            localidad: 'Zaragoza',
            aforoMaximo: 5000
        };
        const res = await api.post('/recintos', payload);
        assert(res.status === 201, `Esperado 201, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado && res.data.resultado._id, 'Esperado objeto recinto creado con _id');
        assert(res.data.resultado.nombre === payload.nombre, 'El nombre no coincide');
        idRecintoCreado = res.data.resultado._id;
    });

    await runTest('POST /recintos -> 500 error por datos no válidos (longitud insuficiente)', async () => {
        const res = await api.post('/recintos', { nombre: 'A', direccion: 'Corta' });
        assert(res.status === 500, `Esperado 500, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === 'Error añadiendo recinto', `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('GET /recintos -> 200 devuelve listado de recintos', async () => {
        const res = await api.get('/recintos');
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(Array.isArray(res.data.resultado) && res.data.resultado.length > 0, 'Esperado array con recintos');
    });

    await runTest('GET /recintos/:id -> 200 devuelve el recinto por su ID', async () => {
        assert(idRecintoCreado !== null, 'Se requiere idRecintoCreado');
        const res = await api.get(`/recintos/${idRecintoCreado}`);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado._id === idRecintoCreado, 'ID devuelto no coincide');
    });

    await runTest(`GET /recintos/${fakeId} -> 404 recinto inexistente`, async () => {
        const res = await api.get(`/recintos/${fakeId}`);
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Recinto ${fakeId} no encontrado`, `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('GET /recintos/localidad/Zaragoza -> 200 devuelve recintos de la localidad', async () => {
        const res = await api.get('/recintos/localidad/Zaragoza');
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(Array.isArray(res.data.resultado) && res.data.resultado.length > 0, 'Esperado array de recintos');
        assert(res.data.resultado[0].localidad === 'Zaragoza', 'Localidad no coincide');
    });

    await runTest('GET /recintos/localidad/CiudadFicticia -> 404 localidad sin recintos', async () => {
        const res = await api.get('/recintos/localidad/CiudadFicticiaNoExistente');
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === 'No se han encontrado recintos de la localidad indicada', `Mensaje erróneo: ${res.data.error}`);
    });

    console.log('\n========================================');
    console.log('       TESTS: ENDPOINTS DE EVENTOS      ');
    console.log('========================================');

    await runTest('POST /eventos -> 201 crea nuevo evento con entradas y recinto', async () => {
        assert(idRecintoCreado !== null, 'Se requiere idRecintoCreado para asociar al evento');
        const payload = {
            nombre: 'Concierto Inaugural 2027',
            fecha: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
            recinto: idRecintoCreado,
            entradas: [
                { tipo: 'General', precio: 30.0, disponibles: 100 },
                { tipo: 'VIP', precio: 80.0, disponibles: 25 }
            ]
        };
        const res = await api.post('/eventos', payload);
        assert(res.status === 201, `Esperado 201, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado && res.data.resultado._id, 'Esperado objeto evento creado con _id');
        assert(res.data.resultado.nombre === payload.nombre, 'Nombre del evento no coincide');
        idEventoCreado = res.data.resultado._id;
    });

    await runTest('POST /eventos -> 500 error por datos inválidos o incompletos', async () => {
        const res = await api.post('/eventos', { nombre: 'A', fecha: 'no-es-fecha' });
        assert(res.status === 500, `Esperado 500, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === 'Error añadiendo evento', `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('GET /eventos -> 200 listado de eventos con populate de recinto', async () => {
        const res = await api.get('/eventos');
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(Array.isArray(res.data.resultado) && res.data.resultado.length > 0, 'Esperado array de eventos');
        const eventoConRecinto = res.data.resultado.find(e => e.recinto && typeof e.recinto === 'object');
        assert(eventoConRecinto !== undefined, 'Esperado populate con los datos del recinto');
    });

    await runTest('GET /eventos/:id -> 200 devuelve el evento por su ID', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const res = await api.get(`/eventos/${idEventoCreado}`);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado._id === idEventoCreado, 'ID devuelto no coincide');
    });

    await runTest(`GET /eventos/${fakeId} -> 404 evento no encontrado`, async () => {
        const res = await api.get(`/eventos/${fakeId}`);
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Evento ${fakeId} no encontrado`, `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('GET /eventos/localidad/Zaragoza -> 200 eventos futuros en la localidad indicada', async () => {
        const res = await api.get('/eventos/localidad/Zaragoza');
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(Array.isArray(res.data.resultado) && res.data.resultado.length > 0, 'Esperado array con eventos');
    });

    await runTest('GET /eventos/localidad/LocalidadSinEventos -> 404 no se han encontrado eventos', async () => {
        const res = await api.get('/eventos/localidad/LocalidadSinEventos123');
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === 'No se han encontrado eventos', `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('GET /eventos/entradas/:id/General -> 200 precio y entradas disponibles', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const res = await api.get(`/eventos/entradas/${idEventoCreado}/General`);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado.precio === 30, 'Precio esperado 30');
        assert(res.data.resultado.disponibles === 100, 'Disponibles esperadas 100');
    });

    await runTest('GET /eventos/entradas/:id/Inexistente -> 404 error obteniendo datos de entrada', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const res = await api.get(`/eventos/entradas/${idEventoCreado}/TipoFalso`);
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Error obteniendo datos de entrada para evento ${idEventoCreado}`, `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('PUT /eventos/entradas/:id/General/5 -> 200 resta 5 entradas disponibles', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const res = await api.put(`/eventos/entradas/${idEventoCreado}/General/5`);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        const entradaGen = res.data.resultado.entradas.find(e => e.tipo === 'General');
        assert(entradaGen.disponibles === 95, `Esperadas 95 disponibles, recibidas ${entradaGen.disponibles}`);
    });

    await runTest('PUT /eventos/entradas/:id/General/9999 -> 404 error por superar entradas disponibles', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const res = await api.put(`/eventos/entradas/${idEventoCreado}/General/9999`);
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Error actualizando entradas del evento ${idEventoCreado}`, `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('PUT /eventos/:id -> 200 actualiza datos del evento', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const actualizacion = { nombre: 'Concierto Inaugural Modificado 2027' };
        const res = await api.put(`/eventos/${idEventoCreado}`, actualizacion);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado.nombre === actualizacion.nombre, 'Nombre actualizado no coincide');
    });

    await runTest(`PUT /eventos/${fakeId} -> 404 error actualizando evento inexistente`, async () => {
        const res = await api.put(`/eventos/${fakeId}`, { nombre: 'Nombre Inexistente' });
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Error actualizando evento ${fakeId}`, `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('DELETE /eventos/:id -> 200 elimina el evento de prueba', async () => {
        assert(idEventoCreado !== null, 'Se requiere idEventoCreado');
        const res = await api.delete(`/eventos/${idEventoCreado}`);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado._id === idEventoCreado, 'ID eliminado no coincide');
    });

    await runTest(`DELETE /eventos/${fakeId} -> 404 error eliminando evento inexistente`, async () => {
        const res = await api.delete(`/eventos/${fakeId}`);
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Error eliminando evento ${fakeId}`, `Mensaje erróneo: ${res.data.error}`);
    });

    await runTest('DELETE /recintos/:id -> 200 elimina el recinto de prueba', async () => {
        assert(idRecintoCreado !== null, 'Se requiere idRecintoCreado');
        const res = await api.delete(`/recintos/${idRecintoCreado}`);
        assert(res.status === 200, `Esperado 200, recibido ${res.status}`);
        assert(res.data.ok === true, 'Esperado ok: true');
        assert(res.data.resultado._id === idRecintoCreado, 'ID eliminado no coincide');
    });

    await runTest(`DELETE /recintos/${fakeId} -> 404 error eliminando recinto inexistente`, async () => {
        const res = await api.delete(`/recintos/${fakeId}`);
        assert(res.status === 404, `Esperado 404, recibido ${res.status}`);
        assert(res.data.ok === false, 'Esperado ok: false');
        assert(res.data.error === `Error eliminando recinto ${fakeId}`, `Mensaje erróneo: ${res.data.error}`);
    });

    console.log('\n========================================');
    console.log(`RESUMEN DE PRUEBAS: ${passedTests}/${totalTests} superadas`);
    if (failedTests > 0) {
        console.log(`\x1b[31mFallos: ${failedTests}\x1b[0m`);
    } else {
        console.log('\x1b[32m¡Todos los tests pasaron satisfactoriamente!\x1b[0m');
    }
    console.log('========================================\n');

    process.exit(failedTests > 0 ? 1 : 0);
}

main();