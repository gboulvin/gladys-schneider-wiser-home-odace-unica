# Schneider Wiser Home

Controle sus interruptores, reguladores y termostatos Schneider Wiser (Odace, Unica, Francia) desde Gladys, a través de la nube de Schneider.

## Instalación

En Gladys, abra **Integraciones** y luego la tienda de integraciones externas. Busque **Schneider Wiser Home** y pulse **Instalar**. Espere a que el contenedor arranque.

## Configuración

Abra la pestaña **Configuración**, introduzca el correo y la contraseña de su cuenta Wiser Home y guarde. **Probar la conexión** los verifica. El intervalo de actualización (mínimo 60 s, 300 s por defecto) fija la frecuencia de lectura de la nube. La integración solo usa la nube de Schneider (sin conexión local) y está pensada para Francia.

## Uso

Abra la pestaña Descubrimiento: aparecen interruptores, reguladores (encendido/apagado y brillo) y termostatos (temperatura y consigna). Añádalos a sus paneles y escenas. Los cambios hechos en la pared o en la app Wiser aparecen en la siguiente actualización.

## Escenas y paneles

**Disparadores**: _Interruptor o regulador modificado_ (filtro por dispositivo y nuevo estado) y _Dispositivo sin conexión_. **Acciones**: _Actualizar los dispositivos Wiser_ y _Fijar la consigna de un termostato_ (5 a 30 °C). **Widget**: _Resumen Wiser_ muestra las temperaturas de los termostatos, el estado de la nube, el número de dispositivos y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-schneider-wiser-home-odace-unica/issues).
