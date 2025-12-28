/**
 * EduMate AI - Notification Utilities
 * Modern SweetAlert2 integration for professional notifications
 */

import Swal from 'sweetalert2';

// Custom theme colors matching our design system
const theme = {
    primary: '#4F46E5',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    neutral: '#64748B',
};

// Toast configuration (top-right, auto-dismiss)
const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.onmouseenter = Swal.stopTimer;
        toast.onmouseleave = Swal.resumeTimer;
    },
    customClass: {
        popup: 'swal-toast-popup',
    },
});

// ===============================
// TOAST NOTIFICATIONS (Non-blocking)
// ===============================

export const toast = {
    success: (message: string) => {
        return Toast.fire({
            icon: 'success',
            title: message,
            iconColor: theme.success,
        });
    },

    error: (message: string) => {
        return Toast.fire({
            icon: 'error',
            title: message,
            iconColor: theme.danger,
        });
    },

    warning: (message: string) => {
        return Toast.fire({
            icon: 'warning',
            title: message,
            iconColor: theme.warning,
        });
    },

    info: (message: string) => {
        return Toast.fire({
            icon: 'info',
            title: message,
            iconColor: theme.primary,
        });
    },

    loading: (message: string = 'Loading...') => {
        return Toast.fire({
            title: message,
            didOpen: () => {
                Swal.showLoading();
            },
            timer: undefined,
        });
    },
};

// ===============================
// ALERT DIALOGS (Blocking)
// ===============================

export const alert = {
    success: (title: string, message?: string) => {
        return Swal.fire({
            icon: 'success',
            title: title,
            text: message,
            confirmButtonColor: theme.success,
            customClass: {
                popup: 'swal-modern-popup',
                confirmButton: 'swal-modern-button',
            },
        });
    },

    error: (title: string, message?: string) => {
        return Swal.fire({
            icon: 'error',
            title: title,
            text: message,
            confirmButtonColor: theme.danger,
            customClass: {
                popup: 'swal-modern-popup',
                confirmButton: 'swal-modern-button',
            },
        });
    },

    warning: (title: string, message?: string) => {
        return Swal.fire({
            icon: 'warning',
            title: title,
            text: message,
            confirmButtonColor: theme.warning,
            customClass: {
                popup: 'swal-modern-popup',
                confirmButton: 'swal-modern-button',
            },
        });
    },

    info: (title: string, message?: string) => {
        return Swal.fire({
            icon: 'info',
            title: title,
            text: message,
            confirmButtonColor: theme.primary,
            customClass: {
                popup: 'swal-modern-popup',
                confirmButton: 'swal-modern-button',
            },
        });
    },
};

// ===============================
// CONFIRMATION DIALOGS
// ===============================

export const confirm = {
    delete: async (itemName: string = 'this item'): Promise<boolean> => {
        const result = await Swal.fire({
            title: 'Delete Confirmation',
            text: `Are you sure you want to delete ${itemName}? This action cannot be undone.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: theme.danger,
            cancelButtonColor: theme.neutral,
            confirmButtonText: 'Yes, delete it',
            cancelButtonText: 'Cancel',
            customClass: {
                popup: 'swal-modern-popup',
                confirmButton: 'swal-modern-button',
                cancelButton: 'swal-modern-button-secondary',
            },
        });
        return result.isConfirmed;
    },

    action: async (title: string, message: string, confirmText: string = 'Confirm'): Promise<boolean> => {
        const result = await Swal.fire({
            title: title,
            text: message,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: theme.primary,
            cancelButtonColor: theme.neutral,
            confirmButtonText: confirmText,
            cancelButtonText: 'Cancel',
            customClass: {
                popup: 'swal-modern-popup',
                confirmButton: 'swal-modern-button',
                cancelButton: 'swal-modern-button-secondary',
            },
        });
        return result.isConfirmed;
    },
};

// ===============================
// LOADING OVERLAY
// ===============================

export const loading = {
    show: (message: string = 'Please wait...') => {
        return Swal.fire({
            title: message,
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            },
            customClass: {
                popup: 'swal-loading-popup',
            },
        });
    },

    hide: () => {
        Swal.close();
    },
};

// Export Swal for advanced use cases
export { Swal };

export default {
    toast,
    alert,
    confirm,
    loading,
};
