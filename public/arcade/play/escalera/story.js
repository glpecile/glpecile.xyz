'use strict';
const people = [
  {name:'Lili',color:'#e7a4ba',hair:'#413859',shirt:'#69ac97',intro:'Lleva una llave que no abre ninguna puerta. No recuerda de dónde viene.',power:'Ojo de costurera',powerText:'Mirá la jugada exacta del rival.',kind:'read',object:'una llave',reveal:'Lili fue costurera. Durante años guardó **la llave de la casa de su hermana**, aunque ya no se hablaban. La última noche salió a devolverla. **Nunca llegó.**',memories:['Una mesa para dos. El segundo plato siempre frío.','Alguien del otro lado de una puerta dijo tu nombre.','El vestido quedó listo. La disculpa, no.','La llave te marcó la palma durante todo el viaje.','Una llamada perdida. Después, otra.','No recordás la calle, pero sí la lluvia.','Una voz: «No hacía falta que trajeras nada».','La puerta nunca estuvo cerrada con llave.']},
  {name:'Simón',color:'#f5c27f',hair:'#645057',shirt:'#d98b64',intro:'Tiene un boleto sin destino. Jura que alguien lo está esperando arriba.',power:'Un minuto más',powerText:'Tu próxima derrota no cuesta un latido.',kind:'shield',object:'un boleto',reveal:'Simón manejaba el último colectivo. Esa noche frenó fuera de la parada para que **una nena no volviera sola**. No sobrevivió al accidente que ocurrió después. Recordaba el retraso como una culpa. *La nena recordaba que alguien la había esperado.*',memories:['El reloj del tablero adelantaba siete minutos.','«No puedo esperarte toda la vida», dijo alguien.','Un asiento vacío al lado de la ventana.','El boleto de una pasajera que no tenía monedas.','Un dibujo pegado al parabrisas.','El olor de un freno caliente, en la lluvia.','Tus manos siguieron al volante cuando todo calló.','Una nena llegó a su casa porque vos frenaste.']},
  {name:'Diana',color:'#b7a0df',hair:'#382f50',shirt:'#9580c5',intro:'Trae una libreta llena de nombres tachados. El suyo no aparece.',power:'Letra chica',powerText:'Tu próximo empate cuenta como victoria.',kind:'tie',object:'una libreta',reveal:'**Diana anotaba los nombres** de quienes pasaban por la guardia. Se acordaba de todas las personas que no pudo salvar, pero de ninguna de las que volvieron a su casa. Murió creyendo que *su lista era una deuda*.',memories:['Una lapicera azul atada con un hilo.','Tu nombre nunca estaba en la lista de descanso.','Alguien te agradeció. Vos miraste el reloj.','Un café que se enfrió tres veces.','La lista de los que faltan pesa más que la de los que están.','Un pasillo demasiado blanco.','Por primera vez, otra persona te sostuvo la mano.','Los nombres tachados también eran personas que volvieron a casa.']}
];
const monsters = [
  {name:'El señor Después',type:'clock',color:'#c7a178',object:'un reloj sin agujas'},
  {name:'La deuda chiquita',type:'blob',color:'#a89ab9',object:'una moneda tibia'},
  {name:'El aplauso vacío',type:'star',color:'#bba469',object:'una medalla de cartón'},
  {name:'La llamada perdida',type:'phone',color:'#7fae9c',object:'un teléfono sin cable'},
  {name:'El casi',type:'blob',color:'#b47d87',object:'una carta sin terminar'},
  {name:'La silla de nadie',type:'chair',color:'#7e9eaf',object:'una foto doblada'},
  {name:'El inspector de bolsillos',type:'blob',color:'#8ba58c',object:'una piedrita lisa'},
  {name:'La excusa con patas',type:'star',color:'#a887a1',object:'una nota de disculpa'},
  {name:'El eco educado',type:'phone',color:'#baa482',object:'un nombre en un papel'},
  {name:'El peso pluma',type:'clock',color:'#8d96b3',object:'una pluma de metal'}
];
// Every surreal sentence has a specific, discoverable referent in this life.
const lives = [
  {min:3,max:5,traceMeaning:'El hilo era el de sus vestidos; las dos tazas, las meriendas con su hermana; la lluvia, la última noche.',encounters:[
    ['Tu hermana','«Me cosiste una boca en el bolsillo. Todavía espero que la uses».','La hermana esperaba una conversación, no otro regalo cosido.'],
    ['Tu madre','«El segundo plato aprendió a comer frío».','Su madre dejaba la cena servida cuando Lili se quedaba trabajando.'],
    ['La clienta del vestido azul','«Mi boda tiene mangas. Tu perdón sigue desnudo».','Lili terminaba encargos ajenos mientras postergaba la disculpa a su hermana.'],
    ['Tu hermana al teléfono','«Mis dientes suenan en tu cartera, pero nunca me das una oreja».','El teléfono vibraba entre las llaves. Lili no atendió las últimas llamadas.'],
    ['La vecina del pasillo','«Tu puerta tiene dos cumpleaños y ninguna visita».','Habían pasado dos años sin que Lili visitara a su hermana.'],
    ['Tu padre en la mesa','«La silla vacía se comió toda la sopa».','Tras la muerte del padre, el silencio ocupó las comidas familiares.'],
    ['El cerrajero','«Esta llave abre una mano, no una casa».','La puerta de su hermana estaba abierta; era Lili quien no podía soltar la llave.'],
    ['Tu hermana de chica','«Mi rodilla lleva tu firma, pero tu carta no».','Lili le curaba las rodillas de niña. De adulta, no consiguió terminar una carta.'],
    ['El hombre del paraguas','«La lluvia te dobló por una calle que no sabe devolver gente».','Un desconocido le ofreció un paraguas en la calle de su último viaje.'],
    ['Tu hermana frente a la puerta','«Pesás menos que una llave y más que todos mis inviernos».','La hermana no necesitaba el objeto: extrañaba a Lili desde hacía años.']
  ]},
  {min:3,max:5,traceMeaning:'La línea era la del colectivo; el dibujo, un regalo de la nena; el reloj adelantado, el tablero del vehículo.',encounters:[
    ['El supervisor','«Tus siete minutos llegaron antes que vos a la oficina».','El supervisor medía sus retrasos con el reloj adelantado del colectivo.'],
    ['La pasajera sin monedas','«Mi bolsillo tenía un agujero del tamaño de una casa».','La pasajera no podía pagar el boleto; Simón la llevó de todos modos.'],
    ['La nena del dibujo','«Te dibujé cuatro ruedas para que no te canses de esperarme».','La nena le regaló un dibujo del colectivo por haberla esperado.'],
    ['Tu hija por teléfono','«Tu voz siempre llega en un asiento que ya bajó».','Su hija solía escuchar mensajes grabados porque él estaba manejando.'],
    ['Tu compañero de turno','«El último viaje tiene un primer pasajero que todavía no nació».','El compañero bromeaba con sus ganas de ayudar a cualquiera que apareciera.'],
    ['La madre en la parada','«Guardé una silla para el hombre que trajo mi mundo de vuelta».','La madre quería agradecerle que su hija hubiera vuelto a casa.'],
    ['El vendedor de boletos','«Te vendí un destino. Vos insististe en comprar tiempo».','Simón daba tiempo a los pasajeros aunque eso le costara llegar tarde.'],
    ['La nena bajo la lluvia','«Mi paraguas tiene ruedas y un señor adentro».','Para ella, el colectivo y Simón eran el refugio de esa noche.'],
    ['La operadora de radio','«Te llamé por tu número. Contestó una calle vacía».','La radio dejó de recibir respuesta después del accidente.'],
    ['Tu hija cuando era chica','«Papá, el freno se comió el trueno».','Su hija recordaba de niña el sonido de los frenos; Simón lo oyó por última vez esa noche.']
  ]},
  {min:3,max:5,traceMeaning:'La lapicera estaba atada al mostrador de la guardia; los círculos eran cafés olvidados; la franja, el pasillo del hospital.',encounters:[
    ['La jefa de guardia','«Tu descanso está internado en la cama que no existe».','La jefa nunca encontraba un reemplazo para que Diana descansara.'],
    ['El hombre de la cama cuatro','«Me devolviste el lunes. Yo solamente había pedido aire».','Un paciente al que estabilizó pudo volver a casa y seguir su vida.'],
    ['La hija de una paciente','«Mis gracias no caben en tu reloj».','Diana estaba tan agotada que no pudo escuchar el agradecimiento de una familia.'],
    ['Tu compañero del turno noche','«Tu nombre hace ruido en todos los teléfonos menos en el tuyo».','Todos la llamaban cuando necesitaban ayuda; ella nunca pedía ayuda para sí.'],
    ['El paciente que faltó','«Mi nombre es una piedra. No una orden de cargarla».','Diana había convertido el recuerdo de un paciente fallecido en una culpa constante.'],
    ['La mujer del alta','«Tachaste mi silla cuando volví a aprender a caminar».','Un nombre tachado de la lista también significaba alguien dado de alta.'],
    ['El enfermero nuevo','«Tu bolsillo lleva una guardia que ya terminó».','Diana se llevaba a casa las listas y las preocupaciones del hospital.'],
    ['Tu madre','«Te hice una cama. Vos la usaste para guardar mañanas».','Su madre le pedía que durmiera, pero Diana siempre prometía descansar después.'],
    ['La doctora que te recibió','«Por fin tu nombre ocupa la línea que dejabas vacía».','En su última noche Diana apareció por primera vez en la lista como paciente.'],
    ['Tu compañero junto a la cama','«Esta vez la mano que tiembla tiene permiso para ser tuya».','Al morir, fue su compañero quien le sostuvo la mano, invirtiendo sus roles.']
  ]}
];
// Object and recollection belong to the same encounter, never to an arbitrary floor.
const keepsakes=[
  [
    ['un retazo de tela roja','Guardabas palabras entre las costuras.'],
    ['una cuchara rayada','Alguien dejaba tu plato servido, aunque llegaras tarde.'],
    ['un botón azul','Terminaste este vestido antes que esa carta.'],
    ['un auricular quebrado','Había voces dentro de tu cartera. No contestaste.'],
    ['una vela gastada','Dos cumpleaños frente a una puerta sin visitas.'],
    ['una foto de una mesa','Desde que esa silla quedó vacía, nadie quiso ocuparla.'],
    ['una llave','Llevabas la llave aun sabiendo que la puerta estaba abierta.'],
    ['una venda doblada','Una rodilla raspada. Tus manos todavía sabían cuidar.'],
    ['un mango de paraguas','La lluvia. Una esquina. Una mano que ofreció refugio.'],
    ['una bufanda remendada','No esperaban un paquete. Te esperaban a vos.']
  ],
  [
    ['un reloj de tablero','Sus agujas adelantaban siete minutos. Vos creías llegar tarde.'],
    ['un boleto marcado','Faltaban monedas. El boleto igual cambió de manos.'],
    ['un dibujo con cuatro ruedas','Alguien te dibujó al volante con una sonrisa enorme.'],
    ['una cinta de voz','Tu voz quedaba grabada cuando no podías estar.'],
    ['un cartel de última parada','Siempre mirabas una vez más antes de cerrar la puerta.'],
    ['una invitación doblada','Había una mesa en la que querían darte las gracias.'],
    ['un rollo de boletos','El horario importaba menos que quién faltaba subir.'],
    ['un paraguas pequeño','Cuatro ruedas podían ser un techo para alguien.'],
    ['una radio sin antena','Una voz repetía tu número en una calle vacía.'],
    ['una foto del colectivo','El ruido del freno era familiar. Esa vez, fue el último.']
  ],
  [
    ['una credencial doblada','Tu turno terminaba en el papel. Nunca en el pasillo.'],
    ['un calendario abierto en lunes','Alguien volvió a tener mañanas gracias a esas manos.'],
    ['una nota de agradecimiento','La guardaste sin leerla. El reloj pedía otra cosa.'],
    ['un busca gastado','Todos podían llamarte. Vos no llamabas a nadie.'],
    ['un nombre en papel','Lo guardaste como si recordarlo exigiera cargarlo.'],
    ['un formulario de alta','Este nombre tachado no era una ausencia. Era una vuelta a casa.'],
    ['una lapicera atada','En tu bolsillo había turnos que ya habían terminado.'],
    ['una funda de almohada','Una cama lista. Otro descanso que prometiste para mañana.'],
    ['una pulsera de hospital','Tu nombre estaba ahora del otro lado del mostrador.'],
    ['un pañuelo doblado','Otra mano sostuvo la tuya, por primera vez en años.']
  ]
];
