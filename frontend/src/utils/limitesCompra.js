export const MAX_PRODUCTOS_POR_PEDIDO = 99;

export const contarUnidadesEnCarrito = (carrito) =>
  carrito.reduce((total, item) => total + item.cantidad, 0);
