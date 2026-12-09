const FormFieldError = ({ id, mensaje }) =>
  mensaje ? (
    <span id={id} role="alert" className="mt-1 block text-xs text-red-400">
      {mensaje}
    </span>
  ) : null;

export default FormFieldError;
