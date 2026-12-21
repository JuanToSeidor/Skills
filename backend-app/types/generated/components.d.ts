import type { Schema, Struct } from '@strapi/strapi';

export interface JuegosCrestoneRequirement extends Struct.ComponentSchema {
  collectionName: 'components_juegos_crestone_requirements';
  info: {
    displayName: 'Crestone Requirement';
    icon: 'bulletList';
  };
  attributes: {
    expected: Schema.Attribute.String & Schema.Attribute.Required;
    iconName: Schema.Attribute.String;
    key: Schema.Attribute.String & Schema.Attribute.Required;
    label: Schema.Attribute.String & Schema.Attribute.Required;
    useBrand: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
  };
}

export interface JuegosCrestoneSimulation extends Struct.ComponentSchema {
  collectionName: 'components_juegos_crestone_simulations';
  info: {
    displayName: 'Crestone Simulation';
    icon: 'play';
  };
  attributes: {
    Audio: Schema.Attribute.Media<'audios' | 'files'>;
    contexto: Schema.Attribute.RichText;
    descripcion: Schema.Attribute.Text;
    explicacion: Schema.Attribute.RichText;
    requirementsJson: Schema.Attribute.JSON;
    subtitulo: Schema.Attribute.String;
    titulo: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosFillBlanks extends Struct.ComponentSchema {
  collectionName: 'components_juegos_fill_blanks';
  info: {
    displayName: 'Productos en Frases';
    icon: 'bulletList';
  };
  attributes: {
    preguntas: Schema.Attribute.Component<'juegos.pregunta-frase', true>;
    subtitulo: Schema.Attribute.String;
    titulo: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosMatching extends Struct.ComponentSchema {
  collectionName: 'components_juegos_matchings';
  info: {
    displayName: 'Matching';
    icon: 'bulletList';
  };
  attributes: {
    contexto: Schema.Attribute.RichText;
    explicacion: Schema.Attribute.RichText;
    parejas: Schema.Attribute.Component<'juegos.pareja', true>;
    subtitulo: Schema.Attribute.String;
    titulo: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosMultipleChoice extends Struct.ComponentSchema {
  collectionName: 'components_juegos_multiple_choices';
  info: {
    displayName: 'Multiple Choice';
    icon: 'bulletList';
  };
  attributes: {
    preguntas: Schema.Attribute.Component<'juegos.pregunta-opcion', true>;
    subtitulo: Schema.Attribute.String;
    titulo: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosOpcion extends Struct.ComponentSchema {
  collectionName: 'components_juegos_opciones';
  info: {
    displayName: 'Opcion';
    icon: 'bulletList';
  };
  attributes: {
    esCorrecta: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    icono: Schema.Attribute.String;
    texto: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosOpcionFrase extends Struct.ComponentSchema {
  collectionName: 'components_juegos_opciones_frases';
  info: {
    displayName: 'Opcion Frase';
    icon: 'bulletList';
  };
  attributes: {
    encaje: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<0>;
    texto: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosPareja extends Struct.ComponentSchema {
  collectionName: 'components_juegos_parejas';
  info: {
    displayName: 'Pareja';
    icon: 'bulletList';
  };
  attributes: {
    concepto: Schema.Attribute.String & Schema.Attribute.Required;
    definicion: Schema.Attribute.String & Schema.Attribute.Required;
    icono: Schema.Attribute.String;
  };
}

export interface JuegosPreguntaFrase extends Struct.ComponentSchema {
  collectionName: 'components_juegos_pregunta_frases';
  info: {
    displayName: 'Pregunta Frase';
    icon: 'question';
  };
  attributes: {
    contexto: Schema.Attribute.RichText;
    explicacion: Schema.Attribute.RichText;
    frase: Schema.Attribute.String & Schema.Attribute.Required;
    opciones: Schema.Attribute.Component<'juegos.opcion-frase', true>;
  };
}

export interface JuegosPreguntaOpcion extends Struct.ComponentSchema {
  collectionName: 'components_juegos_pregunta_opciones';
  info: {
    displayName: 'Pregunta Opcion';
    icon: 'question';
  };
  attributes: {
    contexto: Schema.Attribute.RichText;
    explicacion: Schema.Attribute.RichText;
    opciones: Schema.Attribute.Component<'juegos.opcion', true>;
    pregunta: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface JuegosTimeAttack extends Struct.ComponentSchema {
  collectionName: 'components_juegos_time_attacks';
  info: {
    displayName: 'Time Attack';
    icon: 'clock';
  };
  attributes: {
    preguntas: Schema.Attribute.Component<'juegos.pregunta-opcion', true>;
    subtitulo: Schema.Attribute.String;
    tiempoSegundos: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<60>;
    titulo: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'juegos.crestone-requirement': JuegosCrestoneRequirement;
      'juegos.crestone-simulation': JuegosCrestoneSimulation;
      'juegos.fill-blanks': JuegosFillBlanks;
      'juegos.matching': JuegosMatching;
      'juegos.multiple-choice': JuegosMultipleChoice;
      'juegos.opcion': JuegosOpcion;
      'juegos.opcion-frase': JuegosOpcionFrase;
      'juegos.pareja': JuegosPareja;
      'juegos.pregunta-frase': JuegosPreguntaFrase;
      'juegos.pregunta-opcion': JuegosPreguntaOpcion;
      'juegos.time-attack': JuegosTimeAttack;
    }
  }
}
