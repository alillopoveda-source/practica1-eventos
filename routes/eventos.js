const router = require('express').Router();
const Evento = require('../models/evento');
const Recinto = require('../models/recinto');

router.get('/', async (req, res) => {
    try {
        const resultado = await Evento.find().populate('recinto');
        if (!resultado.length) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(500).json({ ok: false, error: 'No se han encontrado eventos' });
    }
});

router.get('/localidad/:nombre', async (req, res) => {
    try {
        const recintos = await Recinto.find({ localidad: req.params.nombre });
        const resultado = await Evento.find({
            recinto: { $in: recintos.map(r => r._id) },
            fecha: { $gt: new Date() }
        }).populate('recinto');
        if (!resultado.length) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: 'No se han encontrado eventos' });
    }
});

router.get('/entradas/:idEvento/:tipoEntrada', async (req, res) => {
    try {
        const evento = await Evento.findById(req.params.idEvento);
        const entrada = evento.entradas.find(e => e.tipo === req.params.tipoEntrada);
        res.status(200).json({ ok: true, resultado: { precio: entrada.precio, disponibles: entrada.disponibles } });
    } catch {
        res.status(404).json({ ok: false, error: `Error obteniendo datos de entrada para evento ${req.params.idEvento}` });
    }
});

router.put('/entradas/:idEvento/:tipoEntrada/:cantidad', async (req, res) => {
    try {
        const cantidad = Number(req.params.cantidad);
        const evento = await Evento.findById(req.params.idEvento);
        const entrada = evento.entradas.find(e => e.tipo === req.params.tipoEntrada);
        if (isNaN(cantidad) || cantidad <= 0 || entrada.disponibles < cantidad) throw 0;

        entrada.disponibles -= cantidad;
        const resultado = await evento.save();
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Error actualizando entradas del evento ${req.params.idEvento}` });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const resultado = await Evento.findById(req.params.id).populate('recinto');
        if (!resultado) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Evento ${req.params.id} no encontrado` });
    }
});

router.post('/', async (req, res) => {
    try {
        const resultado = await Evento.create(req.body);
        res.status(201).json({ ok: true, resultado });
    } catch {
        res.status(500).json({ ok: false, error: 'Error añadiendo evento' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const resultado = await Evento.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!resultado) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Error actualizando evento ${req.params.id}` });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const resultado = await Evento.findByIdAndDelete(req.params.id);
        if (!resultado) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Error eliminando evento ${req.params.id}` });
    }
});

module.exports = router;