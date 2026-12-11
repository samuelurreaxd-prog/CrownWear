export const normalizarTextoBusqueda = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const coincideTextoBusqueda = (consulta, valores) => {
  const termino = normalizarTextoBusqueda(consulta);
  return (
    !termino ||
    valores.some((valor) =>
      normalizarTextoBusqueda(valor).includes(termino),
    )
  );
};
