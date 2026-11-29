require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PUERTO || process.env.PORT || 8080;

mongoose.connect(process.env.URL_BD || 'mongodb://127.0.0.1:27017/eventos')
    .then(() => console.log('Conectado a MongoDB'))
    .catch(err => console.error('Error conectando a MongoDB:', err));

app.use(express.json());
app.use('/recintos', require('./routes/recintos'));
app.use('/eventos', require('./routes/eventos'));

app.listen(PORT, () => console.log(`Servidor escuchando en puerto ${PORT}`));