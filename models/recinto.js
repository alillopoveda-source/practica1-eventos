const { Schema, model } = require('mongoose');

const recintoSchema = new Schema({
    nombre: { type: String, required: true, minlength: 5 },
    direccion: { type: String, required: true, minlength: 10 },
    localidad: { type: String, required: true, minlength: 3 },
    aforoMaximo: Number
});

module.exports = model('recintos', recintoSchema);