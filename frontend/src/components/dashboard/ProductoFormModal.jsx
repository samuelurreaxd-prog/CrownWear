import Modal from "./Modal";
import DashboardAlert from "./DashboardAlert";
import FormFieldError from "../FormFieldError";
import {
  imagenesLocalesProducto,
  resolverImagenProducto,
} from "../../data/imagenesProducto";

const ProductoFormModal = ({
  open,
  onClose,
  productoEditado,
  formulario,
  onChange,
  onSubmit,
  guardando,
  error,
  erroresCampos,
  errorImagen,
  onErrorImagen,
}) => {
  const imagenLocalSeleccionada = imagenesLocalesProducto.find(
    (item) => item.value === formulario.imagen,
  );
  const imagenUrl = imagenLocalSeleccionada ? "" : formulario.imagen;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={productoEditado ? "Editar producto" : "Crear producto"}
    >
      <form noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && <DashboardAlert mensaje={error} className="sm:col-span-2" />}
        <label className="text-sm text-slate-300">
          Nombre
          <input
            id="nombre"
            name="nombre"
            value={formulario.nombre}
            onChange={onChange}
            minLength={2}
            maxLength={100}
            required
            aria-invalid={Boolean(erroresCampos.nombre)}
            aria-describedby={erroresCampos.nombre ? "nombre-error" : undefined}
            className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
              erroresCampos.nombre ? "border-red-500" : "border-borde"
            }`}
          />
          <FormFieldError id="nombre-error" mensaje={erroresCampos.nombre} />
        </label>
        <label className="text-sm text-slate-300">
          Categoría
          <select
            name="categoria"
            value={formulario.categoria}
            onChange={onChange}
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          >
            <option value="Buzos">Buzos</option>
            <option value="Chaquetas">Chaquetas</option>
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Marca
          <input
            id="marca"
            name="marca"
            value={formulario.marca}
            onChange={onChange}
            minLength={1}
            maxLength={100}
            required
            aria-invalid={Boolean(erroresCampos.marca)}
            aria-describedby={erroresCampos.marca ? "marca-error" : undefined}
            className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
              erroresCampos.marca ? "border-red-500" : "border-borde"
            }`}
          />
          <FormFieldError id="marca-error" mensaje={erroresCampos.marca} />
        </label>
        <label className="text-sm text-slate-300">
          Precio (COP)
          <input
            id="precio"
            name="precio"
            type="number"
            min="1"
            step="1"
            value={formulario.precio}
            onChange={onChange}
            required
            aria-invalid={Boolean(erroresCampos.precio)}
            aria-describedby={erroresCampos.precio ? "precio-error" : undefined}
            className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
              erroresCampos.precio ? "border-red-500" : "border-borde"
            }`}
          />
          <FormFieldError id="precio-error" mensaje={erroresCampos.precio} />
        </label>
        <label className="text-sm text-slate-300">
          Stock disponible
          <input
            id="stock"
            name="stock"
            type="number"
            min="0"
            step="1"
            value={formulario.stock}
            onChange={onChange}
            required
            aria-invalid={Boolean(erroresCampos.stock)}
            aria-describedby={erroresCampos.stock ? "stock-error" : undefined}
            className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
              erroresCampos.stock ? "border-red-500" : "border-borde"
            }`}
          />
          <FormFieldError id="stock-error" mensaje={erroresCampos.stock} />
        </label>
        <label className="text-sm text-slate-300">
          Imagen local
          <select
            id="imagenLocal"
            name="imagen"
            value={imagenLocalSeleccionada?.value ?? ""}
            onChange={onChange}
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          >
            <option value="">Sin imagen local</option>
            {imagenesLocalesProducto.map((imagen) => (
              <option key={imagen.value} value={imagen.value}>
                {imagen.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-slate-500">
            Elige una foto incluida en el proyecto.
          </span>
        </label>
        <label className="text-sm text-slate-300">
          URL de imagen externa (opcional)
          <input
            id="imagen"
            name="imagen"
            type="url"
            value={imagenUrl}
            onChange={onChange}
            aria-invalid={Boolean(erroresCampos.imagen)}
            aria-describedby={[
              erroresCampos.imagen ? "imagen-error" : "",
              "imagen-requisito",
            ]
              .filter(Boolean)
              .join(" ")}
            className={`mt-1 w-full rounded-lg border bg-fondo px-3 py-2 text-white ${
              erroresCampos.imagen ? "border-red-500" : "border-borde"
            }`}
          />
          <FormFieldError id="imagen-error" mensaje={erroresCampos.imagen} />
          <span id="imagen-requisito" className="mt-1 block text-xs text-slate-500">
            Si no eliges una imagen local, puedes pegar un enlace directo a una imagen.
          </span>
        </label>
        {formulario.imagen && (
          <div className="sm:col-span-2">
            {errorImagen ? (
              <DashboardAlert
                tipo="warning"
                mensaje="No se pudo cargar la vista previa de la imagen."
              />
            ) : (
              <img
                src={resolverImagenProducto(formulario.imagen)}
                alt="Vista previa del producto"
                referrerPolicy="no-referrer"
                onError={onErrorImagen}
                className="h-48 w-48 rounded-lg border border-borde object-cover"
              />
            )}
          </div>
        )}
        <label className="text-sm text-slate-300 sm:col-span-2">
          Descripción
          <textarea
            name="descripcion"
            value={formulario.descripcion}
            onChange={onChange}
            rows="3"
            className="mt-1 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-white"
          />
        </label>
        <div className="flex gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-acento px-4 py-2 font-bold text-fondo disabled:opacity-60"
          >
            {guardando
              ? "Guardando..."
              : productoEditado
                ? "Guardar cambios"
                : "Crear producto"}
          </button>
          {productoEditado && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-borde px-4 py-2 text-slate-200"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default ProductoFormModal;
