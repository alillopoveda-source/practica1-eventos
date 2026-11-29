const { Schema, model } = require('mongoose');

const entradaSchema = new Schema({
    tipo: { type: String, required: true, minlength: 3 },
    precio: { type: Number, required: true, min: 0 },
    disponibles: { type: Number, required: true, min: 0, validate: Number.isInteger }
});

const eventoSchema = new Schema({
    nombre: { type: String, required: true, minlength: 5 },
    fecha: { type: Date, required: true },
    recinto: { type: Schema.Types.ObjectId, ref: 'recintos', required: true },
    entradas: [entradaSchema]
});

module.exports = model('eventos', eventoSchema);