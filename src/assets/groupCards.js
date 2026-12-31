// Group cards played by the whole table at the end of each round.
// Format: { id, en: { q }, es: { q } }; whoAmongUs cards also carry `couples` in each language.

export const GROUP_FORMATS = ['whoAmongUs', 'wouldYouRather', 'roundOf']

export const groupCards = {
  whoAmongUs: [
    {
      id: 'who-1',
      en: {
        q: 'Who among us would survive a zombie apocalypse?',
        couples: 'Which of us two would survive a zombie apocalypse?',
      },
      es: {
        q: '¿Quién de aquí sobreviviría a un apocalipsis zombi?',
        couples: '¿Quién de la pareja sobreviviría a un apocalipsis zombi?',
      },
    },
    {
      id: 'who-2',
      en: {
        q: 'Who among us would end up on the news by accident?',
        couples: 'Which of us two would end up on the news by accident?',
      },
      es: {
        q: '¿Quién de aquí acabaría saliendo en las noticias por accidente?',
        couples: '¿Quién de la pareja acabaría saliendo en las noticias por accidente?',
      },
    },
    {
      id: 'who-3',
      en: {
        q: 'Who among us would win a reality show?',
        couples: 'Which of us two would win a reality show?',
      },
      es: {
        q: '¿Quién de aquí ganaría un reality?',
        couples: '¿Quién de la pareja ganaría un reality?',
      },
    },
    {
      id: 'who-4',
      en: {
        q: 'Who among us would adopt ten pets if nobody stopped them?',
        couples: 'Which of us two would adopt ten pets if nobody stopped them?',
      },
      es: {
        q: '¿Quién de aquí adoptaría diez mascotas si nadie se lo impidiera?',
        couples: '¿Quién de la pareja adoptaría diez mascotas si nadie se lo impidiera?',
      },
    },
    {
      id: 'who-5',
      en: {
        q: 'Who among us would lose their keys twice in the same day?',
        couples: 'Which of us two would lose their keys twice in the same day?',
      },
      es: {
        q: '¿Quién de aquí perdería las llaves dos veces en el mismo día?',
        couples: '¿Quién de la pareja perdería las llaves dos veces en el mismo día?',
      },
    },
    {
      id: 'who-6',
      en: {
        q: 'Who among us would cry at an advert?',
        couples: 'Which of us two would cry at an advert?',
      },
      es: {
        q: '¿Quién de aquí lloraría con un anuncio?',
        couples: '¿Quién de la pareja lloraría con un anuncio?',
      },
    },
    {
      id: 'who-7',
      en: {
        q: 'Who among us would talk their way out of a parking ticket?',
        couples: 'Which of us two would talk their way out of a parking ticket?',
      },
      es: {
        q: '¿Quién de aquí se libraría de una multa a base de labia?',
        couples: '¿Quién de la pareja se libraría de una multa a base de labia?',
      },
    },
    {
      id: 'who-8',
      en: {
        q: 'Who among us would start a business in a month?',
        couples: 'Which of us two would start a business in a month?',
      },
      es: {
        q: '¿Quién de aquí montaría un negocio en un mes?',
        couples: '¿Quién de la pareja montaría un negocio en un mes?',
      },
    },
    {
      id: 'who-9',
      en: {
        q: 'Who among us would move to another country on a whim?',
        couples: 'Which of us two would move to another country on a whim?',
      },
      es: {
        q: '¿Quién de aquí se mudaría a otro país de un día para otro?',
        couples: '¿Quién de la pareja se mudaría a otro país de un día para otro?',
      },
    },
    {
      id: 'who-10',
      en: {
        q: 'Who among us would laugh at the worst possible moment?',
        couples: 'Which of us two would laugh at the worst possible moment?',
      },
      es: {
        q: '¿Quién de aquí se reiría en el peor momento posible?',
        couples: '¿Quién de la pareja se reiría en el peor momento posible?',
      },
    },
    {
      id: 'who-11',
      en: {
        q: 'Who among us would get lost even with the GPS on?',
        couples: 'Which of us two would get lost even with the GPS on?',
      },
      es: {
        q: '¿Quién de aquí se perdería incluso con el GPS puesto?',
        couples: '¿Quién de la pareja se perdería incluso con el GPS puesto?',
      },
    },
    {
      id: 'who-12',
      en: {
        q: 'Who among us would make friends with a stranger on a train?',
        couples: 'Which of us two would make friends with a stranger on a train?',
      },
      es: {
        q: '¿Quién de aquí haría amistad con cualquiera en un tren?',
        couples: '¿Quién de la pareja haría amistad con cualquiera en un tren?',
      },
    },
    {
      id: 'who-13',
      en: {
        q: 'Who among us would sign up for karaoke before anyone else?',
        couples: 'Which of us two would sign up for karaoke before anyone else?',
      },
      es: {
        q: '¿Quién de aquí se apuntaría al karaoke antes que nadie?',
        couples: '¿Quién de la pareja se apuntaría al karaoke antes que nadie?',
      },
    },
    {
      id: 'who-14',
      en: {
        q: 'Who among us would plan a holiday down to the minute?',
        couples: 'Which of us two would plan a holiday down to the minute?',
      },
      es: {
        q: '¿Quién de aquí planificaría unas vacaciones al minuto?',
        couples: '¿Quién de la pareja planificaría unas vacaciones al minuto?',
      },
    },
    {
      id: 'who-15',
      en: {
        q: 'Who among us would happily eat the same breakfast every day for a year?',
        couples: 'Which of us two would happily eat the same breakfast every day for a year?',
      },
      es: {
        q: '¿Quién de aquí desayunaría lo mismo todos los días durante un año sin quejarse?',
        couples:
          '¿Quién de la pareja desayunaría lo mismo todos los días durante un año sin quejarse?',
      },
    },
    {
      id: 'who-16',
      en: {
        q: 'Who among us would last a week without the internet?',
        couples: 'Which of us two would last a week without the internet?',
      },
      es: {
        q: '¿Quién de aquí aguantaría una semana sin internet?',
        couples: '¿Quién de la pareja aguantaría una semana sin internet?',
      },
    },
    {
      id: 'who-17',
      en: {
        q: 'Who among us would win a quiz night?',
        couples: 'Which of us two would win a quiz night?',
      },
      es: {
        q: '¿Quién de aquí ganaría una noche de trivial?',
        couples: '¿Quién de la pareja ganaría una noche de trivial?',
      },
    },
    {
      id: 'who-18',
      en: {
        q: 'Who among us would keep a secret forever?',
        couples: 'Which of us two would keep a secret forever?',
      },
      es: {
        q: '¿Quién de aquí guardaría un secreto para siempre?',
        couples: '¿Quién de la pareja guardaría un secreto para siempre?',
      },
    },
    {
      id: 'who-19',
      en: {
        q: 'Who among us would spoil the end of a film without meaning to?',
        couples: 'Which of us two would spoil the end of a film without meaning to?',
      },
      es: {
        q: '¿Quién de aquí destriparía el final de una peli sin querer?',
        couples: '¿Quién de la pareja destriparía el final de una peli sin querer?',
      },
    },
    {
      id: 'who-20',
      en: {
        q: 'Who among us would become a viral meme?',
        couples: 'Which of us two would become a viral meme?',
      },
      es: {
        q: '¿Quién de aquí se convertiría en un meme viral?',
        couples: '¿Quién de la pareja se convertiría en un meme viral?',
      },
    },
    {
      id: 'who-21',
      en: {
        q: 'Who among us would build flat-pack furniture without the instructions?',
        couples: 'Which of us two would build flat-pack furniture without the instructions?',
      },
      es: {
        q: '¿Quién de aquí montaría un mueble sin mirar las instrucciones?',
        couples: '¿Quién de la pareja montaría un mueble sin mirar las instrucciones?',
      },
    },
    {
      id: 'who-22',
      en: {
        q: "Who among us would remember everyone's name at a party?",
        couples: "Which of us two would remember everyone's name at a party?",
      },
      es: {
        q: '¿Quién de aquí recordaría el nombre de todo el mundo en una fiesta?',
        couples: '¿Quién de la pareja recordaría el nombre de todo el mundo en una fiesta?',
      },
    },
    {
      id: 'who-23',
      en: {
        q: 'Who among us would throw the best surprise party?',
        couples: 'Which of us two would throw the best surprise party?',
      },
      es: {
        q: '¿Quién de aquí organizaría la mejor fiesta sorpresa?',
        couples: '¿Quién de la pareja organizaría la mejor fiesta sorpresa?',
      },
    },
    {
      id: 'who-24',
      en: {
        q: 'Who among us would talk to their plants?',
        couples: 'Which of us two would talk to their plants?',
      },
      es: {
        q: '¿Quién de aquí hablaría con sus plantas?',
        couples: '¿Quién de la pareja hablaría con sus plantas?',
      },
    },
    {
      id: 'who-25',
      en: {
        q: 'Who among us would be late to their own birthday party?',
        couples: 'Which of us two would be late to their own birthday party?',
      },
      es: {
        q: '¿Quién de aquí llegaría tarde a su propia fiesta de cumpleaños?',
        couples: '¿Quién de la pareja llegaría tarde a su propia fiesta de cumpleaños?',
      },
    },
    {
      id: 'who-26',
      en: {
        q: 'Who among us would win a cooking contest?',
        couples: 'Which of us two would win a cooking contest?',
      },
      es: {
        q: '¿Quién de aquí ganaría un concurso de cocina?',
        couples: '¿Quién de la pareja ganaría un concurso de cocina?',
      },
    },
    {
      id: 'who-27',
      en: {
        q: 'Who among us would bring snacks for everyone?',
        couples: 'Which of us two would bring snacks for everyone?',
      },
      es: {
        q: '¿Quién de aquí traería picoteo para todo el mundo?',
        couples: '¿Quién de la pareja traería picoteo para todo el mundo?',
      },
    },
    {
      id: 'who-28',
      en: {
        q: 'Who among us would get the best deal at a flea market?',
        couples: 'Which of us two would get the best deal at a flea market?',
      },
      es: {
        q: '¿Quién de aquí regatearía mejor en un mercadillo?',
        couples: '¿Quién de la pareja regatearía mejor en un mercadillo?',
      },
    },
    {
      id: 'who-29',
      en: {
        q: 'Who among us would still be dancing when the lights come on?',
        couples: 'Which of us two would still be dancing when the lights come on?',
      },
      es: {
        q: '¿Quién de aquí seguiría bailando cuando encendieran las luces?',
        couples: '¿Quién de la pareja seguiría bailando cuando encendieran las luces?',
      },
    },
    {
      id: 'who-30',
      en: {
        q: 'Who among us would know exactly what to do in an emergency?',
        couples: 'Which of us two would know exactly what to do in an emergency?',
      },
      es: {
        q: '¿Quién de aquí sabría exactamente qué hacer en una emergencia?',
        couples: '¿Quién de la pareja sabría exactamente qué hacer en una emergencia?',
      },
    },
  ],
  wouldYouRather: [
    {
      id: 'wyr-1',
      en: { q: 'Would you rather never use your phone again or never travel again?' },
      es: { q: '¿Qué prefieres: no volver a usar el móvil o no volver a viajar?' },
    },
    {
      id: 'wyr-2',
      en: { q: 'Would you rather be able to fly or be able to turn invisible?' },
      es: { q: '¿Qué prefieres: poder volar o poder hacerte invisible?' },
    },
    {
      id: 'wyr-3',
      en: { q: 'Would you rather speak every language or play every instrument?' },
      es: { q: '¿Qué prefieres: hablar todos los idiomas o tocar todos los instrumentos?' },
    },
    {
      id: 'wyr-4',
      en: { q: 'Would you rather live without music or live without films?' },
      es: { q: '¿Qué prefieres: vivir sin música o vivir sin películas?' },
    },
    {
      id: 'wyr-5',
      en: {
        q: 'Would you rather always arrive ten minutes early or always arrive ten minutes late?',
      },
      es: {
        q: '¿Qué prefieres: llegar siempre diez minutos antes o llegar siempre diez minutos tarde?',
      },
    },
    {
      id: 'wyr-6',
      en: { q: 'Would you rather have a rewind button for your life or a pause button?' },
      es: { q: '¿Qué prefieres: tener un botón de rebobinar en tu vida o un botón de pausa?' },
    },
    {
      id: 'wyr-7',
      en: { q: 'Would you rather live in the mountains or live by the sea?' },
      es: { q: '¿Qué prefieres: vivir en la montaña o vivir junto al mar?' },
    },
    {
      id: 'wyr-8',
      en: { q: 'Would you rather talk to animals or read minds?' },
      es: { q: '¿Qué prefieres: hablar con los animales o leer mentes?' },
    },
    {
      id: 'wyr-9',
      en: {
        q: 'Would you rather only eat sweet food for a year or only eat savoury food for a year?',
      },
      es: {
        q: '¿Qué prefieres: comer solo dulce durante un año o comer solo salado durante un año?',
      },
    },
    {
      id: 'wyr-10',
      en: { q: 'Would you rather visit the past or visit the future?' },
      es: { q: '¿Qué prefieres: viajar al pasado o viajar al futuro?' },
    },
    {
      id: 'wyr-11',
      en: { q: 'Would you rather never need to sleep or never need to eat?' },
      es: { q: '¿Qué prefieres: no necesitar dormir nunca o no necesitar comer nunca?' },
    },
    {
      id: 'wyr-12',
      en: { q: 'Would you rather have summer all year or have winter all year?' },
      es: { q: '¿Qué prefieres: tener verano todo el año o tener invierno todo el año?' },
    },
    {
      id: 'wyr-13',
      en: { q: 'Would you rather be a music star or be a sports star?' },
      es: { q: '¿Qué prefieres: ser una estrella de la música o ser una estrella del deporte?' },
    },
    {
      id: 'wyr-14',
      en: { q: 'Would you rather live in a big city or live in a small village?' },
      es: { q: '¿Qué prefieres: vivir en una gran ciudad o vivir en un pueblo pequeño?' },
    },
    {
      id: 'wyr-15',
      en: { q: 'Would you rather have a personal chef or have a personal driver?' },
      es: { q: '¿Qué prefieres: tener cocinero personal o tener chófer personal?' },
    },
    {
      id: 'wyr-16',
      en: { q: 'Would you rather give up coffee forever or give up chocolate forever?' },
      es: {
        q: '¿Qué prefieres: renunciar al café para siempre o renunciar al chocolate para siempre?',
      },
    },
    {
      id: 'wyr-17',
      en: { q: 'Would you rather teleport anywhere or stop time whenever you like?' },
      es: {
        q: '¿Qué prefieres: teletransportarte a cualquier sitio o parar el tiempo cuando quieras?',
      },
    },
    {
      id: 'wyr-18',
      en: {
        q: 'Would you rather skip all small talk forever or never sit through an awkward silence again?',
      },
      es: {
        q: '¿Qué prefieres: no volver a tener una charla de compromiso o no volver a sufrir un silencio incómodo?',
      },
    },
    {
      id: 'wyr-19',
      en: { q: 'Would you rather explore outer space or explore the deep ocean?' },
      es: { q: '¿Qué prefieres: explorar el espacio o explorar el fondo del océano?' },
    },
    {
      id: 'wyr-20',
      en: { q: 'Would you rather live without the internet or live without hot water?' },
      es: { q: '¿Qué prefieres: vivir sin internet o vivir sin agua caliente?' },
    },
    {
      id: 'wyr-21',
      en: { q: 'Would you rather have a pet dragon or be a dragon?' },
      es: { q: '¿Qué prefieres: tener un dragón de mascota o ser un dragón?' },
    },
    {
      id: 'wyr-22',
      en: { q: 'Would you rather reread one book forever or rewatch one film forever?' },
      es: {
        q: '¿Qué prefieres: releer un solo libro toda la vida o volver a ver una sola peli toda la vida?',
      },
    },
    {
      id: 'wyr-23',
      en: { q: 'Would you rather be the funniest person in the room or the smartest?' },
      es: { q: '¿Qué prefieres: ser la persona más graciosa de la sala o la más lista?' },
    },
    {
      id: 'wyr-24',
      en: {
        q: 'Would you rather have a theme song that plays when you walk in or a narrator describing everything you do?',
      },
      es: {
        q: '¿Qué prefieres: tener una sintonía que suena cuando entras o un narrador que cuenta todo lo que haces?',
      },
    },
    {
      id: 'wyr-25',
      en: { q: 'Would you rather never sit in traffic again or never queue again?' },
      es: { q: '¿Qué prefieres: no volver a pillar un atasco o no volver a hacer cola?' },
    },
    {
      id: 'wyr-26',
      en: { q: 'Would you rather live in a treehouse or live on a houseboat?' },
      es: { q: '¿Qué prefieres: vivir en una casa en un árbol o vivir en un barco?' },
    },
    {
      id: 'wyr-27',
      en: { q: 'Would you rather only be able to whisper or only be able to shout?' },
      es: { q: '¿Qué prefieres: hablar siempre susurrando o hablar siempre gritando?' },
    },
    {
      id: 'wyr-28',
      en: {
        q: 'Would you rather always have the perfect comeback or never feel embarrassed again?',
      },
      es: {
        q: '¿Qué prefieres: tener siempre la respuesta perfecta o no volver a pasar vergüenza?',
      },
    },
    {
      id: 'wyr-29',
      en: { q: 'Would you rather know every recipe by heart or every song lyric?' },
      es: {
        q: '¿Qué prefieres: saberte todas las recetas de memoria o la letra de todas las canciones?',
      },
    },
    {
      id: 'wyr-30',
      en: { q: 'Would you rather eat breakfast for every meal or never eat breakfast again?' },
      es: { q: '¿Qué prefieres: desayunar en todas las comidas o no volver a desayunar nunca?' },
    },
  ],
  roundOf: [
    { id: 'round-1', en: { q: 'Name countries in Africa' }, es: { q: 'Decid países de África' } },
    {
      id: 'round-2',
      en: { q: 'Name animals that live in the sea' },
      es: { q: 'Decid animales que viven en el mar' },
    },
    { id: 'round-3', en: { q: 'Name fruits' }, es: { q: 'Decid frutas' } },
    {
      id: 'round-4',
      en: { q: 'Name sports played with a ball' },
      es: { q: 'Decid deportes que se juegan con pelota' },
    },
    { id: 'round-5', en: { q: 'Name European capitals' }, es: { q: 'Decid capitales europeas' } },
    {
      id: 'round-6',
      en: { q: 'Name musical instruments' },
      es: { q: 'Decid instrumentos musicales' },
    },
    {
      id: 'round-7',
      en: { q: 'Name Disney or Pixar films' },
      es: { q: 'Decid películas de Disney o Pixar' },
    },
    {
      id: 'round-8',
      en: { q: 'Name things you find in a kitchen' },
      es: { q: 'Decid cosas que hay en una cocina' },
    },
    { id: 'round-9', en: { q: 'Name board games' }, es: { q: 'Decid juegos de mesa' } },
    { id: 'round-10', en: { q: 'Name superheroes' }, es: { q: 'Decid superhéroes' } },
    { id: 'round-11', en: { q: 'Name car brands' }, es: { q: 'Decid marcas de coches' } },
    { id: 'round-12', en: { q: 'Name vegetables' }, es: { q: 'Decid verduras' } },
    { id: 'round-13', en: { q: 'Name jobs' }, es: { q: 'Decid profesiones' } },
    { id: 'round-14', en: { q: 'Name dog breeds' }, es: { q: 'Decid razas de perro' } },
    { id: 'round-15', en: { q: 'Name cities in Spain' }, es: { q: 'Decid ciudades de España' } },
    {
      id: 'round-16',
      en: { q: 'Name Harry Potter characters' },
      es: { q: 'Decid personajes de Harry Potter' },
    },
    { id: 'round-17', en: { q: 'Name ice cream flavours' }, es: { q: 'Decid sabores de helado' } },
    {
      id: 'round-18',
      en: { q: 'Name things you take to the beach' },
      es: { q: 'Decid cosas que os lleváis a la playa' },
    },
    { id: 'round-19', en: { q: 'Name TV series' }, es: { q: 'Decid series de televisión' } },
    { id: 'round-20', en: { q: 'Name birds' }, es: { q: 'Decid pájaros' } },
    { id: 'round-21', en: { q: 'Name Olympic sports' }, es: { q: 'Decid deportes olímpicos' } },
    { id: 'round-22', en: { q: 'Name video games' }, es: { q: 'Decid videojuegos' } },
    {
      id: 'round-23',
      en: { q: 'Name things that are red' },
      es: { q: 'Decid cosas que son rojas' },
    },
    { id: 'round-24', en: { q: 'Name languages' }, es: { q: 'Decid idiomas' } },
    {
      id: 'round-25',
      en: { q: 'Name cartoon characters' },
      es: { q: 'Decid personajes de dibujos animados' },
    },
    { id: 'round-26', en: { q: 'Name pizza toppings' }, es: { q: 'Decid ingredientes de pizza' } },
    {
      id: 'round-27',
      en: { q: 'Name apps you have on your phone' },
      es: { q: 'Decid apps que tenéis en el móvil' },
    },
    {
      id: 'round-28',
      en: { q: 'Name things you find in an office' },
      es: { q: 'Decid cosas que hay en una oficina' },
    },
    { id: 'round-29', en: { q: 'Name jungle animals' }, es: { q: 'Decid animales de la selva' } },
    {
      id: 'round-30',
      en: { q: 'Name famous bands or singers' },
      es: { q: 'Decid grupos o cantantes famosos' },
    },
  ],
}
