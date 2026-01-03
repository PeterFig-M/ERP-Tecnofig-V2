import Swal from "sweetalert2";

const alertaSuccess = (mensaje) => {
    Swal.fire({
        title: mensaje,
        icon: 'success'
    });
};

const alertaError = (mensaje) => {
    Swal.fire({
        title: mensaje,
        icon: 'error'
    });
};

// eslint-disable-next-line no-unused-vars
const alertaWarning = (mensaje, id = '') => {
    Swal.fire({
        title: mensaje,
        icon: 'warning'
    });
};

// Confirmación para acciones destructivas
const alertaConfirm = async (titulo, texto = "") => {
    const res = await Swal.fire({
        title: titulo,
        text: texto || undefined,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, continuar',
        cancelButtonText: 'Cancelar',
        reverseButtons: true,
        focusCancel: true,
    });
    return Boolean(res.isConfirmed);
};

export {
    alertaSuccess,
    alertaError,
    alertaWarning,
    alertaConfirm,
};