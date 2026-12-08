// Describe el objeto que controla un modal. Materialize implementa estos métodos.
interface ModalMaterialize {
    open(): void;
    close(): void;
}

// Describe cómo inicializamos un modal a partir de un elemento HTML.
interface OpcionesModalMaterialize {
    dismissible: boolean;
}

interface ComponenteModalMaterialize {
    init(elemento: HTMLElement, opciones?: OpcionesModalMaterialize): ModalMaterialize;
}

// El selector se reconstruye al cargar otro dispositivo para reflejar su valor.
interface SelectorMaterialize {
    destroy(): void;
}

interface ComponenteSelectorMaterialize {
    init(elemento: HTMLSelectElement): SelectorMaterialize;
}

// Describe la parte de la biblioteca Materialize que usamos en esta aplicación.
interface BibliotecaMaterialize {
    Modal: ComponenteModalMaterialize;
    FormSelect: ComponenteSelectorMaterialize;
    updateTextFields(): void;
}

// M ya existe gracias al script de index.html; aquí informamos su tipo a TypeScript.
declare const M: BibliotecaMaterialize;

class Main implements EventListenerObject{
    public persona: Persona;
    // Compartimos un modal y recordamos qué dispositivo se eligió para editar.
    private dispositivoSeleccionadoId: number;
    // Conservamos el nombre consultado para los títulos, aunque se edite el campo sin guardar.
    private dispositivoSeleccionadoNombre: string;
    private modalEdicion: ModalMaterialize;
    private modalConfirmacion: ModalMaterialize;
    // El tercer modal reutiliza el mismo tipo: permite llamar a open() y close().
    private modalAgregar: ModalMaterialize;
    private guardandoAlta: boolean = false;
    private selectorTipoAlta: SelectorMaterialize;
    private selectorTipoEdicion: SelectorMaterialize;
    private guardandoEdicion: boolean = false;
    constructor() {

        this.persona = new Persona("Matias", "Ramos", 321321);
        // Preparar el modal no lo abre. Se mostrará al pulsar Agregar.
        // Se cierra con Cancelar para evitar cierres externos mientras se guarda.
        this.modalAgregar = M.Modal.init(document.getElementById("modalAgregarDispositivo"), {dismissible: false});
        document.getElementById("btnAgregarDispositivo").addEventListener("click", this);
        document.getElementById("btnGuardarAlta").addEventListener("click", this);
        document.getElementById("btnCancelarAlta").addEventListener("click", this);
        // Inicializamos el modal una sola vez, antes de consultar los dispositivos.
        this.modalEdicion = M.Modal.init(document.getElementById("modalEditarDispositivo"));
        // La confirmación se cierra con sus botones, para evitar cierres durante el borrado.
        this.modalConfirmacion = M.Modal.init(document.getElementById("modalConfirmarEliminacion"), {dismissible: false});
        document.getElementById("btnConfirmarEliminacion").addEventListener("click", this);
        document.getElementById("btnCancelarEliminacion").addEventListener("click", this);
        document.getElementById("btnGuardarEdicion").addEventListener("click", this);
        document.getElementById("btnEliminarDispositivo").addEventListener("click", this);
        // Consultamos los dispositivos automáticamente al iniciar la aplicación.
        this.buscarDevices();
    }




