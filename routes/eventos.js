const express = require('express');
const Evento = require('../models/evento');
const Recinto = require('../models/recinto');
const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const resultado = await Evento.find().populate('recinto');
        if (!resultado.length) return res.status(500).json({ ok: false, error: 'No se han encontrado eventos' });
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(500).json({ ok: false, error: 'No se han encontrado eventos' });
    }
});

router.get('/localidad/:nombre', async (req, res) => {
    try {
        const recintos = await Recinto.find({ localidad: req.params.nombre });
        const idsRecintos = recintos.map(r => r._id);
        const resultado = await Evento.find({
            recinto: { $in: idsRecintos },
            fecha: { $gt: new Date() }
        }).populate('recinto');

        if (!resultado.length) return res.status(404).json({ ok: false, error: 'No se han encontrado eventos' });
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: 'No se han encontrado eventos' });
    }
});

router.get('/entradas/:idEvento/:tipoEntrada', async (req, res) => {
    try {
        const evento = await Evento.findById(req.params.idEvento);
        const entrada = evento?.entradas.find(e => e.tipo === req.params.tipoEntrada);
        if (!entrada) return res.status(404).json({ ok: false, error: `Error obteniendo datos de entrada para evento ${req.params.idEvento}` });
        res.status(200).json({ ok: true, resultado: { precio: entrada.precio, disponibles: entrada.disponibles } });
    } catch {
        res.status(404).json({ ok: false, error: `Error obteniendo datos de entrada para evento ${req.params.idEvento}` });
    }
});

router.put('/entradas/:idEvento/:tipoEntrada/:cantidad', async (req, res) => {
    try {
        const cantidad = Number(req.params.cantidad);
        const evento = await Evento.findById(req.params.idEvento);
        const entrada = evento?.entradas.find(e => e.tipo === req.params.tipoEntrada);

        if (!entrada || isNaN(cantidad) || cantidad <= 0 || entrada.disponibles < cantidad) {
            return res.status(404).json({ ok: false, error: `Error actualizando entradas del evento ${req.params.idEvento}` });
        }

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
        if (!resultado) return res.status(404).json({ ok: false, error: `Evento ${req.params.id} no encontrado` });
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Evento ${req.params.id} no encontrado` });
    }
});

router.post('/', async (req, res) => {
    try {
        const resultado = await new Evento(req.body).save();
        res.status(201).json({ ok: true, resultado });
    } catch {
        res.status(500).json({ ok: false, error: 'Error añadiendo evento' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const resultado = await Evento.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!resultado) return res.status(404).json({ ok: false, error: `Error actualizando evento ${req.params.id}` });
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Error actualizando evento ${req.params.id}` });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const resultado = await Evento.findByIdAndDelete(req.params.id);
        if (!resultado) return res.status(404).json({ ok: false, error: `Error eliminando evento ${req.params.id}` });
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Error eliminando evento ${req.params.id}` });
    }
});

module.exports = router;