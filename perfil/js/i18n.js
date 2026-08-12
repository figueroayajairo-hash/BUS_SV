// =============================================
// SISTEMA DE IDIOMAS - i18n.js
// =============================================

const translations = {
  es: {
    // index.html (Ajustes)
    ajustes_titulo: "Ajustes",
    ajustes_editar: "Editar perfil",
    ajustes_calificar: "Calificar la aplicación",
    ajustes_idiomas: "Idiomas",
    ajustes_historial: "Ver historial de viajes",
    ajustes_permisos: "Permisos",
    ajustes_cerrar: "Cerrar sesión",

    // idiomas/index.html
    idiomas_titulo: "Idiomas",
    idiomas_desc: "Selecciona el idioma de la aplicación.",
    idiomas_espanol: "Español",
    idiomas_ingles: "Inglés",
    idiomas_portugues: "Portugués",

    // perfil.html
    perfil_titulo: "Editar perfil",
    perfil_subtitulo: "Actualiza tu cuenta con la información más reciente",
    perfil_estado_label: "Estado",
    perfil_estado_valor: "Perfil activo",
    perfil_estado_desc: "Tu cuenta está configurada y lista para usarse. Mantén tus datos actualizados.",
    perfil_info_titulo: "Información del usuario",
    perfil_info_desc: "Revisa y edita los datos principales de tu perfil.",
    perfil_badge: "Seguro",
    perfil_usuario: "Usuario",
    perfil_usuario_ph: "Ingresa tu nombre",
    perfil_correo: "Correo electrónico",
    perfil_correo_ph: "Ingresa tu correo",
    perfil_password: "Contraseña",
    perfil_password_ph: "Ingresa tu contraseña",
    perfil_guardar: "Guardar cambios",
    perfil_cambiar_foto: "Cambiar foto",

    // alerts
    alert_historial: "Mostrando historial de viajes",
    alert_calificar: "Gracias por calificar la app ⭐",
    alert_cerrar_confirm: "¿Seguro que quieres cerrar sesión?",
    alert_cerrar_ok: "Sesión cerrada",
    alert_idioma_cambiado: "Idioma cambiado a Español",

    // permisos.html
    permisos_titulo: "Permisos",
    permisos_critico: "Crítico",
    permisos_recomendado: "Recomendado",
    permisos_opcional: "Opcional",
    permisos_inactivo: "Inactivo",
    permisos_ubicacion: "Ubicación",
    permisos_ubicacion_desc: "Necesaria para mostrar viajes cercanos y precisión",
    permisos_notificaciones: "Notificaciones",
    permisos_notificaciones_desc: "Para recibir alertas y actualizaciones importantes",
    permisos_microfono: "Micrófono",
    permisos_microfono_desc: "Para llamadas de voz y comunicación en tiempo real",
    permisos_camara: "Cámara",
    permisos_camara_desc: "Para videollamadas y verificación de identidad",
    permisos_calendario: "Calendario",
    permisos_calendario_desc: "Para sincronizar eventos y recordatorios",
    permisos_internet: "Conexión a internet",
    permisos_internet_desc: "Requerida para todas las funciones de la aplicación",
    permisos_restaurar: "↻ Restaurar predeterminados",
    permisos_restaurar_btn: "Restaurar",
    permisos_cancelar: "Cancelar",
    permisos_recomendaciones: "💡 Recomendaciones de Seguridad",
    permisos_ubicacion_rec: "Ubicación e Internet:",
    permisos_ubicacion_rec_desc: "Son críticos para el funcionamiento de la aplicación.",
    permisos_notificaciones_rec: "Notificaciones:",
    permisos_notificaciones_rec_desc: "Recomendamos activarla para no perder actualizaciones importantes.",
    permisos_privacidad: "Privacidad:",
    permisos_privacidad_desc: "Solo activa permisos que necesites. Revisa regularmente esta configuración.",
    permisos_modal_titulo: "Restaurar predeterminados",
    permisos_modal_desc: "¿Desactivas todos los permisos a sus valores por defecto?",
  },

  en: {
    ajustes_titulo: "Settings",
    ajustes_editar: "Edit profile",
    ajustes_calificar: "Rate the app",
    ajustes_idiomas: "Languages",
    ajustes_historial: "View trip history",
    ajustes_permisos: "Permissions",
    ajustes_cerrar: "Log out",

    idiomas_titulo: "Languages",
    idiomas_desc: "Select the application language.",
    idiomas_espanol: "Spanish",
    idiomas_ingles: "English",
    idiomas_portugues: "Portuguese",

    perfil_titulo: "Edit profile",
    perfil_subtitulo: "Update your account with the latest information",
    perfil_estado_label: "Status",
    perfil_estado_valor: "Active profile",
    perfil_estado_desc: "Your account is configured and ready to use. Keep your data updated.",
    perfil_info_titulo: "User information",
    perfil_info_desc: "Review and edit the main data of your profile.",
    perfil_badge: "Secure",
    perfil_usuario: "Username",
    perfil_usuario_ph: "Enter your name",
    perfil_correo: "Email address",
    perfil_correo_ph: "Enter your email",
    perfil_password: "Password",
    perfil_password_ph: "Enter your password",
    perfil_guardar: "Save changes",
    perfil_cambiar_foto: "Change photo",

    alert_historial: "Showing trip history",
    alert_calificar: "Thanks for rating the app ⭐",
    alert_cerrar_confirm: "Are you sure you want to log out?",
    alert_cerrar_ok: "Logged out",
    alert_idioma_cambiado: "Language changed to English",

    // permisos.html
    permisos_titulo: "Permissions",
    permisos_critico: "Critical",
    permisos_recomendado: "Recommended",
    permisos_opcional: "Optional",
    permisos_inactivo: "Inactive",
    permisos_ubicacion: "Location",
    permisos_ubicacion_desc: "Required to show nearby trips and accuracy",
    permisos_notificaciones: "Notifications",
    permisos_notificaciones_desc: "To receive alerts and important updates",
    permisos_microfono: "Microphone",
    permisos_microfono_desc: "For voice calls and real-time communication",
    permisos_camara: "Camera",
    permisos_camara_desc: "For video calls and identity verification",
    permisos_calendario: "Calendar",
    permisos_calendario_desc: "To sync events and reminders",
    permisos_internet: "Internet connection",
    permisos_internet_desc: "Required for all application features",
    permisos_restaurar: "↻ Restore defaults",
    permisos_restaurar_btn: "Restore",
    permisos_cancelar: "Cancel",
    permisos_recomendaciones: "💡 Security Recommendations",
    permisos_ubicacion_rec: "Location and Internet:",
    permisos_ubicacion_rec_desc: "They are critical for the application to work.",
    permisos_notificaciones_rec: "Notifications:",
    permisos_notificaciones_rec_desc: "We recommend enabling it to not miss important updates.",
    permisos_privacidad: "Privacy:",
    permisos_privacidad_desc: "Only enable permissions you need. Review this setting regularly.",
    permisos_modal_titulo: "Restore defaults",
    permisos_modal_desc: "Do you want to disable all permissions to their default values?",
  },

  pt: {
    ajustes_titulo: "Configurações",
    ajustes_editar: "Editar perfil",
    ajustes_calificar: "Avaliar o aplicativo",
    ajustes_idiomas: "Idiomas",
    ajustes_historial: "Ver histórico de viagens",
    ajustes_permisos: "Permissões",
    ajustes_cerrar: "Sair",

    idiomas_titulo: "Idiomas",
    idiomas_desc: "Selecione o idioma do aplicativo.",
    idiomas_espanol: "Espanhol",
    idiomas_ingles: "Inglês",
    idiomas_portugues: "Português",

    perfil_titulo: "Editar perfil",
    perfil_subtitulo: "Atualize sua conta com as informações mais recentes",
    perfil_estado_label: "Estado",
    perfil_estado_valor: "Perfil ativo",
    perfil_estado_desc: "Sua conta está configurada e pronta para uso. Mantenha seus dados atualizados.",
    perfil_info_titulo: "Informações do usuário",
    perfil_info_desc: "Revise e edite os principais dados do seu perfil.",
    perfil_badge: "Seguro",
    perfil_usuario: "Usuário",
    perfil_usuario_ph: "Digite seu nome",
    perfil_correo: "Endereço de e-mail",
    perfil_correo_ph: "Digite seu e-mail",
    perfil_password: "Senha",
    perfil_password_ph: "Digite sua senha",
    perfil_guardar: "Salvar alterações",
    perfil_cambiar_foto: "Alterar foto",

    alert_historial: "Mostrando histórico de viagens",
    alert_calificar: "Obrigado por avaliar o app ⭐",
    alert_cerrar_confirm: "Tem certeza que deseja sair?",
    alert_cerrar_ok: "Sessão encerrada",
    alert_idioma_cambiado: "Idioma alterado para Português",

    // permisos.html
    permisos_titulo: "Permissões",
    permisos_critico: "Crítico",
    permisos_recomendado: "Recomendado",
    permisos_opcional: "Opcional",
    permisos_inactivo: "Inativo",
    permisos_ubicacion: "Localização",
    permisos_ubicacion_desc: "Necessária para mostrar viagens próximas e precisão",
    permisos_notificaciones: "Notificações",
    permisos_notificaciones_desc: "Para receber alertas e atualizações importantes",
    permisos_microfono: "Microfone",
    permisos_microfono_desc: "Para chamadas de voz e comunicação em tempo real",
    permisos_camara: "Câmera",
    permisos_camara_desc: "Para videochamadas e verificação de identidade",
    permisos_calendario: "Calendário",
    permisos_calendario_desc: "Para sincronizar eventos e lembretes",
    permisos_internet: "Conexão à Internet",
    permisos_internet_desc: "Necessária para todos os recursos da aplicação",
    permisos_restaurar: "↻ Restaurar padrões",
    permisos_restaurar_btn: "Restaurar",
    permisos_cancelar: "Cancelar",
    permisos_recomendaciones: "💡 Recomendações de Segurança",
    permisos_ubicacion_rec: "Localização e Internet:",
    permisos_ubicacion_rec_desc: "São críticas para o funcionamento do aplicativo.",
    permisos_notificaciones_rec: "Notificações:",
    permisos_notificaciones_rec_desc: "Recomendamos habilitá-la para não perder atualizações importantes.",
    permisos_privacidad: "Privacidade:",
    permisos_privacidad_desc: "Ative apenas os permissões que precisar. Revise esta configuração regularmente.",
    permisos_modal_titulo: "Restaurar padrões",
    permisos_modal_desc: "Deseja desativar todas as permissões para seus valores padrão?",
  }
};

function getLang() {
  return localStorage.getItem('app_lang') || 'es';
}

function setLang(lang) {
  localStorage.setItem('app_lang', lang);
}

function t(key) {
  const lang = getLang();
  return (translations[lang] && translations[lang][key]) || translations['es'][key] || key;
}

// Aplica traducciones a elementos con data-i18n
function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-i18n-ph'));
  });
  // Actualizar lang del html
  const langMap = { es: 'es', en: 'en', pt: 'pt' };
  document.documentElement.lang = langMap[getLang()] || 'es';
}
