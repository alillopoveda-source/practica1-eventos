const router = require('express').Router();
const Recinto = require('../models/recinto');

router.get('/', async (req, res) => {
    try {
        const resultado = await Recinto.find();
        if (!resultado.length) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(500).json({ ok: false, error: 'No se han encontrado recintos' });
    }
});

router.get('/localidad/:nombre', async (req, res) => {
    try {
        const resultado = await Recinto.find({ localidad: req.params.nombre });
        if (!resultado.length) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: 'No se han encontrado recintos de la localidad indicada' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const resultado = await Recinto.findById(req.params.id);
        if (!resultado) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Recinto ${req.params.id} no encontrado` });
    }
});

router.post('/', async (req, res) => {
    try {
        const resultado = await Recinto.create(req.body);
        res.status(201).json({ ok: true, resultado });
    } catch {
        res.status(500).json({ ok: false, error: 'Error añadiendo recinto' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const resultado = await Recinto.findByIdAndDelete(req.params.id);
        if (!resultado) throw 0;
        res.status(200).json({ ok: true, resultado });
    } catch {
        res.status(404).json({ ok: false, error: `Error eliminando recinto ${req.params.id}` });
    }
});

module.exports = router;