    handleEvent(object: Event): void {

       
        // currentTarget identifica el control registrado, incluso al pulsar el ícono dentro del botón.
        let elementoClick: HTMLInputElement = <HTMLInputElement>object.currentTarget;
      
        if (elementoClick.id.startsWith("cb_")) {
            console.log(elementoClick.type);
            console.log("Se hizo click sobre un switch");
            //let disp: Device = new Device();
            console.log(elementoClick.id.substring(3));

            console.log("Consulta id" ,elementoClick.getAttribute("miAttr"));
            console.log(elementoClick.checked);

            let disp: Device = new Device();
            disp.id = parseInt(elementoClick.id.substring(3));
            disp.state = elementoClick.checked;

            this.cambiarEstado(disp);
        } else if (elementoClick.id.startsWith("slider_")) {
            // Quitamos el prefijo slider_ para obtener el id y convertimos el valor HTML a número.
            let id: number = parseInt(elementoClick.id.substring(7));
            let analogValue: number = Number(elementoClick.value);
            this.cambiarValorAnalogico(id, analogValue);
        } else if (elementoClick.id.startsWith("edit_")) {
            // El prefijo edit_ permite recuperar el id del dispositivo elegido.
            let id: number = parseInt(elementoClick.id.substring(5));
            this.abrirEdicion(id);
        } else if (elementoClick.id == "btnGuardarEdicion") {
            this.guardarEdicion();
        } else if (elementoClick.id == "btnEliminarDispositivo") {
            this.confirmarEliminacion();
        } else if (elementoClick.id == "btnConfirmarEliminacion") {
            this.eliminarDispositivo();
        } else if (elementoClick.id == "btnCancelarEliminacion") {
            if (!this.guardandoEdicion) {
                this.modalConfirmacion.close();
            }
        } else if (elementoClick.id == "btnAgregarDispositivo") {
            this.abrirAlta();
        } else if (elementoClick.id == "btnGuardarAlta") {
            this.guardarAlta();
        } else if (elementoClick.id == "btnCancelarAlta") {
            if (!this.guardandoAlta) {
                this.modalAgregar.close();
            }
        }else{
        
            this.buscarDevices();
        }


      /*
            
        let iNombre: HTMLInputElement = document.getElementById("iNombre"); 
        this.persona.modificarNombre(iNombre.value);

        let parrafo: HTMLElement = document.getElementById("parrafo"); 
        console.log(parrafo.innerHTML)
        alert("se hizo click " + this.persona.getNombre()); 
        parrafo.innerHTML = "se hizo click " + this.persona.getNombre();
        
        
         
        
        div.hidden = true;
    
        
*/
     
    }
    private abrirAlta(): void {
        if (this.guardandoAlta) {
            return;
        }
        // Cada apertura comienza vacía, sin reutilizar los datos del modal de edición.
        let nombre = document.getElementById("agregarNombre") as HTMLInputElement;
        let descripcion = document.getElementById("agregarDescripcion") as HTMLTextAreaElement;
        let tipo = document.getElementById("agregarTipo") as HTMLSelectElement;
        nombre.value = "";
        descripcion.value = "";
        document.getElementById("mensajeAlta").textContent = "";

        // Materialize crea su propia vista del select: la reconstruimos con el valor inicial.
        if (this.selectorTipoAlta) {
            this.selectorTipoAlta.destroy();
        }
        tipo.value = "0";
        this.selectorTipoAlta = M.FormSelect.init(tipo);
        M.updateTextFields();
        this.modalAgregar.open();
    }

    private guardarAlta(): void {
        // La bandera evita enviar dos POST si se pulsa Guardar varias veces.
        if (this.guardandoAlta) {
            return;
        }
        let nombre = document.getElementById("agregarNombre") as HTMLInputElement;
        let descripcion = document.getElementById("agregarDescripcion") as HTMLTextAreaElement;
        let tipo = document.getElementById("agregarTipo") as HTMLSelectElement;
        let mensaje = document.getElementById("mensajeAlta");
        let nuevoNombre: string = nombre.value.trim();
        if (nuevoNombre.length == 0 || nuevoNombre.length > 64 || descripcion.value.length > 128 ||
            (tipo.value != "0" && tipo.value != "1")) {
            mensaje.textContent = "Ingresá un nombre de hasta 64 caracteres, una descripción de hasta 128 y un tipo válido.";
            return;
        }

        this.bloquearAlta(true);
        mensaje.textContent = "Guardando dispositivo...";
        let consulta: XMLHttpRequest = new XMLHttpRequest();
        consulta.onreadystatechange = () => {
            if (consulta.readyState != 4) {
                return;
            }
            this.bloquearAlta(false);
            // Ante un error conservamos los campos para poder corregirlos.
            if (consulta.status != 201) {
                mensaje.textContent = consulta.status == 0
                    ? "No se pudo confirmar el guardado. Consultá la lista antes de reintentar para evitar duplicados."
                    : "No se pudo crear el dispositivo. Revisá los datos e intentá nuevamente.";
                return;
            }
            // Solo cerramos y refrescamos cuando el backend confirma el INSERT.
            this.modalAgregar.close();
            this.buscarDevices();
        };
        consulta.open("POST", "http://localhost:8000/devices", true);
        consulta.setRequestHeader("Content-Type", "application/json");
        // El id lo genera MySQL; el backend establece state y analogValue en 0.
        consulta.send(JSON.stringify({name: nuevoNombre, description: descripcion.value, type: Number(tipo.value)}));
    }

