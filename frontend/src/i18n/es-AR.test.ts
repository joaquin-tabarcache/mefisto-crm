import { describe, it, expect } from 'vitest';
import {
  pluralize,
  interpolateTemplate,
  formatAccountTier,
  formatDecisionRole,
  formatJobTitle,
  ES_AR,
} from './es-AR';

describe('Diccionario Pyme es-AR y Pluralización', () => {
  it('pluraliza correctamente sustantivos regulares y con tilde', () => {
    expect(pluralize(1, 'negocio')).toBe('1 negocio');
    expect(pluralize(2, 'negocio')).toBe('2 negocios');
    expect(pluralize(0, 'negocio')).toBe('0 negocios');
    expect(pluralize(1, 'día')).toBe('1 día');
    expect(pluralize(12, 'día')).toBe('12 días');
    expect(pluralize(1, 'frenado', 'frenados')).toBe('1 frenado');
    expect(pluralize(4, 'frenado', 'frenados')).toBe('4 frenados');
  });

  it('traduce segmentos, roles de decisión y cargos heredados a vocabulario pyme', () => {
    expect(formatAccountTier('Enterprise')).toBe('Grande');
    expect(formatAccountTier('Mid-Market')).toBe('Mediana');
    expect(formatAccountTier('Growth')).toBe('Pyme');
    expect(formatDecisionRole('decision_maker')).toBe('Quien decide');
    expect(formatJobTitle('Head of Sales')).toBe('Jefe de ventas');
    expect(ES_AR.pipeline.title).toBe('Embudo de ventas');
    expect(ES_AR.pipeline.weightedForecast).toBe('Venta estimada');
  });
});

describe('Reemplazador de variables de plantillas (interpolateTemplate)', () => {
  it('reemplaza todas las variables completas sin dejar {{...}} crudos', () => {
    const template =
      'Hola {{contacto_nombre}}, soy {{remitente}} de {{remitente_empresa}}. Vimos el proceso de {{proceso_actual}}.';
    const res = interpolateTemplate(
      template,
      {
        contacto_nombre: 'Camila',
        remitente: 'Sofía',
        remitente_empresa: 'Valo FinTech Corp',
        proceso_actual: 'facturación',
      },
      'Valo FinTech Corp'
    );

    expect(res.renderedText).toBe(
      'Hola Camila, soy Sofía de Valo FinTech Corp. Vimos el proceso de facturación.'
    );
    expect(res.missingVariables).toEqual([]);
    expect(res.allVariables).toEqual([
      'contacto_nombre',
      'remitente',
      'remitente_empresa',
      'proceso_actual',
    ]);
  });

  it('detecta variables faltantes y genera segmentos de tipo missing para resaltado amarillo', () => {
    const template = 'Hola {{contacto_nombre}}, revisemos {{proceso_actual}} en {{empresa}}.';
    const res = interpolateTemplate(template, {
      contacto_nombre: 'Diego',
      proceso_actual: '',
    });

    expect(res.missingVariables).toEqual(['proceso_actual', 'empresa']);
    const missingSegments = res.segments.filter((s) => s.type === 'missing');
    expect(missingSegments).toHaveLength(2);
    expect(missingSegments[0].variableName).toBe('proceso_actual');
    expect(missingSegments[1].variableName).toBe('empresa');
  });

  it('reemplaza menciones fijas a Apex Logistics por el nombre de la empresa activa', () => {
    const legacyTemplate = 'Hola {{contacto_nombre}}, soy {{remitente}} de Apex Logistics.';
    const res = interpolateTemplate(
      legacyTemplate,
      {
        contacto_nombre: 'Tomás',
        remitente: 'Gonzalo',
      },
      'Cortex Cloud Solutions'
    );

    expect(res.renderedText).toBe('Hola Tomás, soy Gonzalo de Cortex Cloud Solutions.');
    expect(res.renderedText).not.toContain('Apex Logistics');
  });
});
