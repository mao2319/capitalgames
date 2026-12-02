# Lets Go Map — comunidad en la vía (app iOS Lets Go MyCar)

La app iOS usa este proyecto de Supabase para la parte social del mapa:

- Otros vehículos cercanos, con apodo, avatar y vehículo 3D.
- Saludos entre conductores.
- Reportes en la vía al estilo de las apps de tráfico: policía, accidentes, peligros, clima, cámaras, vías cerradas y ayuda en la vía.
- Mensajes y notas de voz fijados **1 hora** en el mapa.

Sigue el mismo patrón del chat de domicilios de ventas365. La base solo avisa «recarga» por Realtime (broadcast), y los datos se leen por REST protegidos con RLS.

## Puesta en marcha (una sola vez)

1. Aplica `supabase/migrations/0018_letsgo_map.sql` en el SQL Editor o con `supabase db push`.
2. Ve a **Authentication › Sign In / Providers** y activa **Allow anonymous sign-ins**. Los conductores no tienen cuenta.
3. **Realtime** no necesita configuración: los avisos usan `realtime.send` en canales públicos sin datos personales.
4. La app ya trae la URL y la anon key del proyecto en su `Info.plist` (`LetsGoSupabaseURL` y `LetsGoSupabaseAnonKey`).

## Tablas

| Tabla | Para qué | Quién escribe |
|---|---|---|
| `letsgo_drivers` | Apodo, avatar, vehículo y posición, solo si el conductor elige mostrarse | El propio conductor; el equipo puede expulsarlo con `banned` |
| `letsgo_pins` | Reportes, mensajes y notas de voz; duran 1 hora | El autor publica y borra; un trigger firma con el apodo, limita a 10 cada 10 minutos y filtra palabras |
| `letsgo_pin_votes` | «Sigue ahí» (+15 minutos, hasta 2 horas) o «Ya no está» (con 3 votos se vence) | Mediante `letsgo_vote_pin()` |
| `letsgo_pin_reports` | Contenido inapropiado; con 3 reportes la publicación se oculta | Los conductores reportan; el equipo revisa |
| `letsgo_greetings` | Saludos (👋 👍 🚗 😄 ❤️ 🙏) | El conductor que saluda; lo ven solo los dos |
| `letsgo_blocked_words` | Palabras prohibidas en los mensajes | El equipo, desde el panel |
| Bucket `letsgo-audio` | Notas de voz (privado, máximo 1 MB, AAC) | Cada conductor en su carpeta `<uid>/` |

**Funciones:**

- `letsgo_nearby_drivers(lat, lng, radio)`: conductores que comparten su posición y estuvieron activos en los últimos 3 minutos.
- `letsgo_delete_me()`: borra todo del conductor, incluido su usuario anónimo. La llama «Eliminar todos mis datos».

**Canales de Realtime:**

- `letsgo:cell:<fila>:<col>`: celdas de 0,2°; la app escucha la suya y las 8 vecinas.
- `letsgo:user:<uid>`: saludos para ese conductor.

## Moderación

En **/admin/letsgo/moderacion** se ven las publicaciones reportadas. Desde ahí se pueden borrar, restaurar o expulsar al autor, y gestionar las palabras bloqueadas. Apple exige revisar los reportes en menos de 24 horas (guía 1.2).