    private bloquearAlta(bloquear: boolean): void {
        this.guardandoAlta = bloquear;
        (document.getElementById("btnGuardarAlta") as HTMLButtonElement).disabled = bloquear;
        (document.getElementById("btnCancelarAlta") as HTMLButtonElement).disabled = bloquear;
    }

    private abrirEdicion(id: number): void {
        if (this.guardandoEdicion) {
            return;
        }
        // Recordamos la última selección para ignorar respuestas de clics anteriores.
        this.dispositivoSeleccionadoId = id;
        let consulta: XMLHttpRequest = new XMLHttpRequest();
        consulta.onreadystatechange = () => {
            if (consulta.readyState != 4 || this.dispositivoSeleccionadoId != id) {
                return;
            }
            if (consulta.status != 200) {
                alert("No se pudieron cargar los datos del dispositivo.");
                return;
            }

            // El GET existente devuelve una lista, incluso cuando consultamos un solo id.
            let dispositivos: Array<Device>;
            try {
                dispositivos = JSON.parse(consulta.responseText);
            } catch (error) {
                alert("La respuesta del servidor no es válida.");
                return;
            }
            if (!Array.isArray(dispositivos) || dispositivos.length == 0) {
                alert("El dispositivo ya no está disponible.");
                return;
            }

            this.cargarFormularioEdicion(dispositivos[0]);
            // Abrimos solo cuando los campos ya contienen los datos consultados.
            this.modalEdicion.open();
        };
        consulta.open("GET", "http://localhost:8000/devices/" + id, true);
        consulta.send();
    }

    private cargarFormularioEdicion(dispositivo: Device): void {
        this.dispositivoSeleccionadoNombre = dispositivo.name;
        let nombre = document.getElementById("editarNombre") as HTMLInputElement;
        let descripcion = document.getElementById("editarDescripcion") as HTMLTextAreaElement;
        let tipo = document.getElementById("editarTipo") as HTMLSelectElement;

        // Reemplazamos todos los campos para no conservar la edición anterior.
        document.getElementById("mensajeEdicion").textContent = "";
        nombre.value = dispositivo.name;
        descripcion.value = dispositivo.description;
        if (this.selectorTipoEdicion) {
            this.selectorTipoEdicion.destroy();
        }
        tipo.value = String(dispositivo.type);
        this.selectorTipoEdicion = M.FormSelect.init(tipo);
        M.updateTextFields();
        document.getElementById("tituloEditarDispositivo").textContent =
            "Editar: " + this.dispositivoSeleccionadoNombre;
    }

    // Compartimos el bloqueo para impedir guardar y borrar al mismo tiempo.
    private bloquearAccionesEdicion(bloquear: boolean): void {
        this.guardandoEdicion = bloquear;
        let guardar = document.getElementById("btnGuardarEdicion") as HTMLButtonElement;
        let eliminar = document.getElementById("btnEliminarDispositivo") as HTMLButtonElement;
        guardar.disabled = bloquear;
        eliminar.disabled = bloquear;
        let confirmar = document.getElementById("btnConfirmarEliminacion") as HTMLButtonElement;
        let cancelar = document.getElementById("btnCancelarEliminacion") as HTMLButtonElement;
        confirmar.disabled = bloquear;
        cancelar.disabled = bloquear;
    }

    private confirmarEliminacion(): void {
        if (this.guardandoEdicion) {
            return;
        }
        // Abrir la confirmación no envía el DELETE ni modifica los campos del formulario.
        document.getElementById("tituloConfirmarEliminacion").textContent =
            "Eliminar: " + this.dispositivoSeleccionadoNombre;
        document.getElementById("textoConfirmarEliminacion").textContent =
            "¿Querés eliminar este dispositivo? Esta acción no se puede deshacer.";
        document.getElementById("mensajeEliminacion").textContent = "";
        this.modalConfirmacion.open();
    }

