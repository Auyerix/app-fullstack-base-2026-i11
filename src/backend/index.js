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

app.get('/devices/:id', function(req, res, next) {
     connection.query("SELECT * FROM Devices where id= "+req.params.id,function(error,respuesta,campos){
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

// El id de la URL identifica el dispositivo cuyo estado o valor analógico queremos cambiar.
app.patch('/devices/:id', (req, res) => {
    const id = Number(req.params.id);
    // Validamos los datos antes de ejecutar la consulta.
    if (!Number.isSafeInteger(id) || id <= 0 || !req.body) {
        return res.status(400).send({mensaje: 'Se requiere un id positivo y datos para actualizar'});
    }

    // Cada control envía un solo campo; rechazamos peticiones vacías o con ambos campos.
    const tieneState = req.body.state !== undefined;
    const tieneAnalogValue = req.body.analogValue !== undefined;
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

app.listen(PORT, function(req, res) {
    console.log("NodeJS API running correctly");
});

//=======[ End of file ]=======================================================
