import { useState } from "react";
import { useAuth } from "./auth";
import CartContext from "./CartContextValue";

const CartState = ({ children }) => {
  const [carrito, setCarrito] = useState([]);

  return (
    <CartContext.Provider value={{ carrito, setCarrito }}>
      {children}
    </CartContext.Provider>
  );
};

const CartProvider = ({ children }) => {
  const { usuario } = useAuth();
  const identidad = usuario ? `${usuario.rol}:${usuario.id}` : "anonimo";

  return <CartState key={identidad}>{children}</CartState>;
};

export default CartProvider;