    private eliminarDispositivo(): void {
        if (this.guardandoEdicion) {
            return;
        }
        let id: number = this.dispositivoSeleccionadoId;
        // Este método se ejecuta únicamente al pulsar Eliminar en la confirmación.
        let mensaje = document.getElementById("mensajeEliminacion");
        this.bloquearAccionesEdicion(true);
        mensaje.textContent = "Eliminando dispositivo...";
        let consulta: XMLHttpRequest = new XMLHttpRequest();
        consulta.onreadystatechange = () => {
            if (consulta.readyState != 4) {
                return;
            }
            this.bloquearAccionesEdicion(false);
            if (consulta.status != 200) {
                mensaje.textContent = consulta.status == 404
                    ? "El dispositivo ya no existe. Cerrá el modal y volvé a consultar."
                    : "No se pudo eliminar el dispositivo. Podés reintentar.";
                return;
            }
            // Actualizamos la lista solo después de confirmar el borrado en MySQL.
            this.modalConfirmacion.close();
            this.modalEdicion.close();
            this.buscarDevices();
        };
        consulta.open("DELETE", "http://localhost:8000/devices/" + id, true);
        consulta.send();
    }

    private guardarEdicion(): void {
        if (this.guardandoEdicion) {
            return;
        }
        let nombre = document.getElementById("editarNombre") as HTMLInputElement;
        let descripcion = document.getElementById("editarDescripcion") as HTMLTextAreaElement;
        let tipo = document.getElementById("editarTipo") as HTMLSelectElement;
        let mensaje = document.getElementById("mensajeEdicion");

        // Leemos los campos y validamos antes de enviar únicamente los datos editables.
        let nuevoNombre: string = nombre.value.trim();
        let nuevaDescripcion: string = descripcion.value;
        let nuevoTipo: number = Number(tipo.value);
        if (nuevoNombre.length == 0 || nuevoNombre.length > 64 || nuevaDescripcion.length > 128 ||
            (tipo.value != "0" && tipo.value != "1")) {
            mensaje.textContent = "Ingresá un nombre de hasta 64 caracteres, una descripción de hasta 128 y un tipo válido.";
            return;
        }

        this.bloquearAccionesEdicion(true);
        mensaje.textContent = "Guardando cambios...";
        let consulta: XMLHttpRequest = new XMLHttpRequest();
        consulta.onreadystatechange = () => {
            if (consulta.readyState != 4) {
                return;
            }
            this.bloquearAccionesEdicion(false);
            if (consulta.status != 200) {
                // Conservamos el formulario para poder corregir o reintentar.
                mensaje.textContent = "No se pudieron guardar los cambios. Podés reintentar.";
                return;
            }
            this.modalEdicion.close();
            this.buscarDevices();
        };
        consulta.open("PATCH", "http://localhost:8000/devices/" + this.dispositivoSeleccionadoId, true);
        consulta.setRequestHeader("Content-Type", "application/json");
        consulta.send(JSON.stringify({name: nuevoNombre, description: nuevaDescripcion, type: nuevoTipo}));
    }

    private cambiarEstado(disp:Device): void{
        
         let consulta: XMLHttpRequest = new XMLHttpRequest();
        
        consulta.onreadystatechange = () => {
            // Avisamos si el servidor no pudo guardar el cambio (incluye errores de conexión).
            if (consulta.readyState == 4 && consulta.status != 200) {
                alert("No se pudo guardar el estado. Volvé a consultar para ver el valor guardado.");
            }
        };
        // El id viaja en la URL para identificar el dispositivo.
        consulta.open("PATCH", "http://localhost:8000/devices/" + disp.id, true);
        consulta.setRequestHeader("Content-Type", "application/json");
        
        // Enviamos solo state para no sobrescribir el valor analógico.
        consulta.send(JSON.stringify({state: disp.state}));

    }


    private cambiarValorAnalogico(id: number, analogValue: number): void {
        let consulta: XMLHttpRequest = new XMLHttpRequest();
        // Avisamos si falla el guardado, igual que con el switch.
        consulta.onreadystatechange = () => {
            if (consulta.readyState == 4 && consulta.status != 200) {
                alert("No se pudo guardar el valor analógico. Volvé a consultar para ver el valor guardado.");
            }
        };
        consulta.open("PATCH", "http://localhost:8000/devices/" + id, true);
        consulta.setRequestHeader("Content-Type", "application/json");
        // Enviamos únicamente analogValue para conservar el estado del switch.
        consulta.send(JSON.stringify({analogValue: analogValue}));
    }

