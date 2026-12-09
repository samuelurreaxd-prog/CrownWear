import { useState } from "react";

const obtenerErrorCampo = (campo) => {
  const { validity } = campo;
  if (validity.valueMissing) return "Este campo es obligatorio.";
  if (validity.typeMismatch) {
    return campo.type === "email"
      ? "Ingresa un correo electrónico válido."
      : "Ingresa un enlace válido.";
  }
  if (validity.tooShort) return `Debe tener al menos ${campo.minLength} caracteres.`;
  if (validity.tooLong) return `No debe superar ${campo.maxLength} caracteres.`;
  if (validity.rangeUnderflow) return `El valor mínimo permitido es ${campo.min}.`;
  if (validity.rangeOverflow) return `El valor máximo permitido es ${campo.max}.`;
  if (validity.stepMismatch) return "Ingresa un número entero válido.";
  return "Revisa el valor ingresado.";
};

const obtenerErroresFormulario = (formulario) =>
  Array.from(formulario.elements).reduce((errores, campo) => {
    if (campo.name && campo.willValidate && !campo.validity.valid) {
      errores[campo.name] = obtenerErrorCampo(campo);
    }
    return errores;
  }, {});

const useFormValidation = () => {
  const [erroresCampos, setErroresCampos] = useState({});

  const validarFormulario = (formulario, obtenerErroresAdicionales) => {
    const errores = obtenerErroresFormulario(formulario);
    if (obtenerErroresAdicionales) {
      Object.assign(errores, obtenerErroresAdicionales(errores));
    }
    setErroresCampos(errores);
    return Object.keys(errores).length === 0;
  };

  const actualizarErrorCampo = (campo, dependencias = []) => {
    setErroresCampos((actuales) => {
      const actualizados = { ...actuales };
      if (actualizados[campo.name]) {
        if (campo.validity.valid) {
          delete actualizados[campo.name];
        } else {
          actualizados[campo.name] = obtenerErrorCampo(campo);
        }
      }
      dependencias.forEach((dependencia) => delete actualizados[dependencia]);
      return actualizados;
    });
  };

  const limpiarErrores = () => setErroresCampos({});

  return {
    erroresCampos,
    validarFormulario,
    actualizarErrorCampo,
    limpiarErrores,
  };
};

export default useFormValidation;
