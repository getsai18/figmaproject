import { useState } from 'react';
import { FileText, File, Trash2 } from 'lucide-react';
import { adjuntoExtInfo } from '../utils/helpers';

interface Props {
  adjunto: any;
  index: number;
  scope: string;
  onQuitar: (index: number, scope: string) => void;
  readonly?: boolean;
}

export default function AdjuntoItem({ adjunto: a, index: i, scope, onQuitar, readonly }: Props) {
  const [confirming, setConfirming] = useState(false);
  const info = adjuntoExtInfo(a.type, a.nombre);
  const size = a.size ? ` · ${(a.size / 1024).toFixed(0)} KB` : '';
  const colorText = info.colorCls.split(' ')[1] || 'text-gray-500';
  const IconComp = info.iconName === 'file-text' ? FileText : File;

  function handleDeleteClick(e: React.MouseEvent) {
    e.stopPropagation();
    setConfirming(true);
  }
  function handleConfirmDelete(e: React.MouseEvent) {
    e.stopPropagation();
    onQuitar(i, scope);
    setConfirming(false);
  }
  function handleCancelDelete(e: React.MouseEvent) {
    e.stopPropagation();
    setConfirming(false);
  }

  const deleteBtn = !readonly && (
    confirming ? (
      <div className="flex items-center gap-1">
        <button
          onClick={handleConfirmDelete}
          className="text-[10px] font-semibold px-1.5 py-0.5 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
          title="Confirmar eliminación"
        >
          Sí
        </button>
        <button
          onClick={handleCancelDelete}
          className="text-[10px] font-semibold px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
        >
          No
        </button>
      </div>
    ) : (
      <button
        onClick={handleDeleteClick}
        className="text-gray-400 hover:text-red-500 p-0.5 rounded transition-colors"
        title="Eliminar adjunto"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    )
  );

  if (info.isImg) {
    return (
      <div className="adjunto-preview-card">
        <img className="adjunto-preview-img" src={a.dataUrl} alt={a.nombre} />
        <div className="adjunto-preview-footer">
          <div className="adjunto-preview-name" title={a.nombre}>{a.nombre}</div>
          {deleteBtn}
        </div>
      </div>
    );
  }

  return (
    <div className="adjunto-preview-card flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-4 gap-2 bg-gray-50 border-b border-gray-100 min-h-[80px]">
        <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${info.colorCls}`}>
          <IconComp className="w-5 h-5" />
        </div>
        <span className={`text-xs font-bold tracking-wide ${colorText}`}>{info.extLabel}</span>
      </div>
      <div className="adjunto-preview-footer">
        <div className="adjunto-preview-name" title={a.nombre}>{a.nombre}{size}</div>
        {deleteBtn}
      </div>
    </div>
  );
}