    private buscarDevices(): void {
        let consulta: XMLHttpRequest = new XMLHttpRequest();
        
        consulta.onreadystatechange = () => {
           
            if (consulta.readyState == 4) {
                if (consulta.status == 200) {
                    
                    let ul: HTMLElement = document.getElementById("dFormulario"); 
                    //console.log(consulta.responseText);

                    let devices:Array<Device> = JSON.parse(consulta.responseText);
                    // Limpiamos la lista anterior antes de mostrar los dispositivos de esta consulta.
                    ul.innerHTML = "";
                    
                    for (let s of devices) {
                        let item: string = '';
                        
                        item += `<li class="collection-item avatar">`
                            
                        if (s.type == 1) {
                            item += `<img src="./static/images/lightbulb.png" alt="" class="circle">`;
                        } else {
                            item += `<img src="./static/images/window.png" alt="" class="circle">`;
                        }
                        item += `
                            <div style="padding-right: 110px;">
                                <span class="titulo">${s.name}</span>
                                <!-- Cada botón abre el modal compartido para su dispositivo. -->
                                <button id="edit_${s.id}" type="button" class="btn-flat waves-effect"
                                    style="padding: 0 8px;" title="Editar dispositivo"
                                    aria-label="Editar dispositivo ${s.id}" aria-haspopup="dialog"
                                    aria-controls="modalEditarDispositivo">
                                    <i class="material-icons" aria-hidden="true">edit</i>
                                </button>
                            </div>
                                 <p>${s.description}
                                 </p>
                        
                           <a href="#!" class="secondary-content">`;
                           
                        if (s.state == true) {
                            item+= `<div class="switch">
                                        <label>
                                        Off
                                        <input id="cb_${s.id}" miAttr="${s.id}" type="checkbox" checked>
                                        <span class="lever"></span>
                                        On
                                        </label>
                                    </div>`
                        } else {
                             item+= `<div class="switch">
                                        <label>
                                        Off
                                        <input id="cb_${s.id}" miAttr="${s.id}"  type="checkbox">
                                        <span class="lever"></span>
                                        On
                                        </label>
                                    </div>`
                        }
                                  
                           
                        item += ` </a>`;

                        // Mostramos el slider de Materialize solamente para dispositivos de tipo 1.
                        if (s.type == 1) {
                            // JSON.parse no crea instancias de Device: usamos 0 si la API aún no envía el valor.
                            let analogValue: number = s.analogValue == null ? 0 : s.analogValue;
                            item += `
                                <div class="control-analogico">
                                <label for="slider_${s.id}">Valor analógico (0 a 100)</label>
                                <p class="range-field">
                                    <input id="slider_${s.id}" type="range" min="0" max="100" value="${analogValue}">
                                </p>
                                </div>`;
                        }

                        item += `</li>`;

                        
                        ul.innerHTML += item;
      
                    
  
                    }
                    
                    for (let s of devices) {
                        // Registramos el botón después de insertar todos los dispositivos en pantalla.
                        let btnEditar = document.getElementById("edit_" + s.id);
                        btnEditar.addEventListener("click", this);
                        let cbSwitch = document.getElementById("cb_"+s.id) as HTMLInputElement;
                        // change detecta el cambio de estado tanto con el mouse como con el teclado.
                        cbSwitch.addEventListener("change", this);
                        // Solo los dispositivos de tipo 1 tienen slider; guardamos al confirmar el movimiento.
                        if (s.type == 1) {
                            let slider = document.getElementById("slider_" + s.id) as HTMLInputElement;
                            slider.addEventListener("change", this);
                        }
                    }
                } else {
                    console.log("Algo salio mal " + consulta.status);
                }                
                
            }
        };
        consulta.open("GET", "http://localhost:8000/devices", true);

        consulta.send();
    
        console.log("Termine de hacer la consulta");
    }
}



window.addEventListener("load", () => {
    let miClase: Main = new Main();
    
    let btnConsultar = document.getElementById("btnConsultar") as HTMLButtonElement;
    btnConsultar.addEventListener("click", miClase);
    
  
    let personasJson = [{"nombre": 'matias', 'edad': 38 },{'edad':23,'nombre':'Ramos'}];
    

    let personaStr = JSON.stringify(personasJson);


  



    
    
  

    
});


 
