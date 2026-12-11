import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import {
  contarUnidadesEnCarrito,
  MAX_PRODUCTOS_POR_PEDIDO,
} from "../utils/limitesCompra";

export default function useCartProducts(carrito) {
  const productosIds = carrito
    .map((item) => item.producto_id)
    .join(",");
  const [resultado, setResultado] = useState({
    productosIds: "",
    productos: [],
    error: "",
  });

  useEffect(() => {
    if (!productosIds) return undefined;

    const controller = new AbortController();
    apiRequest("/productos?solo_activos=true", { signal: controller.signal })
      .then((productos) => {
        setResultado({ productosIds, productos, error: "" });
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setResultado({
            productosIds,
            productos: [],
            error: requestError.message,
          });
        }
      });

    return () => controller.abort();
  }, [productosIds]);

  const datosActuales = resultado.productosIds === productosIds;
  const productosDisponibles = datosActuales ? resultado.productos : [];
  const items = carrito.map((item) => ({
    ...item,
    producto: productosDisponibles.find(
      (producto) => producto.id === item.producto_id,
    ) ?? null,
  }));
  const subtotal = items.reduce(
    (total, item) =>
      total + (item.producto ? item.producto.precio * item.cantidad : 0),
    0,
  );
  const hayProductosNoDisponibles = items.some(
    (item) => !item.producto || item.cantidad > item.producto.stock,
  );
  const hayPedidoSobreLimite =
    contarUnidadesEnCarrito(carrito) > MAX_PRODUCTOS_POR_PEDIDO;

  return {
    items,
    subtotal,
    cargando: Boolean(productosIds) && !datosActuales,
    error: datosActuales ? resultado.error : "",
    hayProductosNoDisponibles,
    hayPedidoSobreLimite,
  };
}
