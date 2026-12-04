class Main implements EventListenerObject{
    public persona: Persona;
    constructor() {

        this.persona = new Persona("Matias", "Ramos", 321321);
    }




    handleEvent(object: Event): void {

       
        let elementoClick: HTMLInputElement = <HTMLInputElement>object.target;
      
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
                            <span class="titulo">${s.name}</span>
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
                                <label for="slider_${s.id}">Valor analógico (0 a 100)</label>
                                <p class="range-field">
                                    <input id="slider_${s.id}" type="range" min="0" max="100" value="${analogValue}">
                                </p>`;
                        }

                        item += `</li>`;

                        
                        ul.innerHTML += item;
      
                    
  
                    }
                    
                    for (let s of devices) {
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
    
    let btnConsultar: HTMLInputElement = document.getElementById("btnConsultar");
    btnConsultar.addEventListener("click", miClase);
    
    let btnGuardar: HTMLInputElement = document.getElementById("btnGuardar");
    btnGuardar.addEventListener("click", miClase);
  
    let personasJson = [{"nombre": 'matias', 'edad': 38 },{'edad':23,'nombre':'Ramos'}];
    

    let personaStr = JSON.stringify(personasJson);


  



    
    
  

    
});


 
