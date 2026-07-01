export function esc(str: string) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// Unified states: only "En progreso" or "Terminado"
export function displayStatus(status: string) {
  if (!status) return 'En progreso';
  const s = status.toLowerCase();
  if (s === 'terminado' || s === 'completado' || s === 'entregado' || s === 'cerrado') {
    return 'Terminado';
  }
  return 'En progreso';
}

export function statusBadgeCls(status: string) {
  const d = displayStatus(status);
  if (d === 'Terminado') return 'bg-green-50 text-green-700 border border-green-200';
  return 'bg-blue-50 text-blue-700 border border-blue-100';
}

export function pedidoVencido(p: any) {
  if (!p.fechaLimite) return false;
  const hoy = new Date();
  const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,'0')}-${String(hoy.getDate()).padStart(2,'0')}`;
  return p.fechaLimite < hoyStr;
}

export function adjuntoExtInfo(type: string, nombre: string) {
  const ext = nombre.split('.').pop()!.toLowerCase();
  const isImg = type && type.startsWith('image/');
  const colors: Record<string, string> = {
    pdf: 'bg-red-50 text-red-600 border-red-200',
    doc: 'bg-blue-50 text-blue-600 border-blue-200',
    docx:'bg-blue-50 text-blue-600 border-blue-200',
    txt: 'bg-gray-50 text-gray-600 border-gray-200',
  };
  const icons: Record<string, string> = {
    pdf:'file-text', doc:'file-text', docx:'file-text', txt:'file',
  };
  return {
    isImg,
    extLabel: ext.toUpperCase().substring(0,4),
    colorCls: colors[ext] || 'bg-gray-50 text-gray-500 border-gray-200',
    iconName: icons[ext] || 'file',
  };
}

export function tipoSolicitudLimpio(raw: string) {
  return (raw || '').trim()
    .replace(/\s+(.)/g, (_: string, c: string) => c.toUpperCase())
    .replace(/^(.)/, (c: string) => c.toUpperCase())
    .replace(/\s/g,'') || '—';
}

export function disciplinaAbrev(raw: string) {
  // Eliminamos el diccionario interno. 
  // Ahora procesa directamente cualquier texto que escribas, lo limpia y lo pasa a MAYÚSCULAS.
  return (raw || '').trim().toUpperCase().replace(/\s/g, '') || '???';
}

// Returns a preview code (no counter yet; counter assigned on confirm)
export function generarCodigo(disciplina: string, tipoSolicitud: string, _pedidoId?: string) {
  const disc = disciplinaAbrev(disciplina || '');
  const tipo = tipoSolicitudLimpio(tipoSolicitud || '');
  const hoy = new Date();
  const dd = String(hoy.getDate()).padStart(2,'0');
  const mm = String(hoy.getMonth()+1).padStart(2,'0');
  const yyyy = hoy.getFullYear();
  return `ORD-${dd}${mm}${yyyy}-${disc}-${tipo}`;
}

/** Generate the visible short ID: ORD-DDMMYYYY-NNNN */
export function generarOrdenDisplayId(counter: number): string {
  const hoy = new Date();
  const dd = String(hoy.getDate()).padStart(2,'0');
  const mm = String(hoy.getMonth()+1).padStart(2,'0');
  const yyyy = hoy.getFullYear();
  return `ORD-${dd}${mm}${yyyy}-${String(counter).padStart(4,'0')}`;
}

/** Generate the full internal code: ORD-DDMMYYYY-NNNN-DISC-TipoSolicitud */
export function generarOrdenInternalCode(displayId: string, disciplina: string, tipoSolicitud: string): string {
  const disc = disciplinaAbrev(disciplina || '');
  const tipo = tipoSolicitudLimpio(tipoSolicitud || '');
  return `${displayId}-${disc}-${tipo}`;
}
