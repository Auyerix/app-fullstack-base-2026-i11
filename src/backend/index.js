//=======[ Settings, Imports & Data ]==========================================

var PORT    = 3000;

var express = require('express');
var app     = express();
var connection   = require('./mysql-connector');

// to parse application/json
app.use(express.json()); 
// to serve static files
app.use(express.static('/home/node/app/static/'));

//=======[ Main module code ]==================================================

app.get('/devices/', function(req, res, next) {
    connection.query("SELECT * FROM Devices",function(error,respuesta,campos){
        if(error!=null){
            res.status(500).send({mensaje:"No funciono la consulta"})
        }else{
            res.status(200).send(respuesta);
        }

    });
    
});

// El alta recibe los campos del modal; MySQL genera el id automáticamente.
app.post('/devices', (req, res) => {
    const datos = req.body;
    // Validamos también aquí: el servidor no debe depender de la validación del navegador.
    if (!datos || typeof datos.name !== 'string' || datos.name.trim().length === 0 ||
        datos.name.trim().length > 64 || typeof datos.description !== 'string' ||
        datos.description.length > 128 || (datos.type !== 0 && datos.type !== 1)) {
        return res.status(400).send({mensaje: 'Nombre, descripción o tipo inválidos'});
    }

    // Los valores viajan separados del SQL. Todo dispositivo comienza apagado y con valor 0.
    connection.query('INSERT INTO Devices (name, description, type, state, analogValue) VALUES (?, ?, ?, ?, ?)',
        [datos.name.trim(), datos.description, datos.type, 0, 0], (error, resultado) => {
            if (error) {
                return res.status(500).send({mensaje: 'No se pudo crear el dispositivo'});
            }
            // Respondemos con 201 solo después de que MySQL confirma la creación.
            res.status(201).send({id: resultado.insertId, mensaje: 'Dispositivo creado'});
        });
});

app.get('/devices/:id', function(req, res, next) {
    // Validamos el id antes de consultar: debe ser un entero positivo.
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).send({mensaje: 'Se requiere un id entero positivo'});
    }

    // El parámetro se envía separado del SQL para evitar inyección SQL.
    connection.query("SELECT * FROM Devices WHERE id = ?", [id], function(error,respuesta,campos){
        if(error!=null){
            res.status(500).send({mensaje:"No funciono la consulta "+error})
        }else{
            res.status(200).send(respuesta);
        }

    });
});
app.get('/algo',(req,res,next)=>{
  
    res.send("<h1>Hola mundo</h1>");
}) 

// La edición del modal tiene su propia validación y conserva state y analogValue.
function guardarDatosDispositivo(id, datos, res) {
    if (typeof datos.name !== 'string' || datos.name.trim().length === 0 || datos.name.trim().length > 64 ||
        typeof datos.description !== 'string' || datos.description.length > 128 ||
        !Number.isInteger(datos.type) || (datos.type !== 0 && datos.type !== 1)) {
        return res.status(400).send({mensaje: 'Nombre, descripción o tipo inválidos'});
    }
    connection.query('UPDATE Devices SET name = ?, description = ?, type = ? WHERE id = ?',
        [datos.name.trim(), datos.description, datos.type, id], (error, resultado) => {
            if (error) {
                return res.status(500).send({mensaje: 'No se pudieron guardar los datos'});
            }
            if (resultado.affectedRows === 0) {
                return res.status(404).send({mensaje: 'El dispositivo no existe'});
            }
            res.status(200).send({mensaje: 'Datos actualizados'});
        });
}

// El id de la URL identifica el dispositivo que queremos actualizar.
app.patch('/devices/:id', (req, res) => {
    const id = Number(req.params.id);
    // Validamos los datos antes de ejecutar la consulta.
    if (!Number.isSafeInteger(id) || id <= 0 || !req.body) {
        return res.status(400).send({mensaje: 'Se requiere un id positivo y datos para actualizar'});
    }

    // Cada control envía un solo campo; rechazamos peticiones vacías o con ambos campos.
    const tieneState = req.body.state !== undefined;
    const tieneAnalogValue = req.body.analogValue !== undefined;
    const tieneEdicion = req.body.name !== undefined || req.body.description !== undefined || req.body.type !== undefined;
    // Derivamos la edición a una función separada y rechazamos operaciones mezcladas.
    if (tieneEdicion) {
        if (tieneState || tieneAnalogValue) {
            return res.status(400).send({mensaje: 'No mezcles la edición con cambios de estado o valor analógico'});
        }
        return guardarDatosDispositivo(id, req.body, res);
    }
    if (tieneState === tieneAnalogValue) {
        return res.status(400).send({mensaje: 'Enviá solo state o analogValue'});
    }

    let sql;
    let valor;
    if (tieneState) {
        if (typeof req.body.state !== 'boolean') {
            return res.status(400).send({mensaje: 'state debe ser booleano'});
        }
        sql = 'UPDATE Devices SET state = ? WHERE id = ?';
        valor = req.body.state ? 1 : 0;
    } else {
        // El rango coincide con el slider y también se valida en el servidor.
        if (!Number.isInteger(req.body.analogValue) || req.body.analogValue < 0 || req.body.analogValue > 100) {
            return res.status(400).send({mensaje: 'analogValue debe ser un entero entre 0 y 100'});
        }
        sql = 'UPDATE Devices SET analogValue = ? WHERE id = ?';
        valor = req.body.analogValue;
    }

    // Las consultas son fijas y los valores viajan como parámetros, modificando solo una columna.
    connection.query(sql,
        [valor, id], (error, resultado) => {
            if (error) {
                return res.status(500).send({mensaje: 'No se pudo guardar el cambio'});
            }
            if (resultado.affectedRows === 0) {
                return res.status(404).send({mensaje: 'El dispositivo no existe'});
            }
            // Confirmamos el éxito solamente después de la respuesta de MySQL.
            res.status(200).send({mensaje: 'Dispositivo actualizado'});
        });
});

// Eliminamos únicamente el dispositivo identificado por un id válido.
app.delete('/devices/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).send({mensaje: 'Se requiere un id entero positivo'});
    }
    // El parámetro evita concatenar datos recibidos dentro del SQL.
    connection.query('DELETE FROM Devices WHERE id = ?', [id], (error, resultado) => {
        if (error) {
            return res.status(500).send({mensaje: 'No se pudo eliminar el dispositivo'});
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).send({mensaje: 'El dispositivo no existe'});
        }
        res.status(200).send({mensaje: 'Dispositivo eliminado'});
    });
});

app.listen(PORT, function(req, res) {
    console.log("NodeJS API running correctly");
});

//=======[ End of file ]=======================================================
