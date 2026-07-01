import { getDoc, setDoc } from '../app/storage';

export const LS_KEY      = 'cpmanager_clientes';
export const LS_KEY_OIDS = 'cpmanager_counters';

// ─── Fuente única de verdad: catálogo base de tipos de prenda ──────────
// Usado tanto por el admin (TiposPrendas) como para sembrar 'cp_prendas'
// en el almacenamiento compartido al arrancar la app.
export const ICONO_EMOJI = { superiores: '👕', inferiores: '🩳', accesorios: '🎒', otros: '📦' };
export const TALLAS_DEFAULT = { superiores: ['XS','S','M','L','XL','XXL'], inferiores: ['XS','S','M','L','XL'], accesorios: ['Única'], otros: ['Única'] };

export const defaultPrendas = [
  { id: 1, nombre: 'U. Completo', icono: 'superiores' },
  { id: 2, nombre: 'Polo', icono: 'superiores' },
  { id: 3, nombre: 'Playera', icono: 'superiores' },
  { id: 4, nombre: 'Chamarra', icono: 'superiores' },
  { id: 5, nombre: 'Pants', icono: 'inferiores' },
  { id: 6, nombre: 'Capri', icono: 'inferiores' },
  { id: 7, nombre: 'Short', icono: 'inferiores' },
  { id: 8, nombre: 'Bermuda', icono: 'inferiores' },
  { id: 9, nombre: 'Casacas', icono: 'superiores' },
  { id: 10, nombre: 'Sudadera', icono: 'superiores' },
  { id: 11, nombre: 'Gorra', icono: 'accesorios' },
  { id: 12, nombre: 'Maleta', icono: 'accesorios' },
  { id: 13, nombre: 'Otro', icono: 'otros' },
];

function mapPrendasToStorage(prendas) {
  return prendas.map(p => ({ id: 'pt' + p.id, nombre: p.nombre, icono: ICONO_EMOJI[p.icono], tallas: TALLAS_DEFAULT[p.icono] }));
}

const _defaultPrendasCatalogo = mapPrendasToStorage(defaultPrendas).map(p => ({ nombre: p.nombre, icon: p.icono }));

