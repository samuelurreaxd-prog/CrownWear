export const obtenerReglasContrasena = ({
  password,
  confirmacion,
  nombre,
  apellido,
}) => {
  const caracteres = Array.from(password);
  const passwordNormalizada = password.normalize("NFKC").toLowerCase();
  const nombreNormalizado = nombre.trim().normalize("NFKC").toLowerCase();
  const apellidoNormalizado = apellido.trim().normalize("NFKC").toLowerCase();
  const bytesUtf8 = new TextEncoder().encode(password).length;

  return [
    { texto: "Al menos 10 caracteres", cumple: caracteres.length >= 10 },
    { texto: "Máximo 20 caracteres", cumple: caracteres.length <= 20 },
    {
      texto: "Al menos una letra mayúscula",
      cumple: /\p{Lu}|\p{Lt}/u.test(password),
    },
    { texto: "Al menos una letra minúscula", cumple: /\p{Ll}/u.test(password) },
    { texto: "Al menos un número", cumple: /\p{Nd}/u.test(password) },
    {
      texto: "Al menos un carácter especial",
      cumple: /[\p{P}\p{S}]/u.test(password),
    },
    {
      texto: "Máximo técnico de 72 bytes",
      cumple: bytesUtf8 <= 72,
    },
    {
      texto: "No incluir nombre ni apellido",
      cumple:
        Boolean(nombreNormalizado && apellidoNormalizado) &&
        !passwordNormalizada.includes(nombreNormalizado) &&
        !passwordNormalizada.includes(apellidoNormalizado),
    },
    {
      texto: "Las contraseñas coinciden",
      cumple: Boolean(password) && password === confirmacion,
    },
  ];
};

export const contrasenaValida = (datos) =>
  obtenerReglasContrasena(datos).every((regla) => regla.cumple);