// ─── Fuente única de verdad: catálogo base de actividades ──────────────
// Usado tanto por el admin (Actividades) como para sembrar 'cp_v5_actividades'.
export const defaultActividades = [
  { id: 1, nombre: 'Mangas', tipo: 'checkbox', opciones: ['Tirantes', 'Corta', '3/4', 'Larga', 'Sublimado'], etiquetas: ['Mangas', 'Costura'], nota: '' },
  { id: 3, nombre: 'Medidas de apliques (Mangas)', tipo: 'radio', opciones: ['4.5cm', '5cm', '6cm'], etiquetas: ['Mangas', 'Medidas'], nota: '' },
  { id: 5, nombre: 'Disciplina', tipo: 'texto', opciones: [], etiquetas: ['General', 'Encabezado'], nota: 'Ejemplo: FUTBOL' },
  { id: 7, nombre: 'Nivel', tipo: 'radio', opciones: ['Amateur', 'Semi', 'Profesional', 'Proelite'], etiquetas: ['General', 'Categoría'], nota: '' },
  { id: 8, nombre: 'Prenda Principal', tipo: 'radio', opciones: ['U. Completo', 'Polo', 'Playera', 'Chamarra', 'Pants', 'Capri', 'Short', 'Bermuda', 'Casacas', 'Sudadera', 'Gorra', 'Maleta', '__otro__'], etiquetas: ['General', 'Prenda'], nota: '' },
  { id: 9, nombre: 'Diseño', tipo: 'radio', opciones: ['Nuevo', 'Pasado', 'Ambos'], etiquetas: ['General', 'Diseño'], nota: '' },
  { id: 10, nombre: 'Playera Confección', tipo: 'radio', opciones: ['Completa', 'Por partes'], etiquetas: ['Costura', 'Playera'], nota: '' },
  { id: 11, nombre: 'Texto Frente Playera', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Playera'], nota: 'Ejemplo: ANTOLI' },
  { id: 12, nombre: 'Texto Espalda Playera', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Playera'], nota: '' },
  { id: 13, nombre: 'Texto Aplique Playera', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Playera'], nota: '' },
  { id: 14, nombre: 'Texto Cuello Playera', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Playera'], nota: '' },
  { id: 15, nombre: 'Cuellos Estilo', tipo: 'radio', opciones: ['V Sport', 'Redondo', 'Polo', 'Mao', 'Basketball', 'Otros'], etiquetas: ['Costura', 'Cuello'], nota: '' },
  { id: 16, nombre: 'Cuellos Acabado', tipo: 'radio', opciones: ['Sublimado', 'Tela Color'], etiquetas: ['Costura', 'Cuello'], nota: '' },
  { id: 17, nombre: 'Color / Botones Cuello', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Cuello'], nota: '' },
  { id: 18, nombre: 'Short Confección', tipo: 'radio', opciones: ['Completa', 'Por partes'], etiquetas: ['Costura', 'Short'], nota: '' },
  { id: 19, nombre: 'Short Texto/Modelo', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Short'], nota: 'Ejemplo: C. RICA' },
  { id: 20, nombre: 'Short Aplique Texto', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Short'], nota: '' },
  { id: 21, nombre: 'Short Tipo Aplique', tipo: 'radio', opciones: ['Sublimado', 'Tela color'], etiquetas: ['Costura', 'Short'], nota: '' },
  { id: 22, nombre: 'Aplique Short Estilo', tipo: 'radio', opciones: ['Integrado', 'Por partes', 'Sublimado', 'Tela color'], etiquetas: ['Costura', 'Short'], nota: '' },
  { id: 23, nombre: 'Pants / Capri Tela', tipo: 'radio', opciones: ['Sublimado', 'Tela Color', 'Aplique', 'Bies'], etiquetas: ['Costura', 'Pants'], nota: '' },
  { id: 24, nombre: 'Pants / Capri Notas Tela', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Pants'], nota: '' },
  { id: 25, nombre: 'Bermuda Tela', tipo: 'radio', opciones: ['Sublimado', 'Tela Color', 'Aplique'], etiquetas: ['Costura', 'Bermuda'], nota: '' },
  { id: 26, nombre: 'Bermuda Notas Tela', tipo: 'texto', opciones: [], etiquetas: ['Costura', 'Bermuda'], nota: '' },
  { id: 28, nombre: 'Escudos Short', tipo: 'radio', opciones: ['3D', 'TPU', 'A.F', 'DTF', 'Sublimado'], etiquetas: ['Sublimación', 'Escudos'], nota: '' },
  { id: 29, nombre: 'Iconos Playera', tipo: 'radio', opciones: ['DTF', 'Reflectivo', 'Sublimado'], etiquetas: ['Sublimación', 'Iconos'], nota: '' },
  { id: 30, nombre: 'Iconos Short', tipo: 'radio', opciones: ['DTF', 'Reflectivo', 'Sublimado'], etiquetas: ['Sublimación', 'Iconos'], nota: '' },
  { id: 31, nombre: 'Números Tipo', tipo: 'radio', opciones: ['DTF'], etiquetas: ['Sublimación', 'Números'], nota: '' },
  { id: 33, nombre: 'Color de Calcetas 1', tipo: 'texto', opciones: [], etiquetas: ['Sublimación', 'Calcetas'], nota: '' },
  { id: 34, nombre: 'Color de Calcetas 2', tipo: 'texto', opciones: [], etiquetas: ['Sublimación', 'Calcetas'], nota: '' },
  { id: 35, nombre: 'Observaciones', tipo: 'texto', opciones: [], etiquetas: ['General', 'Notas'], nota: '' },
  { id: 36, nombre: 'Tallas Jersey Personal Hombré', tipo: 'checkbox', opciones: ['ECH', 'CH', 'M', 'G', 'XG', '2XG', '3XG', '4XG'], etiquetas: ['Tallas', 'Jersey Personal'], nota: '' },
  { id: 37, nombre: 'Tallas Jersey Personal Mujer', tipo: 'checkbox', opciones: ['ECH', 'CH', 'M', 'G', 'XG', '2XG'], etiquetas: ['Tallas', 'Jersey Personal'], nota: '' },
  { id: 38, nombre: 'Tallas Jersey Personal Niño', tipo: 'checkbox', opciones: ['T2', 'T4', 'T6', 'T8', 'T10', 'T12', 'T14'], etiquetas: ['Tallas', 'Jersey Personal'], nota: '' },
  { id: 39, nombre: 'Distribución U. Completo', tipo: 'texto', opciones: [], etiquetas: ['Tallas', 'U. Completo'], nota: 'Ingresar cantidad por talla (Hombre/Mujer/Niño)' },
  { id: 40, nombre: 'Distribución Jersey', tipo: 'texto', opciones: [], etiquetas: ['Tallas', 'Jersey'], nota: 'Ingresar cantidad por talla (Hombre/Mujer/Niño)' },
  { id: 41, nombre: 'Distribución Jersey M.L.', tipo: 'texto', opciones: [], etiquetas: ['Tallas', 'Jersey M.L.'], nota: 'Ingresar cantidad por talla (Hombre/Mujer/Niño)' }
];

// ─── Siembra inicial compartida ─────────────────────────────────────────
// Escribe los catálogos base en el almacenamiento compartido (PouchDB) si
// aún no existen, para que admin y gestor de órdenes partan de los mismos
// datos desde el primer arranque de la app (sin depender de que el admin
// haya iniciado sesión primero).
export async function seedDefaultCatalogs() {
  try {
    const actividades = await getDoc('cp_v5_actividades', null);
    if (!actividades) await setDoc('cp_v5_actividades', defaultActividades);
  } catch (e) { console.warn('seedDefaultCatalogs actividades', e); }
  try {
    const prendas = await getDoc('cp_prendas', null);
    if (!prendas) await setDoc('cp_prendas', mapPrendasToStorage(defaultPrendas));
  } catch (e) { console.warn('seedDefaultCatalogs prendas', e); }
}

let _prendasCache = null;

export function setPrendasCache(data) {
  _prendasCache = data;
}

export async function initPrendasCache() {
  try {
    const data = await getDoc('cp_prendas', null);
    if (data) _prendasCache = data;
  } catch { /* ignore */ }
}

function _getLivePrendas() {
  if (!_prendasCache) return null;
  const arr = _prendasCache;
  return Array.isArray(arr) && arr.length > 0
    ? arr.map(p => ({ nombre: p.nombre, icon: p.icono || p.icon || '📦' }))
    : null;
}

export const prendasCatalogo = new Proxy(_defaultPrendasCatalogo, {
  get(target, prop) {
    const live = _getLivePrendas() || target;
    const val = live[prop];
    return typeof val === 'function' ? val.bind(live) : val;
  },
  has(target, key) { return key in (_getLivePrendas() || target); },
});

export const tallasConfig = {
  hombre: ['CH','M','G','XG','2XG','3XG','4XG'],
  mujer:  ['CH','M','G','XG','2XG','3XG'],
  'niño': ['2','4','6','8','10','12','14','16'],
};

export const areasConfig = [
  { nombre:'Diseño Textil',   color:'#4f7fff', actividades:['Mangas','Cuello','Tela'] },
  { nombre:'Costura',         color:'#60a5fa', actividades:['Mangas','Cuello'] },
  { nombre:'Sublimación',     color:'#a855f7', actividades:['Técnica','Tono'] },
  { nombre:'DTF',             color:'#c084fc', actividades:['Técnica'] },
  { nombre:'Escudos',         color:'#3ecf8e', actividades:['Técnica escudo','Posición'] },
  { nombre:'Íconos / Parches',color:'#f5a623', actividades:['Tipo ícono','Técnica ícono'] },
  { nombre:'Números',         color:'#ff5c5c', actividades:['Técnica número','Posición número'] },
  { nombre:'Personalización', color:'#06b6d4', actividades:['Elementos','Técnica personal'] },
];

export const catalogoActividades = [
  {nombre:'Mangas',          tipo:'radio',    opciones:['Tirantes','Corta','3/4','Larga','Sublimado','Tela Color']},
  {nombre:'Aplique Mangas',  tipo:'checkbox', opciones:['Sublimado','Tela Color', '⬡', '𓈙']},
  {nombre:'Medidas de Apliques',          tipo:'radio',    opciones:['4.5cm','5cm','6cm']},
  {nombre:'Cuello',          tipo:'radio',    opciones:['Redondo','V Sport','Polo','Tortuga', 'Mao', 'Basketball']},
  {nombre:'Tela',            tipo:'radio',    opciones:['Jersey','Mesh','Dry-fit','Spandex','Tactel']},
  {nombre:'Técnica',         tipo:'checkbox', opciones:['Sublimado','DTF','Estampado','Serigrafía']},
  {nombre:'Tono',            tipo:'radio',    opciones:['Colores completos','Degradé','Bicolor','Tricolor']},
  {nombre:'Técnica escudo',  tipo:'radio',    opciones:['Bordado','Transfer','Sublimado','Bordado TPU 3D','Sin escudo'],
    alerta:'⚠️ Bordado TPU 3D incrementa el tiempo de producción entre 10 y 15 días hábiles. Confirma disponibilidad con el cliente antes de continuar.'},
  {nombre:'Posición',        tipo:'checkbox', opciones:['Pecho izq','Pecho der','Manga izq','Manga der','Espalda']},
  {nombre:'Tipo ícono',      tipo:'checkbox', opciones:['Bandera','Estrella','Galón','Sin ícono']},
  {nombre:'Técnica ícono',   tipo:'radio',    opciones:['Bordado','Transfer','TPU 3D'],
    alerta:'⚠️ La técnica TPU 3D requiere tiempo adicional de fabricación (10–15 días hábiles). Coordina con producción.'},
  {nombre:'Técnica número',  tipo:'radio',    opciones:['Vinil','Sublimado','Bordado','Transfer']},
  {nombre:'Posición número', tipo:'checkbox', opciones:['Frente','Espalda','Manga']},
  {nombre:'Elementos',       tipo:'checkbox', opciones:['Nombre','Número','Capitán','Entrenador','Manager'],
    alerta:'ℹ️ La personalización por nombre requiere la lista completa de jugadores antes de iniciar producción.'},
  {nombre:'Técnica personal',tipo:'radio',    opciones:['Vinil','Sublimado','Bordado']},
];

export function getCatalogoActividad(nombre) {
  return catalogoActividades.find(a => a.nombre === nombre) || null;
}

function _relDate(offsetDays) {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function _relDateStr(offsetDays) {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});
}

export function getMockClientesInitial() {
  return [
    {
      id:1, nombre:'Club Atlético Juventud', telefono:'55 1234 5678',
      ultimoPedido:_relDateStr(-5), totalPedidos:2,
      pedidos:[
        {
          id:'PED-2026-041', fecha:_relDateStr(-5), fechaLimite:_relDate(20),
          status:'Producción', confirmado:true, adjuntos:[],
          kits:[
            { id:'KIT-001', nombre:'Juego completo', fecha:'14 May 2025',
              ordenIds:['ORD-2026-041-001','ORD-2026-041-002'] }
          ],
          ordenes:[
            { id:'ORD-2026-041-001', code:'ORD_FUT_JuegoLocal', status:'Producción',
              config:{ areas:[ {area:'Diseño Textil', actividades:[{actividad:'Mangas',tags:[{opcion:'Corta'}]}]} ] },
              clothes:[ {id:'c1',name:'Playera',conf:{type:'hombre',size:'M',tot:10}}, {id:'c2',name:'Short',conf:{type:'hombre',size:'M',tot:10}} ]
            },
            { id:'ORD-2026-041-002', code:'ORD_FUT_JuegoVisita', status:'Pendiente',
              config:{ areas:[] }, clothes:[ {id:'c3',name:'Playera',conf:{type:'mujer',size:'CH',tot:5}} ]
            }
          ]
        },
        {
          id:'PED-2026-018', fecha:_relDateStr(-30), fechaLimite:_relDate(-10),
          status:'Cerrado', confirmado:true, adjuntos:[], kits:[], ordenes:[
            { id:'ORD-2026-018-001', code:'ORD_BAS_Entrenamiento', status:'Cerrado',
              config:{areas:[]}, clothes:[{id:'c4',name:'Playera',conf:{type:'hombre',size:'G',tot:15}}] }
          ]
        }
      ]
    },
    {
      id:2, nombre:'Deportivo Guerreros FC', telefono:'55 9876 5432',
      ultimoPedido:_relDateStr(-1), totalPedidos:1,
      pedidos:[
        { id:'PED-2026-055', fecha:_relDateStr(-1), fechaLimite:'', status:'Borrador', confirmado:false, adjuntos:[], kits:[], ordenes:[] }
      ]
    },
    {
      id:3, nombre:'Academia Tigres Voleibol', telefono:'55 5555 0101',
      ultimoPedido:_relDateStr(-15), totalPedidos:1,
      pedidos:[
        {
          id:'PED-2026-031', fecha:_relDateStr(-15), fechaLimite:_relDate(30),
          status:'Borrador', confirmado:false, adjuntos:[], kits:[],
          ordenes:[
            { id:'ORD-2026-031-001', code:'ORD_VOL_Juego', status:'Producción',
              config:{areas:[]}, clothes:[{id:'c5',name:'Playera',conf:{type:'niño',size:'10',tot:20}}] }
          ]
        }
      ]
    }
  ];
}

export async function guardarDB(clientes, counters) {
  try {
    await setDoc(LS_KEY, clientes);
    await setDoc(LS_KEY_OIDS, counters);
  } catch(e) { console.warn('PouchDB write failed', e); }
}

export async function cargarDB() {
  try {
    const clientes = await getDoc(LS_KEY, null);
    if (clientes) {
      const counters = await getDoc(LS_KEY_OIDS, { ordenIdCounter: 10, pedidoIdCounter: 60 });
      return { clientes, counters };
    }
    return null;
  } catch(e) { console.warn('PouchDB read failed', e); return null; }
}
